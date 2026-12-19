const REDACT_KEYS = /password|token|secret|authorization|cookie|card|cvc|cvv|refresh/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = REDACT_KEYS.test(k) ? '[REDACTED]' : redact(v);
    }
    return out;
  }
  return value;
}

export const logger = {
  info(msg: string, meta?: Record<string, unknown>) {
    const entry = {
      level: 'info',
      time: new Date().toISOString(),
      msg,
      ...(meta ? { meta: redact(meta) } : {}),
    };
    console.log(JSON.stringify(entry));
  },
  warn(msg: string, meta?: Record<string, unknown>) {
    const entry = {
      level: 'warn',
      time: new Date().toISOString(),
      msg,
      ...(meta ? { meta: redact(meta) } : {}),
    };
    console.warn(JSON.stringify(entry));
  },
  error(msg: string, meta?: Record<string, unknown>) {
    const entry = {
      level: 'error',
      time: new Date().toISOString(),
      msg,
      ...(meta ? { meta: redact(meta) } : {}),
    };
    console.error(JSON.stringify(entry));
  },
};
