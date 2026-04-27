import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import slugify from 'slugify';
import * as tagsApi from '../../api/tags.api';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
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

interface FormState {
  name: string;
  slug: string;
  description: string;
  slugTouched: boolean;
}

const emptyForm = (): FormState => ({ name: '', slug: '', description: '', slugTouched: false });

export function Page() {
  const [form, setForm] = useState<FormState>(emptyForm());
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: tags = [] } = useQuery({
    queryKey: ['tags'],
    queryFn: tagsApi.listTags,
  });

  useEffect(() => {
    if (!form.slugTouched && form.name) {
      setForm((f) => ({ ...f, slug: slugify(form.name, { lower: true, strict: true }) }));
    }
  }, [form.name, form.slugTouched]);

  const createMutation = useMutation({
    mutationFn: (payload: tagsApi.CreateTagPayload) => tagsApi.createTag(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tags'] });
      setForm(emptyForm());
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: tagsApi.UpdateTagPayload }) =>
      tagsApi.updateTag(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tags'] });
      setForm(emptyForm());
      setEditId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tagsApi.deleteTag(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tags'] });
      setDeleteId(null);
    },
  });

  function handleEdit(tag: tagsApi.Tag) {
    setEditId(tag.id);
    setForm({ name: tag.name, slug: tag.slug, description: tag.description ?? '', slugTouched: true });
  }

  function handleCancel() {
    setEditId(null);
    setForm(emptyForm());
  }

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    const payload: tagsApi.CreateTagPayload = {
      name: form.name,
      slug: form.slug,
      ...(form.description ? { description: form.description } : {}),
    };
    if (editId) {
      updateMutation.mutate({ id: editId, payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Tags</h1>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-md border p-4 max-w-lg">
        <h2 className="font-semibold">{editId ? 'Edit Tag' : 'New Tag'}</h2>

        <div className="space-y-2">
          <Label htmlFor="tag-name">Name</Label>
          <Input
            id="tag-name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tag-slug">Slug</Label>
          <Input
            id="tag-slug"
            value={form.slug}
            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value, slugTouched: true }))}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tag-desc">Description</Label>
          <Input
            id="tag-desc"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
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
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {tags.map((tag) => (
              <tr key={tag.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{tag.name}</td>
                <td className="p-3 text-muted-foreground">{tag.slug}</td>
                <td className="p-3 text-right space-x-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(tag)}>
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteId(tag.id)}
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
            <AlertDialogTitle>Delete tag?</AlertDialogTitle>
            <AlertDialogDescription>
              Posts keep their content. This cannot be undone.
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
