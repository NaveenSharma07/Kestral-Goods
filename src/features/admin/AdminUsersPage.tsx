import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { formatDate, getApiErrorMessage } from '../../lib/format';
import { useAuthStore } from '../../store/useAuthStore';
import type { User } from '../../types';
import { Button, ErrorState, Skeleton } from '../../components/ui';

export default function AdminUsersPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const usersQuery = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users')).data.data,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      await api.patch(`/admin/users/${id}/status`, { isActive });
    },
    onSuccess: (_d, vars) => {
      toast.success(vars.isActive ? 'Account reactivated' : 'Account deactivated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not update account')),
  });

  if (usersQuery.isLoading) return <Skeleton className="h-64 w-full" />;
  if (usersQuery.isError) return <ErrorState message={getApiErrorMessage(usersQuery.error)} />;

  return (
    <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[#E4E7EC] text-xs font-semibold text-[#525B69]">
            <th className="px-5 py-3.5">User</th>
            <th className="px-4 py-3.5">Role</th>
            <th className="px-4 py-3.5">Joined</th>
            <th className="px-4 py-3.5 text-right">Orders</th>
            <th className="px-4 py-3.5">Account state</th>
            <th className="px-5 py-3.5 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E4E7EC]">
          {usersQuery.data?.map((user) => (
            <tr key={user.id}>
              <td className="px-5 py-4">
                <p className="font-medium text-[#111827]">{user.name}</p>
                <p className="text-xs text-[#525B69]">{user.email}</p>
              </td>
              <td className="px-4 py-4 capitalize text-[#525B69]">{user.role}</td>
              <td className="px-4 py-4 text-[#525B69] whitespace-nowrap">{formatDate(user.createdAt)}</td>
              <td className="px-4 py-4 text-right font-mono tabular-nums text-[#525B69]">
                {user.orderCount ?? 0}
              </td>
              <td className="px-4 py-4 text-xs font-medium">
                {user.isActive ? (
                  <span className="text-[#166534]">Active</span>
                ) : (
                  <span className="text-[#991B1B]">Deactivated</span>
                )}
              </td>
              <td className="px-5 py-4 text-right">
                {user.id !== currentUser?.id && (
                  <Button
                    size="sm"
                    variant={user.isActive ? 'secondary' : 'primary'}
                    disabled={toggleMutation.isPending}
                    onClick={() =>
                      toggleMutation.mutate({ id: user.id, isActive: !user.isActive })
                    }
                  >
                    {user.isActive ? 'Deactivate' : 'Reactivate'}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
