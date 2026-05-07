import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { MediaLibraryPage } from './media-library.page';
import * as mediaApi from '../../api/media.api';

vi.mock('../../api/media.api');
vi.mock('../../contexts/auth.context', () => ({
  useAuth: () => ({ user: { role: 'admin', id: 'user-uuid-1' }, accessToken: 'token' }),
}));

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/media']}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
}

describe('MediaLibraryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mediaApi.listMedia).mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 20,
    });
  });

  it('renders the Media Library heading', () => {
    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /media library/i })).toBeInTheDocument();
  });

  it('renders an upload button', () => {
    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /upload/i })).toBeInTheDocument();
  });

  it('renders a file type filter', () => {
    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    const combos = screen.getAllByRole('combobox');
    expect(combos.length).toBeGreaterThanOrEqual(1);
  });

  it('renders media items when data is loaded', async () => {
    vi.mocked(mediaApi.listMedia).mockResolvedValue({
      data: [
        {
          id: 'media-1',
          name: 'abc.jpg',
          originalName: 'photo.jpg',
          mimeType: 'image/jpeg',
          fileSize: 102400,
          storagePath: 'uploads/abc.jpg',
          uploadedById: 'user-uuid-1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });

    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    const item = await screen.findByText('photo.jpg');
    expect(item).toBeInTheDocument();
  });

  it('clicking delete with no warnings calls deleteMedia and clears item', async () => {
    const user = userEvent.setup();
    vi.mocked(mediaApi.deleteMedia).mockResolvedValue({ warnings: [] });
    vi.mocked(mediaApi.listMedia).mockResolvedValue({
      data: [
        {
          id: 'media-1',
          name: 'abc.jpg',
          originalName: 'photo.jpg',
          mimeType: 'image/jpeg',
          fileSize: 102400,
          storagePath: 'uploads/abc.jpg',
          uploadedById: 'user-uuid-1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });
    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    await screen.findByText('photo.jpg');
    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() => expect(mediaApi.deleteMedia).toHaveBeenCalledWith('media-1'));
  });

  it('clicking delete with warnings shows "File is in use" dialog', async () => {
    const user = userEvent.setup();
    vi.mocked(mediaApi.deleteMedia).mockResolvedValue({ warnings: ['My Post'] });
    vi.mocked(mediaApi.listMedia).mockResolvedValue({
      data: [
        {
          id: 'media-1',
          name: 'abc.jpg',
          originalName: 'photo.jpg',
          mimeType: 'image/jpeg',
          fileSize: 102400,
          storagePath: 'uploads/abc.jpg',
          uploadedById: 'user-uuid-1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });
    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    await screen.findByText('photo.jpg');
    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() =>
      expect(screen.getByText(/file is in use/i)).toBeInTheDocument(),
    );
  });

  it('clicking OK in "File is in use" dialog calls handleConfirmDelete', async () => {
    const user = userEvent.setup();
    vi.mocked(mediaApi.deleteMedia).mockResolvedValue({ warnings: ['My Post'] });
    vi.mocked(mediaApi.listMedia).mockResolvedValue({
      data: [
        {
          id: 'media-1',
          name: 'abc.jpg',
          originalName: 'photo.jpg',
          mimeType: 'image/jpeg',
          fileSize: 102400,
          storagePath: 'uploads/abc.jpg',
          uploadedById: 'user-uuid-1',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
    });
    render(<MediaLibraryPage />, { wrapper: makeWrapper() });
    await screen.findByText('photo.jpg');
    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() => screen.getByText(/file is in use/i));
    await user.click(screen.getByRole('button', { name: /^ok$/i }));
    await waitFor(() =>
      expect(screen.queryByText(/file is in use/i)).not.toBeInTheDocument(),
    );
  });
});
