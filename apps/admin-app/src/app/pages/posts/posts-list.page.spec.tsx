import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { PostsListPage } from './posts-list.page';
import * as postsApi from '../../api/posts.api';

vi.mock('../../api/posts.api');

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
        <MemoryRouter initialEntries={['/posts']}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
}

describe('PostsListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postsApi.listPosts).mockResolvedValue(emptyResponse);
  });

  it('renders the posts heading', () => {
    render(<PostsListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /posts/i })).toBeInTheDocument();
  });

  it('renders a New Post link', () => {
    render(<PostsListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('link', { name: /new post/i })).toBeInTheDocument();
  });

  it('renders a status filter', () => {
    render(<PostsListPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });
});
