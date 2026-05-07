import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { PostEditorPage } from './post-editor.page';
import * as postsApi from '../../api/posts.api';

vi.mock('../../api/posts.api');
vi.mock('../../api/media.api', () => ({
  getFileUrl: (path: string) => `http://localhost:3000/${path}`,
}));
vi.mock('../../components/media-picker/media-picker', () => ({
  MediaPicker: ({
    open,
    onSelect,
    onClose,
  }: {
    open: boolean;
    onSelect: (f: { id: string; storagePath: string }) => void;
    onClose: () => void;
  }) =>
    open ? (
      <div data-testid="media-picker">
        <button
          onClick={() => onSelect({ id: 'img-1', storagePath: 'uploads/img.jpg' })}
        >
          Pick Image
        </button>
        <button onClick={onClose}>Close Picker</button>
      </div>
    ) : null,
}));
vi.mock('../../components/rich-text-editor/rich-text-editor', () => ({
  RichTextEditor: ({ onChange }: { onChange: (v: string) => void }) => (
    <textarea
      data-testid="rich-text-editor"
      onChange={(e) => onChange((e.target as unknown as { value: string }).value)}
    />
  ),
}));

function makeWrapper(initialPath = '/posts/new') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/posts/new" element={children} />
            <Route path="/posts/:id/edit" element={children} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };
}

const mockPost: postsApi.Post = {
  id: 'post-1',
  title: 'Hello',
  slug: 'hello',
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

describe('PostEditorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(postsApi.createPost).mockResolvedValue(mockPost);
    vi.mocked(postsApi.updatePost).mockResolvedValue(mockPost);
  });

  it('renders title input', () => {
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
  });

  it('renders slug input', () => {
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/slug/i)).toBeInTheDocument();
  });

  it('renders rich text editor', () => {
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByTestId('rich-text-editor')).toBeInTheDocument();
  });

  it('renders status select', () => {
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/status/i)).toBeInTheDocument();
  });

  it('renders save button', () => {
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  it('auto-fills slug from title', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/title/i), 'My Post');
    await waitFor(() =>
      expect(screen.getByLabelText(/slug/i)).toHaveValue('my-post'),
    );
  });

  it('submits and calls createPost', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/title/i), 'Hello');
    await user.type(screen.getByLabelText(/slug/i), 'hello');
    await user.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() =>
      expect(postsApi.createPost).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Hello' }),
      ),
    );
  });

  it('renders Choose Image button', () => {
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /choose image/i })).toBeInTheDocument();
  });

  it('clicking Choose Image opens MediaPicker', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    expect(screen.getByTestId('media-picker')).toBeInTheDocument();
  });

  it('selecting image in MediaPicker shows Remove button', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    await user.click(screen.getByRole('button', { name: /pick image/i }));
    expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
  });

  it('clicking Remove clears the featured image', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    await user.click(screen.getByRole('button', { name: /pick image/i }));
    await user.click(screen.getByRole('button', { name: /remove/i }));
    expect(screen.getByRole('button', { name: /choose image/i })).toBeInTheDocument();
  });

  it('closing the picker dismisses it without selecting', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    await user.click(screen.getByRole('button', { name: /close picker/i }));
    expect(screen.queryByTestId('media-picker')).not.toBeInTheDocument();
  });

  it('clicking Cancel navigates away', async () => {
    const user = userEvent.setup();
    render(<PostEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /cancel/i }));
  });
});
