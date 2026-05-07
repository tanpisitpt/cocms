import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { UserFormPage } from './user-form.page';
import * as usersApi from '../../api/users.api';

vi.mock('../../api/users.api');

const mockUser: usersApi.User = {
  id: 'user-1',
  fullName: 'Alice',
  email: 'alice@example.com',
  role: 'author',
  status: 'active',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function makeWrapper(initialPath = '/users/new') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/users/new" element={children} />
            <Route path="/users/:id/edit" element={children} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };
}

describe('UserFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usersApi.createUser).mockResolvedValue(mockUser);
    vi.mocked(usersApi.updateUser).mockResolvedValue(mockUser);
    vi.mocked(usersApi.getUser).mockResolvedValue(mockUser);
  });

  it('renders New User heading', () => {
    render(<UserFormPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /new user/i })).toBeInTheDocument();
  });

  it('renders full name input', () => {
    render(<UserFormPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it('renders email input', () => {
    render(<UserFormPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  });

  it('renders password input', () => {
    render(<UserFormPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
  });

  it('renders confirm password input', () => {
    render(<UserFormPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
  });

  it('renders create button', () => {
    render(<UserFormPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /create/i })).toBeInTheDocument();
  });

  it('shows password mismatch error', async () => {
    const user = userEvent.setup();
    render(<UserFormPage />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Different!');
    await user.click(screen.getByRole('button', { name: /create/i }));
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('submits form and calls createUser', async () => {
    const user = userEvent.setup();
    render(<UserFormPage />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret123!');
    await user.click(screen.getByRole('button', { name: /create/i }));
    await waitFor(() =>
      expect(usersApi.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ full_name: 'Alice', email: 'alice@example.com' }),
      ),
    );
  });

  it('loads existing user data in edit mode', async () => {
    render(<UserFormPage />, { wrapper: makeWrapper('/users/user-1/edit') });
    expect(await screen.findByRole('heading', { name: /edit user/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByLabelText(/full name/i)).toHaveValue('Alice');
    });
  });
});
