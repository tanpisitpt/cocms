import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { LoginPage } from './login.page';
import { AuthContext } from '../../contexts/auth.context';
import type { AuthContextValue } from '../../contexts/auth.context';
import * as authApi from '../../api/auth.api';

vi.mock('../../api/auth.api');

const mockLogin = vi.fn();

function makeWrapper(loginFn = mockLogin) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const authValue: AuthContextValue = {
    user: null,
    accessToken: null,
    login: loginFn,
    logout: vi.fn(),
  };
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter>{children}</MemoryRouter>
        </AuthContext.Provider>
      </QueryClientProvider>
    );
  };
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders email input, password input, and submit button', () => {
    render(<LoginPage />, { wrapper: makeWrapper() });

    expect(screen.getByRole('textbox', { name: /email/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('calls login with email and password on submit', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ access_token: 'tok', expires_in: 900 });
    const user = userEvent.setup();
    render(<LoginPage />, { wrapper: makeWrapper() });

    await user.type(screen.getByRole('textbox', { name: /email/i }), 'admin@cocms.io');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({ access_token: 'tok', expires_in: 900 });
    });
  });

  it('shows error message when login API fails', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error('Invalid credentials'));
    const user = userEvent.setup();
    render(<LoginPage />, { wrapper: makeWrapper() });

    await user.type(screen.getByRole('textbox', { name: /email/i }), 'bad@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });
});
