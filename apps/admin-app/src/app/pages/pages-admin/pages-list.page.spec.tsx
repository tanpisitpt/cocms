import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { PagesListPage } from './pages-list.page';
import * as pagesApi from '../../api/pages.api';

vi.mock('../../api/pages.api');

const emptyResponse = {
  data: [],
  meta: { total: 0, page: 1, limit: 20, total_pages: 0 },
};

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/pages']}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
}

const mockPage: pagesApi.Page = {
  id: 'page-1',
  title: 'About Us',
  slug: 'about-us',
  content: '',
  status: 'draft',
  authorId: 'user-1',
  parentId: null,
  featuredImageId: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('PagesListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pagesApi.listPages).mockResolvedValue(emptyResponse);
    vi.mocked(pagesApi.deletePage).mockResolvedValue(undefined as never);
  });

  it('renders the pages heading', () => {
    render(<PagesListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /pages/i })).toBeInTheDocument();
  });

  it('renders a New Page link', () => {
    render(<PagesListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('link', { name: /new page/i })).toBeInTheDocument();
  });

  it('renders a status filter', () => {
    render(<PagesListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('shows pages from API in the table', async () => {
    vi.mocked(pagesApi.listPages).mockResolvedValue({
      ...emptyResponse,
      data: [mockPage],
      meta: { ...emptyResponse.meta, total: 1 },
    });
    render(<PagesListPage />, { wrapper: makeWrapper() });
    expect(await screen.findByText('About Us')).toBeInTheDocument();
  });

  it('clicking Delete opens confirm dialog', async () => {
    const user = userEvent.setup();
    vi.mocked(pagesApi.listPages).mockResolvedValue({
      ...emptyResponse,
      data: [mockPage],
      meta: { ...emptyResponse.meta, total: 1 },
    });
    render(<PagesListPage />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    expect(screen.getByText(/delete page/i)).toBeInTheDocument();
  });

  it('confirms deletion calls deletePage', async () => {
    const user = userEvent.setup();
    vi.mocked(pagesApi.listPages).mockResolvedValue({
      ...emptyResponse,
      data: [mockPage],
      meta: { ...emptyResponse.meta, total: 1 },
    });
    render(<PagesListPage />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    const deleteBtn = screen.getAllByRole('button', { name: /delete/i }).at(-1)!;
    await user.click(deleteBtn);
    await waitFor(() => expect(pagesApi.deletePage).toHaveBeenCalledWith('page-1'));
  });
});
