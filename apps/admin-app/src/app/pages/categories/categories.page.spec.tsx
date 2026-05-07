import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { Page } from './index';
import * as categoriesApi from '../../api/categories.api';

vi.mock('../../api/categories.api');

const mockCategory = {
  id: 'cat-1',
  name: 'Tech',
  slug: 'tech',
  description: null,
  parentId: null,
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

describe('CategoriesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([]);
    vi.mocked(categoriesApi.createCategory).mockResolvedValue(mockCategory);
    vi.mocked(categoriesApi.updateCategory).mockResolvedValue(mockCategory);
    vi.mocked(categoriesApi.deleteCategory).mockResolvedValue(undefined as never);
  });

  it('renders Categories heading', () => {
    render(<Page />, { wrapper: makeWrapper() });
    expect(screen.getByRole('heading', { name: /categories/i })).toBeInTheDocument();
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
    const nameInput = screen.getByLabelText(/^name/i);
    await user.type(nameInput, 'My Category');
    await waitFor(() => expect(screen.getByLabelText(/^slug/i)).not.toHaveValue(''));
  });

  it('submits form and calls createCategory', async () => {
    const user = userEvent.setup();
    render(<Page />, { wrapper: makeWrapper() });
    await user.type(screen.getByLabelText(/^name/i), 'Tech');
    await user.type(screen.getByLabelText(/^slug/i), 'tech');
    await user.click(screen.getByRole('button', { name: /create/i }));
    await waitFor(() =>
      expect(categoriesApi.createCategory).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Tech' }),
      ),
    );
  });

  it('shows categories from API in the table', async () => {
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([mockCategory]);
    render(<Page />, { wrapper: makeWrapper() });
    const cells = await screen.findAllByText('Tech');
    expect(cells.length).toBeGreaterThanOrEqual(1);
  });

  it('clicking Edit populates the form', async () => {
    const user = userEvent.setup();
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([mockCategory]);
    render(<Page />, { wrapper: makeWrapper() });
    const editBtn = await screen.findByRole('button', { name: /edit/i });
    await user.click(editBtn);
    expect(screen.getByLabelText(/^name/i)).toHaveValue('Tech');
  });

  it('cancel clears the edit form', async () => {
    const user = userEvent.setup();
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([mockCategory]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.getByLabelText(/^name/i)).toHaveValue('');
  });

  it('submitting in edit mode calls updateCategory', async () => {
    const user = userEvent.setup();
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([mockCategory]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /update/i }));
    await waitFor(() =>
      expect(categoriesApi.updateCategory).toHaveBeenCalledWith(
        'cat-1',
        expect.objectContaining({ name: 'Tech' }),
      ),
    );
  });

  it('clicking Delete button opens confirm dialog', async () => {
    const user = userEvent.setup();
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([mockCategory]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    expect(screen.getByText(/delete category/i)).toBeInTheDocument();
  });

  it('confirming delete calls deleteCategory', async () => {
    const user = userEvent.setup();
    vi.mocked(categoriesApi.listCategories).mockResolvedValue([mockCategory]);
    render(<Page />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /delete/i }));
    const confirmBtn = screen.getAllByRole('button', { name: /delete/i }).at(-1)!;
    await user.click(confirmBtn);
    await waitFor(() => expect(categoriesApi.deleteCategory).toHaveBeenCalledWith('cat-1'));
  });
});
