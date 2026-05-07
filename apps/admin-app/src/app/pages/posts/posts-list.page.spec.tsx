import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

const mockPost: postsApi.Post = {
  id: 'post-1',
  title: 'Hello World',
  slug: 'hello-world',
  content: '',
  status: 'draft',
  author: { id: 'user-1', fullName: 'Alice' },
  categories: [],
  tags: [],
  featuredImageId: null,
  scheduledAt: null,
  publishedAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('PostsListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postsApi.listPosts).mockResolvedValue(emptyResponse);
    vi.mocked(postsApi.deletePost).mockResolvedValue(undefined as never);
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

  it('shows posts from API in the table', async () => {
    vi.mocked(postsApi.listPosts).mockResolvedValue({
      ...emptyResponse,
      data: [mockPost],
      meta: { ...emptyResponse.meta, total: 1 },
    });
    render(<PostsListPage />, { wrapper: makeWrapper() });
    expect(await screen.findByText('Hello World')).toBeInTheDocument();
  });

  it('clicking Delete opens confirm dialog', async () => {
    const user = userEvent.setup();
    vi.mocked(postsApi.listPosts).mockResolvedValue({
      ...emptyResponse,
      data: [mockPost],
      meta: { ...emptyResponse.meta, total: 1 },
    });
    render(<PostsListPage />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    expect(screen.getByText(/delete post/i)).toBeInTheDocument();
  });

  it('confirms deletion calls deletePost', async () => {
    const user = userEvent.setup();
    vi.mocked(postsApi.listPosts).mockResolvedValue({
      ...emptyResponse,
      data: [mockPost],
      meta: { ...emptyResponse.meta, total: 1 },
    });
    render(<PostsListPage />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    const deleteBtn = screen.getAllByRole('button', { name: /delete/i }).at(-1)!;
    await user.click(deleteBtn);
    await waitFor(() => expect(postsApi.deletePost).toHaveBeenCalledWith('post-1'));
  });
});
