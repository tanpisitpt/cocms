import { render, screen } from '@testing-library/react';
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

describe('PagesListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pagesApi.listPages).mockResolvedValue(emptyResponse);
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
});
