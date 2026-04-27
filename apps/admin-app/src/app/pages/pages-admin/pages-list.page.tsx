import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as pagesApi from '../../api/pages.api';
import { Button } from '../../../components/ui/button';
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

const STATUS_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'Archived', value: 'archived' },
];

export function PagesListPage() {
  const [status, setStatus] = useState<pagesApi.PageStatus | ''>('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['pages', status],
    queryFn: () => pagesApi.listPages(status ? { status } : undefined),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => pagesApi.deletePage(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['pages'] });
      setDeleteId(null);
    },
  });

  const pagesById = new Map(data?.data.map((p) => [p.id, p]) ?? []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pages</h1>
        <Button asChild>
          <Link to="/pages/new">New Page</Link>
        </Button>
      </div>

      <div className="flex gap-2">
        <Select
          value={status}
          onValueChange={(v) => setStatus(v as pagesApi.PageStatus | '')}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value || '__all__'}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-3 text-left font-medium">Title</th>
              <th className="p-3 text-left font-medium">Slug</th>
              <th className="p-3 text-left font-medium">Status</th>
              <th className="p-3 text-left font-medium">Parent</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {data?.data.map((page) => (
              <tr key={page.id} className="border-b last:border-0">
                <td className="p-3">
                  <Link
                    to={`/pages/${page.id}/edit`}
                    className="font-medium hover:underline"
                  >
                    {page.title}
                  </Link>
                </td>
                <td className="p-3 text-muted-foreground">{page.slug}</td>
                <td className="p-3 capitalize">{page.status}</td>
                <td className="p-3 text-muted-foreground">
                  {page.parentId ? (pagesById.get(page.parentId)?.title ?? '—') : '—'}
                </td>
                <td className="p-3 text-right">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteId(page.id)}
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
            <AlertDialogTitle>Delete page?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. Child pages will be unlinked from this parent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
