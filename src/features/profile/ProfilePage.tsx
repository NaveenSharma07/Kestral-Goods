import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import type { z } from 'zod';
import { api } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/format';
import { changePasswordFormSchema, profileFormSchema } from '../../lib/schemas';
import { useAuthStore } from '../../store/useAuthStore';
import { Button, InputField } from '../../components/ui';

type ProfileValues = z.infer<typeof profileFormSchema>;
type PasswordValues = z.infer<typeof changePasswordFormSchema>;

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? '',
      fullName: user?.address?.fullName ?? user?.name ?? '',
      line1: user?.address?.line1 ?? '',
      line2: user?.address?.line2 ?? '',
      city: user?.address?.city ?? '',
      state: user?.address?.state ?? '',
      postalCode: user?.address?.postalCode ?? '',
      country: user?.address?.country ?? 'US',
      phone: user?.address?.phone ?? '',
    },
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (values: ProfileValues) => {
      const hasAddress = values.line1 && values.city && values.state && values.postalCode;
      const res = await api.patch('/auth/profile', {
        name: values.name,
        address: hasAddress
          ? {
              fullName: values.fullName || values.name,
              line1: values.line1,
              line2: values.line2 || '',
              city: values.city,
              state: values.state,
              postalCode: values.postalCode,
              country: values.country || 'US',
              phone: values.phone || '',
            }
          : null,
      });
      return res.data.data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      toast.success('Profile updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update profile')),
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (values: PasswordValues) => {
      await api.post('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
    },
    onSuccess: () => {
      toast.success('Password updated');
      passwordForm.reset();
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update password')),
  });

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // clear client state regardless
    }
    clearAuth();
    queryClient.clear();
    toast.success('Signed out');
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
        <div>
          <h1 className="font-display text-3xl text-[#111827]">Account</h1>
          <p className="mt-1 text-sm text-[#525B69]">
            {user.email} · {user.role === 'admin' ? 'Administrator' : 'Customer'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/orders"><Button variant="secondary" size="sm">Orders</Button></Link>
          <Link to="/wishlist"><Button variant="secondary" size="sm">Wishlist</Button></Link>
          {user.role === 'admin' && (
            <Link to="/admin"><Button variant="secondary" size="sm">Admin Panel</Button></Link>
          )}
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4" />
            Sign out
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={profileForm.handleSubmit((v) => updateProfileMutation.mutate(v))}
          className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#111827] font-sans">Profile &amp; shipping address</h2>
          <InputField
            label="Account name"
            error={profileForm.formState.errors.name?.message}
            {...profileForm.register('name')}
          />
          <div className="pt-3 border-t border-[#F1F3F5] space-y-4">
            <InputField label="Recipient name" {...profileForm.register('fullName')} />
            <InputField label="Street address" {...profileForm.register('line1')} />
            <InputField label="Apt / Suite (optional)" {...profileForm.register('line2')} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="City" {...profileForm.register('city')} />
              <InputField label="State / Region" {...profileForm.register('state')} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="Postal code" {...profileForm.register('postalCode')} />
              <InputField label="Country" {...profileForm.register('country')} />
            </div>
            <InputField label="Phone (optional)" {...profileForm.register('phone')} />
          </div>
          <Button type="submit" disabled={updateProfileMutation.isPending}>
            {updateProfileMutation.isPending ? 'Saving...' : 'Save profile'}
          </Button>
        </form>

        <form
          onSubmit={passwordForm.handleSubmit((v) => changePasswordMutation.mutate(v))}
          className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#111827] font-sans">Change password</h2>
          <InputField
            label="Current password"
            type="password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register('currentPassword')}
          />
          <InputField
            label="New password"
            type="password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register('newPassword')}
          />
          <InputField
            label="Confirm new password"
            type="password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
          <Button type="submit" variant="secondary" disabled={changePasswordMutation.isPending}>
            {changePasswordMutation.isPending ? 'Updating...' : 'Update password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
