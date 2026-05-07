import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import slugify from 'slugify';
import * as postsApi from '../../api/posts.api';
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

const STATUS_OPTIONS: { label: string; value: postsApi.PostStatus }[] = [
  { label: 'Draft', value: 'draft' },
  { label: 'Published', value: 'published' },
  { label: 'Archived', value: 'archived' },
  { label: 'Scheduled', value: 'scheduled' },
];

export function PostEditorPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<postsApi.PostStatus>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [featuredImageId, setFeaturedImageId] = useState<string | null>(null);
  const [featuredImageUrl, setFeaturedImageUrl] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const { data: post } = useQuery({
    queryKey: ['post', id],
    queryFn: () => postsApi.getPost(id as string),
    enabled: isEdit,
  });

  useEffect(() => {
    if (post) {
      setTitle(post.title);
      setSlug(post.slug);
      setContent(post.content);
      setStatus(post.status);
      setScheduledAt(post.scheduledAt ?? '');
      setSlugTouched(true);
      setFeaturedImageId(post.featuredImageId ?? null);
      if (post.featuredImageId) {
        mediaApi.getMedia(post.featuredImageId).then((m) => {
          setFeaturedImageUrl(mediaApi.getFileUrl(m.storagePath));
        });
      }
    }
  }, [post]);

  useEffect(() => {
    if (!slugTouched && title) {
      setSlug(slugify(title, { lower: true, strict: true }));
    }
  }, [title, slugTouched]);

  const createMutation = useMutation({
    mutationFn: (payload: postsApi.CreatePostPayload) => postsApi.createPost(payload),
    onSuccess: () => navigate('/posts'),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: postsApi.UpdatePostPayload) => postsApi.updatePost(id as string, payload),
    onSuccess: () => navigate('/posts'),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    const payload: postsApi.CreatePostPayload = {
      title,
      slug,
      content,
      status,
      ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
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

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold">{isEdit ? 'Edit Post' : 'New Post'}</h1>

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
        <Select value={status} onValueChange={(v) => setStatus(v as postsApi.PostStatus)}>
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

      {status === 'scheduled' && (
        <div className="space-y-2">
          <Label htmlFor="scheduled_at">Scheduled At</Label>
          <Input
            id="scheduled_at"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
        </div>
      )}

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
        <Button type="button" variant="outline" onClick={() => navigate('/posts')}>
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
