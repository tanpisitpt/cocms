import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { UsersListPage } from './users-list.page';
import * as usersApi from '../../api/users.api';

vi.mock('../../api/users.api');
vi.mock('../../contexts/auth.context', () => ({
  useAuth: () => ({ user: { role: 'admin' }, accessToken: 'token' }),
}));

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
});
