import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import slugify from 'slugify';
import * as pagesApi from '../../api/pages.api';
import { RichTextEditor } from '../../components/rich-text-editor/rich-text-editor';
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

const STATUS_OPTIONS: { label: string; value: pagesApi.PageStatus }[] = [
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'Archived', value: 'archived' },
];

export function PageEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<pagesApi.PageStatus>('draft');
  const [parentId, setParentId] = useState<string | undefined>(undefined);
  const [slugTouched, setSlugTouched] = useState(false);

  const { data: page } = useQuery({
    queryKey: ['page', id],
    queryFn: () => pagesApi.getPage(id as string),
    enabled: isEdit,
  });

  const { data: allPages } = useQuery({
    queryKey: ['pages', 'all'],
    queryFn: () => pagesApi.listPages({ limit: 100 }),
  });

  useEffect(() => {
    if (page) {
      setTitle(page.title);
      setSlug(page.slug);
      setContent(page.content);
      setStatus(page.status);
      setParentId(page.parentId ?? undefined);
      setSlugTouched(true);
    }
  }, [page]);

  useEffect(() => {
    if (!slugTouched && title) {
      setSlug(slugify(title, { lower: true, strict: true }));
    }
  }, [title, slugTouched]);

  const createMutation = useMutation({
    mutationFn: (payload: pagesApi.CreatePagePayload) => pagesApi.createPage(payload),
    onSuccess: () => navigate('/pages'),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: pagesApi.UpdatePagePayload) => pagesApi.updatePage(id as string, payload),
    onSuccess: () => navigate('/pages'),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    const payload: pagesApi.CreatePagePayload = {
      title,
      slug,
      content,
      status,
      ...(parentId ? { parent_id: parentId } : {}),
    };
    if (isEdit) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  }

  const parentOptions = (allPages?.data ?? []).filter((p) => p.id !== id);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">{isEdit ? 'Edit Page' : 'New Page'}</h1>

      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Slug</Label>
        <Input
          id="slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value);
          }}
          required
        />
      </div>

      <div className="space-y-2">
        <Label>Content</Label>
        <RichTextEditor value={content} onChange={setContent} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <Select value={status} onValueChange={(v) => setStatus(v as pagesApi.PageStatus)}>
          <SelectTrigger id="status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="parent">Parent Page</Label>
        <div className="flex items-center gap-2">
          <Select value={parentId} onValueChange={setParentId}>
            <SelectTrigger id="parent" className="flex-1">
              <SelectValue placeholder="None (top-level)" />
            </SelectTrigger>
            <SelectContent>
              {parentOptions.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {parentId && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setParentId(undefined)}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          Save
        </Button>
        <Button type="button" variant="outline" onClick={() => navigate('/pages')}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
