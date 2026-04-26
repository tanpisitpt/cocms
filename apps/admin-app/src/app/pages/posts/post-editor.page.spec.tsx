import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { PostEditorPage } from './post-editor.page';

vi.mock('../../api/posts.api');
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

describe('PostEditorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
});
