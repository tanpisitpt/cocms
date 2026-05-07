import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { UsersListPage } from './users-list.page';
import * as usersApi from '../../api/users.api';

vi.mock('../../api/users.api');
vi.mock('../../contexts/auth.context', () => ({
  useAuth: () => ({ user: { role: 'admin' }, accessToken: 'token' }),
}));

const mockActiveUser: usersApi.User = {
  id: 'user-1',
  fullName: 'Alice',
  email: 'alice@example.com',
  role: 'author',
  status: 'active',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockInactiveUser: usersApi.User = {
  ...mockActiveUser,
  id: 'user-2',
  fullName: 'Bob',
  status: 'inactive',
};

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/users']}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
}

describe('UsersListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usersApi.listUsers).mockResolvedValue([]);
    vi.mocked(usersApi.deactivateUser).mockResolvedValue(undefined as never);
    vi.mocked(usersApi.reactivateUser).mockResolvedValue(undefined as never);
  });

  it('renders the Users heading', () => {
    render(<UsersListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /users/i })).toBeInTheDocument();
  });

  it('renders a New User link', () => {
    render(<UsersListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('link', { name: /new user/i })).toBeInTheDocument();
  });

  it('renders filter controls', () => {
    render(<UsersListPage />, { wrapper: makeWrapper() });
    const combos = screen.getAllByRole('combobox');
    expect(combos.length).toBeGreaterThanOrEqual(1);
  });

  it('shows active user in the table', async () => {
    vi.mocked(usersApi.listUsers).mockResolvedValue([mockActiveUser]);
    render(<UsersListPage />, { wrapper: makeWrapper() });
    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('alice@example.com')).toBeInTheDocument();
  });

  it('clicking Deactivate opens confirm dialog', async () => {
    const user = userEvent.setup();
    vi.mocked(usersApi.listUsers).mockResolvedValue([mockActiveUser]);
    render(<UsersListPage />, { wrapper: makeWrapper() });
    const btn = await screen.findByRole('button', { name: /deactivate/i });
    await user.click(btn);
    expect(screen.getByText(/deactivate user/i)).toBeInTheDocument();
  });

  it('confirms deactivation calls deactivateUser', async () => {
    const user = userEvent.setup();
    vi.mocked(usersApi.listUsers).mockResolvedValue([mockActiveUser]);
    render(<UsersListPage />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /deactivate/i }));
    await user.click(screen.getByRole('button', { name: /^deactivate$/i }));
    await waitFor(() => expect(usersApi.deactivateUser).toHaveBeenCalledWith('user-1'));
  });

  it('shows Reactivate for inactive users', async () => {
    vi.mocked(usersApi.listUsers).mockResolvedValue([mockInactiveUser]);
    render(<UsersListPage />, { wrapper: makeWrapper() });
    expect(await screen.findByRole('button', { name: /reactivate/i })).toBeInTheDocument();
  });

  it('clicking Reactivate calls reactivateUser', async () => {
    const user = userEvent.setup();
    vi.mocked(usersApi.listUsers).mockResolvedValue([mockInactiveUser]);
    render(<UsersListPage />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /reactivate/i }));
    await waitFor(() => expect(usersApi.reactivateUser).toHaveBeenCalledWith('user-2'));
  });
});
