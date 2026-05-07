import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Page } from './index';
import * as tagsApi from '../../api/tags.api';

vi.mock('../../api/tags.api');

const mockTag = {
  id: 'tag-1',
  name: 'React',
  slug: 'react',
  description: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function makeWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
}

describe('TagsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(tagsApi.listTags).mockResolvedValue([]);
    vi.mocked(tagsApi.createTag).mockResolvedValue(mockTag);
    vi.mocked(tagsApi.updateTag).mockResolvedValue(mockTag);
    vi.mocked(tagsApi.deleteTag).mockResolvedValue(undefined as never);
  });

  it('renders Tags heading', () => {
    render(<Page />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /tags/i })).toBeInTheDocument();
  });

  it('renders name input', () => {
    render(<Page />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/^name/i)).toBeInTheDocument();
  });

  it('renders slug input', () => {
    render(<Page />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/^slug/i)).toBeInTheDocument();
  });

  it('renders create button', () => {
    render(<Page />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /create/i })).toBeInTheDocument();
  });

  it('auto-fills slug from name', async () => {
    const user = userEvent.setup();
    render(<Page />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/^name/i), 'My Tag');
    await waitFor(() => expect(screen.getByLabelText(/^slug/i)).not.toHaveValue(''));
  });

  it('submits form and calls createTag', async () => {
    const user = userEvent.setup();
    render(<Page />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/^name/i), 'React');
    await user.type(screen.getByLabelText(/^slug/i), 'react');
    await user.click(screen.getByRole('button', { name: /create/i }));
    await waitFor(() =>
      expect(tagsApi.createTag).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'React' }),
      ),
    );
  });

  it('shows tags from API in the table', async () => {
    vi.mocked(tagsApi.listTags).mockResolvedValue([mockTag]);
    render(<Page />, { wrapper: makeWrapper() });
    expect(await screen.findByText('React')).toBeInTheDocument();
  });

  it('clicking Edit populates the form', async () => {
    const user = userEvent.setup();
    vi.mocked(tagsApi.listTags).mockResolvedValue([mockTag]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    expect(screen.getByLabelText(/^name/i)).toHaveValue('React');
  });

  it('cancel clears the edit form', async () => {
    const user = userEvent.setup();
    vi.mocked(tagsApi.listTags).mockResolvedValue([mockTag]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.getByLabelText(/^name/i)).toHaveValue('');
  });

  it('submitting in edit mode calls updateTag', async () => {
    const user = userEvent.setup();
    vi.mocked(tagsApi.listTags).mockResolvedValue([mockTag]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /update/i }));
    await waitFor(() =>
      expect(tagsApi.updateTag).toHaveBeenCalledWith(
        'tag-1',
        expect.objectContaining({ name: 'React' }),
      ),
    );
  });

  it('clicking Delete button opens confirm dialog', async () => {
    const user = userEvent.setup();
    vi.mocked(tagsApi.listTags).mockResolvedValue([mockTag]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    expect(screen.getByText(/delete tag/i)).toBeInTheDocument();
  });

  it('confirming delete calls deleteTag', async () => {
    const user = userEvent.setup();
    vi.mocked(tagsApi.listTags).mockResolvedValue([mockTag]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    const confirmBtn = screen.getAllByRole('button', { name: /delete/i }).at(-1)!;
    await user.click(confirmBtn);
    await waitFor(() => expect(tagsApi.deleteTag).toHaveBeenCalledWith('tag-1'));
  });
});
