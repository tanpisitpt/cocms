import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import slugify from 'slugify';
import * as pagesApi from '../../api/pages.api';
import * as mediaApi from '../../api/media.api';
import { RichTextEditor } from '../../components/rich-text-editor/rich-text-editor';
import { MediaPicker } from '../../components/media-picker/media-picker';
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

const NO_PARENT = '__none__';

export function PageEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<pagesApi.PageStatus>('draft');
  const [parentId, setParentId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [featuredImageId, setFeaturedImageId] = useState<string | null>(null);
  const [featuredImageUrl, setFeaturedImageUrl] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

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
      setParentId(page.parentId);
      setSlugTouched(true);
      setFeaturedImageId(page.featuredImageId ?? null);
      if (page.featuredImageId) {
        mediaApi.getMedia(page.featuredImageId).then((m) => {
          setFeaturedImageUrl(mediaApi.getFileUrl(m.storagePath));
        });
      }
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
      ...(featuredImageId ? { featured_image_id: featuredImageId } : { featured_image_id: undefined }),
    };
    if (isEdit) {
      updateMutation.mutate(payload);
    } else {
      createMutation.mutate(payload);
    }
  }

  function handleMediaSelect(file: mediaApi.MediaFile) {
    setFeaturedImageId(file.id);
    setFeaturedImageUrl(mediaApi.getFileUrl(file.storagePath));
  }

  function handleMediaRemove() {
    setFeaturedImageId(null);
    setFeaturedImageUrl(null);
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
            <SelectValue>{STATUS_OPTIONS.find((o) => o.value === status)?.label}</SelectValue>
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
        <Select
          value={parentId ?? NO_PARENT}
          onValueChange={(v) => setParentId(v === NO_PARENT ? null : v)}
        >
          <SelectTrigger id="parent">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_PARENT}>None (top-level)</SelectItem>
            {parentOptions.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Featured Image</Label>
        {featuredImageUrl ? (
          <div className="relative w-48 h-32 rounded border overflow-hidden">
            <img src={featuredImageUrl} alt="Featured" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={handleMediaRemove}
              className="absolute top-1 right-1 bg-black/60 text-white text-xs rounded px-1"
            >
              Remove
            </button>
          </div>
        ) : (
          <Button type="button" variant="outline" onClick={() => setPickerOpen(true)}>
            Choose Image
          </Button>
        )}
        {featuredImageUrl && (
          <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
            Change Image
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          Save
        </Button>
        <Button type="button" variant="outline" onClick={() => navigate('/pages')}>
          Cancel
        </Button>
      </div>

      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleMediaSelect}
      />
    </form>
  );
}
