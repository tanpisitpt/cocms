import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import * as usersApi from '../../api/users.api';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';

const ROLE_OPTIONS = [
  { label: 'Author', value: 'author' },
  { label: 'Editor', value: 'editor' },
  { label: 'Admin', value: 'admin' },
  { label: 'Super Admin', value: 'super_admin' },
];

export function UserFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [role, setRole] = useState('author');

  const { data: user } = useQuery({
    queryKey: ['user', id],
    queryFn: () => usersApi.getUser(id as string),
    enabled: isEdit,
  });

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setEmail(user.email);
      setRole(user.role);
    }
  }, [user]);

  const createMutation = useMutation({
    mutationFn: (payload: usersApi.CreateUserPayload) => usersApi.createUser(payload),
    onSuccess: () => navigate('/users'),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: usersApi.UpdateUserPayload) =>
      usersApi.updateUser(id as string, payload),
    onSuccess: () => navigate('/users'),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (password || !isEdit) {
      if (password !== confirmPassword) {
        setPasswordError('Passwords do not match');
        return;
      }
    }
    setPasswordError('');
    if (isEdit) {
      const payload: usersApi.UpdateUserPayload = {
        full_name: fullName,
        role,
        ...(password ? { password } : {}),
      };
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate({ full_name: fullName, email, password, role });
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      autoComplete="off"
      className="space-y-6 max-w-lg"
    >
      <h1 className="text-2xl font-bold">{isEdit ? 'Edit User' : 'New User'}</h1>

      <div className="space-y-2">
        <Label htmlFor="full_name">Full Name</Label>
        <Input
          id="full_name"
          autoComplete="off"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required={!isEdit}
          disabled={isEdit}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">
          {isEdit ? 'Password (leave blank to keep current)' : 'Password'}
        </Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setPasswordError('');
          }}
          required={!isEdit}
          minLength={8}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirm_password">
          {isEdit ? 'Confirm New Password' : 'Confirm Password'}
        </Label>
        <Input
          id="confirm_password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            setPasswordError('');
          }}
          required={!isEdit}
          minLength={8}
        />
        {passwordError && (
          <p className="text-sm text-destructive">{passwordError}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger id="role">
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
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isEdit ? 'Update' : 'Create'}
        </Button>
        <Button type="button" variant="outline" onClick={() => navigate('/users')}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
