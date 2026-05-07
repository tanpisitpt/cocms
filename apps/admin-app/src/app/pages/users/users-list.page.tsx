import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as usersApi from '../../api/users.api';
import { useAuth } from '../../contexts/auth.context';
import { Button } from '../../../components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../components/ui/alert-dialog';

const ALL_ROLES = '__all_roles__';
const ALL_STATUSES = '__all_statuses__';

const ROLE_OPTIONS = [
  { label: 'All Roles', value: ALL_ROLES },
  { label: 'Super Admin', value: 'super_admin' },
  { label: 'Admin', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Author', value: 'author' },
];

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: ALL_STATUSES },
  { label: 'Active', value: 'active' },
  { label: 'Inactive', value: 'inactive' },
];

const ROLE_HIERARCHY: Record<string, number> = {
  super_admin: 4,
  admin: 3,
  editor: 2,
  author: 1,
};

export function UsersListPage() {
  const { user: currentUser } = useAuth();
  const [role, setRole] = useState(ALL_ROLES);
  const [status, setStatus] = useState(ALL_STATUSES);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: users = [] } = useQuery({
    queryKey: ['users', role, status],
    queryFn: () => usersApi.listUsers({
      ...(role !== ALL_ROLES ? { role } : {}),
      ...(status !== ALL_STATUSES ? { status } : {}),
    }),
  });

  const reactivateMutation = useMutation({
    mutationFn: (id: string) => usersApi.reactivateUser(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['users'] }),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => usersApi.deactivateUser(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] });
      setDeactivateId(null);
    },
  });

  const currentUserLevel = ROLE_HIERARCHY[currentUser?.role ?? ''] ?? 0;
  const canManage = currentUserLevel >= ROLE_HIERARCHY['admin'];

  const roleLabel = (r: string) => ROLE_OPTIONS.find((o) => o.value === r)?.label ?? r;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Users</h1>
        {canManage && (
          <Button asChild>
            <Link to="/users/new">New User</Link>
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger className="w-[180px]">
            <SelectValue>{ROLE_OPTIONS.find((o) => o.value === role)?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {ROLE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[180px]">
            <SelectValue>{STATUS_OPTIONS.find((o) => o.value === status)?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-3 text-left font-medium">Name</th>
              <th className="p-3 text-left font-medium">Email</th>
              <th className="p-3 text-left font-medium">Role</th>
              <th className="p-3 text-left font-medium">Status</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{u.fullName}</td>
                <td className="p-3 text-muted-foreground">{u.email}</td>
                <td className="p-3">{roleLabel(u.role)}</td>
                <td className="p-3">
                  <span
                    className={
                      u.status === 'active'
                        ? 'text-green-600'
                        : 'text-muted-foreground'
                    }
                  >
                    {u.status}
                  </span>
                </td>
                <td className="p-3 text-right space-x-2">
                  {canManage && (
                    <>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/users/${u.id}/edit`}>Edit</Link>
                      </Button>
                      {u.status === 'active' ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeactivateId(u.id)}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => reactivateMutation.mutate(u.id)}
                          disabled={reactivateMutation.isPending}
                        >
                          Reactivate
                        </Button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AlertDialog
        open={deactivateId !== null}
        onOpenChange={(open) => !open && setDeactivateId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate user?</AlertDialogTitle>
            <AlertDialogDescription>
              This user will lose access immediately. Their sessions will be revoked. This can be undone by editing the user.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deactivateId && deactivateMutation.mutate(deactivateId)}
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
