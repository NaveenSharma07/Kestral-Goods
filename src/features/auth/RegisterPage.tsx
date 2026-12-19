import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { z } from 'zod';
import { CART_QUERY_KEY } from '../../hooks/useCart';
import { api } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/format';
import { registerFormSchema } from '../../lib/schemas';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { Button, InputField } from '../../components/ui';

type RegisterValues = z.infer<typeof registerFormSchema>;

export default function RegisterPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const setAuth = useAuthStore((s) => s.setAuth);
  const guestCart = useUIStore((s) => s.guestCart);
  const clearGuestCart = useUIStore((s) => s.clearGuestCart);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      const res = await api.post('/auth/register', {
        ...values,
        guestCart: guestCart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      const { user, accessToken } = res.data.data;
      setAuth(user, accessToken);
      if (guestCart.length > 0) {
        clearGuestCart();
      }
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      toast.success('Account created');
      navigate('/products', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Could not create account'));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl text-[#111827]">Create account</h1>
          <p className="mt-1.5 text-sm text-[#525B69]">
            Save items, check out faster, and leave verified product reviews.
          </p>
        </div>

        {serverError && (
          <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {serverError}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <InputField
            label="Full name"
            autoComplete="name"
            error={form.formState.errors.name?.message}
            {...form.register('name')}
          />
          <InputField
            label="Email address"
            type="email"
            autoComplete="email"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          <InputField
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            error={form.formState.errors.password?.message}
            {...form.register('password')}
          />
          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <p className="text-sm text-center text-[#525B69]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#111827] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
