import crypto from 'crypto';
import { env } from '../config/env.ts';
import { db } from '../db/store.ts';
import { AppError } from '../utils/errors.ts';
import { logger } from '../utils/logger.ts';

function signWebhookPayload(rawPayload: string, timestamp: number): string {
  const signedPayload = `${timestamp}.${rawPayload}`;
  const hmac = crypto
    .createHmac('sha256', env.STRIPE_WEBHOOK_SECRET)
    .update(signedPayload, 'utf8')
    .digest('hex');
  return `t=${timestamp},v1=${hmac}`;
}

export function verifyWebhookSignature(rawBody: Buffer, sigHeader: string | undefined): boolean {
  if (!sigHeader) return false;
  const parts = Object.fromEntries(
    sigHeader.split(',').map((pair) => {
      const idx = pair.indexOf('=');
      return [pair.slice(0, idx), pair.slice(idx + 1)];
    })
  );
  const timestamp = parts['t'];
  const providedSig = parts['v1'];
  if (!timestamp || !providedSig) return false;

  const expected = crypto
    .createHmac('sha256', env.STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${rawBody.toString('utf8')}`, 'utf8')
    .digest('hex');

  const a = Buffer.from(providedSig, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function detectCardBrand(digits: string): string {
  if (digits.startsWith('4')) return 'Visa';
  if (digits.startsWith('5')) return 'Mastercard';
  if (digits.startsWith('3')) return 'Amex';
  return 'Card';
}

export const paymentService = {
  createPaymentIntent(orderId: string, userId: string) {
    const order = db.read().orders.find((o) => o.id === orderId);
    if (!order) throw new AppError('Order not found', 404);
    if (order.userId !== userId) throw new AppError('Access denied', 403);
    if (order.status !== 'pending') {
      throw new AppError(`Order is already ${order.status}`, 400);
    }

    return {
      paymentIntentId: order.paymentIntentId,
      amountCents: order.totalCents,
      currency: 'usd',
      mode: env.STRIPE_SECRET_KEY ? 'stripe_configured' : 'stripe_test_mode',
      clientSecret: `${order.paymentIntentId}_secret_${crypto.randomBytes(6).toString('hex')}`,
    };
  },

  /**
   * Simulates Stripe client payment confirmation and dispatches a signed webhook event
   * through the exact same idempotent webhook handler used in production.
   */
  async confirmTestPayment(
    orderId: string,
    userId: string,
    cardNumber: string,
    outcome: 'succeed' | 'fail'
  ) {
    const snapshot = db.read();
    const order = snapshot.orders.find((o) => o.id === orderId);
    if (!order) throw new AppError('Order not found', 404);
    if (order.userId !== userId) throw new AppError('Access denied', 403);
    if (order.status === 'cancelled') {
      throw new AppError('This order has been cancelled and cannot be paid', 400);
    }
    if (order.status !== 'pending') {
      return { order, status: 'already_paid', duplicate: true };
    }

    const digits = cardNumber.replace(/\D/g, '');
    const isDeclineCard = digits === '4000000000000002' || outcome === 'fail';
    const last4 = digits.slice(-4) || '4242';
    const brand = detectCardBrand(digits);

    if (isDeclineCard) {
      return {
        order,
        status: 'failed',
        message: 'Card declined in test mode. You can retry with test card 4242 •••• 4242.',
      };
    }

    const eventId = `evt_test_${order.id}_${Date.now()}`;
    const payloadObj = {
      id: eventId,
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: order.paymentIntentId,
          orderId: order.id,
          amount: order.totalCents,
          paymentMethodSummary: `${brand} •••• ${last4}`,
        },
      },
    };
    const rawStr = JSON.stringify(payloadObj);
    const sig = signWebhookPayload(rawStr, Math.floor(Date.now() / 1000));

    // Process through the exact signature-verified idempotent webhook handler
    const webhookResult = await this.handleWebhookEvent(Buffer.from(rawStr, 'utf8'), sig);
    const updatedOrder = db.read().orders.find((o) => o.id === orderId)!;

    return {
      order: updatedOrder,
      status: 'succeeded',
      webhookEventId: eventId,
      duplicate: webhookResult.duplicate,
    };
  },

  /**
   * Signature-verified, idempotent webhook handler.
   * Repeated delivery of the same eventId never modifies the order twice.
   */
  async handleWebhookEvent(rawBody: Buffer, signatureHeader: string | undefined) {
    if (!verifyWebhookSignature(rawBody, signatureHeader)) {
      throw new AppError('Invalid webhook signature', 400);
    }

    let event: {
      id: string;
      type: string;
      data?: {
        object?: {
          id?: string;
          orderId?: string;
          paymentMethodSummary?: string;
        };
      };
    };

    try {
      event = JSON.parse(rawBody.toString('utf8'));
    } catch {
      throw new AppError('Malformed webhook JSON payload', 400);
    }

    if (!event.id || !event.type) {
      throw new AppError('Webhook event missing required id or type', 400);
    }

    return db.withTransaction((draft) => {
      // Idempotency guard
      if (draft.processedWebhooks.some((w) => w.eventId === event.id)) {
        logger.info('Ignored duplicate webhook event', { eventId: event.id });
        return { received: true, duplicate: true };
      }

      const obj = event.data?.object;
      const order = draft.orders.find(
        (o) =>
          (obj?.orderId && o.id === obj.orderId) ||
          (obj?.id && o.paymentIntentId === obj.id)
      );

      if (event.type === 'payment_intent.succeeded' && order) {
        if (order.status === 'pending') {
          const now = new Date().toISOString();
          order.status = 'paid';
          order.paidAt = now;
          order.paymentMethodSummary = obj?.paymentMethodSummary || 'Visa •••• 4242';
          order.updatedAt = now;
          logger.info('Order marked paid via verified webhook', {
            orderId: order.id,
            eventId: event.id,
          });
        }
      }

      draft.processedWebhooks.push({
        eventId: event.id,
        type: event.type,
        orderId: order?.id || 'unknown',
        processedAt: new Date().toISOString(),
      });

      return { received: true, duplicate: false };
    });
  },
};
