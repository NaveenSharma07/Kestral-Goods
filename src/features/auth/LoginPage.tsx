import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { z } from 'zod';
import { CART_QUERY_KEY } from '../../hooks/useCart';
import { api } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/format';
import { loginFormSchema } from '../../lib/schemas';
import { useAuthStore } from '../../store/useAuthStore';
import { useUIStore } from '../../store/useUIStore';
import { Button, InputField } from '../../components/ui';

type LoginValues = z.infer<typeof loginFormSchema>;

export default function LoginPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const setAuth = useAuthStore((s) => s.setAuth);
  const guestCart = useUIStore((s) => s.guestCart);
  const clearGuestCart = useUIStore((s) => s.clearGuestCart);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      const payload = {
        ...values,
        guestCart: guestCart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      };
      const res = await api.post('/auth/login', payload);
      const { user, accessToken } = res.data.data;
      setAuth(user, accessToken);
      if (guestCart.length > 0) {
        clearGuestCart();
      }
      queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(user.role === 'admin' && from === '/' ? '/admin' : from, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password'));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-6">
        <div>
          <h1 className="font-display text-3xl text-[#111827]">Sign in</h1>
          <p className="mt-1.5 text-sm text-[#525B69]">
            Access your orders, saved wishlist, and shipping preferences.
          </p>
        </div>

        {serverError && (
          <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {serverError}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
            autoComplete="current-password"
            error={form.formState.errors.password?.message}
            {...form.register('password')}
          />
          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="pt-4 border-t border-[#E4E7EC] text-xs text-[#525B69] space-y-2">
          <p className="font-medium text-[#111827]">Seeded evaluation accounts</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                form.setValue('email', 'maya@example.com');
                form.setValue('password', 'Customer1234!');
              }}
              className="px-2.5 py-1.5 border border-[#E4E7EC] rounded-md hover:border-[#111827] text-[#111827] cursor-pointer"
            >
              Fill Customer
            </button>
            <button
              type="button"
              onClick={() => {
                form.setValue('email', 'admin@kestrelgoods.com');
                form.setValue('password', 'Admin1234!');
              }}
              className="px-2.5 py-1.5 border border-[#E4E7EC] rounded-md hover:border-[#111827] text-[#111827] cursor-pointer"
            >
              Fill Admin
            </button>
          </div>
        </div>

        <p className="text-sm text-center text-[#525B69]">
          New to Kestrel Goods?{' '}
          <Link to="/register" className="font-medium text-[#111827] underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
