import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import slugify from 'slugify';
import * as categoriesApi from '../../api/categories.api';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../../components/ui/alert-dialog';

const NO_PARENT = '__none__';

interface FormState {
  name: string;
  slug: string;
  description: string;
  parentId: string | null;
  slugTouched: boolean;
}

const emptyForm = (): FormState => ({
  name: '',
  slug: '',
  description: '',
  parentId: null,
  slugTouched: false,
});

export function Page() {
  const [form, setForm] = useState<FormState>(emptyForm());
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.listCategories,
  });

  useEffect(() => {
    if (!form.slugTouched && form.name) {
      setForm((f) => ({ ...f, slug: slugify(form.name, { lower: true, strict: true }) }));
    }
  }, [form.name, form.slugTouched]);

  const createMutation = useMutation({
    mutationFn: (payload: categoriesApi.CreateCategoryPayload) =>
      categoriesApi.createCategory(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['categories'] });
      setForm(emptyForm());
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: categoriesApi.UpdateCategoryPayload }) =>
      categoriesApi.updateCategory(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['categories'] });
      setForm(emptyForm());
      setEditId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoriesApi.deleteCategory(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['categories'] });
      setDeleteId(null);
    },
  });

  function handleEdit(cat: categoriesApi.Category) {
    setEditId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      parentId: cat.parentId,
      slugTouched: true,
    });
  }

  function handleCancel() {
    setEditId(null);
    setForm(emptyForm());
  }

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    const payload: categoriesApi.CreateCategoryPayload = {
      name: form.name,
      slug: form.slug,
      ...(form.description ? { description: form.description } : {}),
      ...(form.parentId ? { parent_id: form.parentId } : {}),
    };
    if (editId) {
      updateMutation.mutate({ id: editId, payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const parentOptions = categories.filter((c) => c.id !== editId);
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Categories</h1>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-md border p-4 max-w-lg">
        <h2 className="font-semibold">{editId ? 'Edit Category' : 'New Category'}</h2>

        <div className="space-y-2">
          <Label htmlFor="cat-name">Name</Label>
          <Input
            id="cat-name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cat-slug">Slug</Label>
          <Input
            id="cat-slug"
            value={form.slug}
            onChange={(e) =>
              setForm((f) => ({ ...f, slug: e.target.value, slugTouched: true }))
            }
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cat-desc">Description</Label>
          <Input
            id="cat-desc"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cat-parent">Parent Category</Label>
          <Select
            value={form.parentId ?? NO_PARENT}
            onValueChange={(v) =>
              setForm((f) => ({ ...f, parentId: v === NO_PARENT ? null : v }))
            }
          >
            <SelectTrigger id="cat-parent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PARENT}>None (top-level)</SelectItem>
              {parentOptions.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button type="submit" disabled={isPending}>
            {editId ? 'Update' : 'Create'}
          </Button>
          {editId && (
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-3 text-left font-medium">Name</th>
              <th className="p-3 text-left font-medium">Slug</th>
              <th className="p-3 text-left font-medium">Parent</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.id} className="border-b last:border-0">
                <td className="p-3 font-medium">
                  {cat.parentId && (
                    <span className="mr-2 text-muted-foreground">↳</span>
                  )}
                  {cat.name}
                </td>
                <td className="p-3 text-muted-foreground">{cat.slug}</td>
                <td className="p-3 text-muted-foreground">
                  {cat.parentId ? (categoryById.get(cat.parentId)?.name ?? '—') : '—'}
                </td>
                <td className="p-3 text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(cat)}>
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteId(cat.id)}
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category?</AlertDialogTitle>
            <AlertDialogDescription>
              Posts keep their content. Child categories become top-level. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
