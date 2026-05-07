import { httpClient } from './http-client';

export type PostStatus = 'draft' | 'published' | 'archived' | 'scheduled';

export interface PostAuthor {
  id: string;
  fullName: string;
}

export interface PostCategory {
  id: string;
  name: string;
}

export interface PostTag {
  id: string;
  name: string;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: PostStatus;
  author: PostAuthor;
  categories: PostCategory[];
  tags: PostTag[];
  featuredImageId: string | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostListMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PostListResponse {
  data: Post[];
  meta: PostListMeta;
}

export interface ListPostsParams {
  status?: PostStatus;
  author_id?: string;
  category_id?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
}

export interface CreatePostPayload {
  title: string;
  content?: string;
  slug?: string;
  status?: PostStatus;
  category_ids?: string[];
  tag_ids?: string[];
  featured_image_id?: string;
  scheduled_at?: string;
}

export type UpdatePostPayload = Partial<CreatePostPayload>;

export async function listPosts(params?: ListPostsParams): Promise<PostListResponse> {
  const { data } = await httpClient.get<PostListResponse>('/v1/posts', { params });
  return data;
}

export async function createPost(payload: CreatePostPayload): Promise<Post> {
  const { data } = await httpClient.post<Post>('/v1/posts', payload);
  return data;
}

export async function getPost(id: string): Promise<Post> {
  const { data } = await httpClient.get<Post>(`/v1/posts/${id}`);
  return data;
}

export async function updatePost(id: string, payload: UpdatePostPayload): Promise<Post> {
  const { data } = await httpClient.patch<Post>(`/v1/posts/${id}`, payload);
  return data;
}

export async function deletePost(id: string): Promise<void> {
  await httpClient.delete(`/v1/posts/${id}`);
}
