import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { PageEditorPage } from './page-editor.page';
import * as pagesApi from '../../api/pages.api';

vi.mock('../../api/pages.api');
vi.mock('../../api/media.api', () => ({
  getFileUrl: (path: string) => `http://localhost:3000/${path}`,
}));
vi.mock('../../components/rich-text-editor/rich-text-editor', () => ({
  RichTextEditor: ({ onChange }: { onChange: (v: string) => void }) => (
    <textarea
      data-testid="rich-text-editor"
      onChange={(e) => onChange((e.target as unknown as { value: string }).value)}
    />
  ),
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

function makeWrapper(initialPath = '/pages/new') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/pages/new" element={children} />
            <Route path="/pages/:id/edit" element={children} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };
}

const mockPage: pagesApi.Page = {
  id: 'page-1',
  title: 'About',
  slug: 'about',
  content: '',
  status: 'draft',
  authorId: 'user-1',
  parentId: null,
  featuredImageId: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const emptyPagesResponse = {
  data: [],
  meta: { total: 0, page: 1, limit: 20, total_pages: 0 },
};

describe('PageEditorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pagesApi.listPages).mockResolvedValue(emptyPagesResponse);
    vi.mocked(pagesApi.createPage).mockResolvedValue(mockPage);
    vi.mocked(pagesApi.updatePage).mockResolvedValue(mockPage);
  });

  it('renders New Page heading', () => {
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /new page/i })).toBeInTheDocument();
  });

  it('renders title input', () => {
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/title/i)).toBeInTheDocument();
  });

  it('renders slug input', () => {
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByLabelText(/slug/i)).toBeInTheDocument();
  });

  it('renders rich text editor', () => {
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByTestId('rich-text-editor')).toBeInTheDocument();
  });

  it('renders save button', () => {
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  it('auto-fills slug from title', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/title/i), 'My Page');
    await waitFor(() => expect(screen.getByLabelText(/slug/i)).not.toHaveValue(''));
  });

  it('submits and calls createPage', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/title/i), 'About');
    await user.type(screen.getByLabelText(/slug/i), 'about');
    await user.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() =>
      expect(pagesApi.createPage).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'About' }),
      ),
    );
  });

  it('renders Choose Image button', () => {
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    expect(screen.getByRole('button', { name: /choose image/i })).toBeInTheDocument();
  });

  it('clicking Choose Image opens MediaPicker', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    expect(screen.getByTestId('media-picker')).toBeInTheDocument();
  });

  it('selecting image in MediaPicker shows Remove button', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    await user.click(screen.getByRole('button', { name: /pick image/i }));
    expect(screen.getByRole('button', { name: /remove/i })).toBeInTheDocument();
  });

  it('clicking Remove clears the featured image', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    await user.click(screen.getByRole('button', { name: /pick image/i }));
    await user.click(screen.getByRole('button', { name: /remove/i }));
    expect(screen.getByRole('button', { name: /choose image/i })).toBeInTheDocument();
  });

  it('closing the picker dismisses it without selecting', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /choose image/i }));
    await user.click(screen.getByRole('button', { name: /close picker/i }));
    expect(screen.queryByTestId('media-picker')).not.toBeInTheDocument();
  });

  it('clicking Cancel navigates away', async () => {
    const user = userEvent.setup();
    render(<PageEditorPage />, { wrapper: makeWrapper() });
    await user.click(screen.getByRole('button', { name: /cancel/i }));
  });
});
