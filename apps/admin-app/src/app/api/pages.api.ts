import { httpClient } from './http-client';

export type PageStatus = 'draft' | 'published' | 'archived';

export interface Page {
  id: string;
  title: string;
  slug: string;
  content: string;
  status: PageStatus;
  authorId: string;
  parentId: string | null;
  featuredImageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageListMeta {
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PageListResponse {
  data: Page[];
  meta: PageListMeta;
}

export interface ListPagesParams {
  status?: PageStatus;
  author_id?: string;
  parent_id?: string;
  page?: number;
  limit?: number;
}

export interface CreatePagePayload {
  title: string;
  content?: string;
  slug?: string;
  status?: PageStatus;
  parent_id?: string;
  featured_image_id?: string;
}

export type UpdatePagePayload = Partial<CreatePagePayload>;

export async function listPages(params?: ListPagesParams): Promise<PageListResponse> {
  const { data } = await httpClient.get<PageListResponse>('/v1/pages', { params });
  return data;
}

export async function createPage(payload: CreatePagePayload): Promise<Page> {
  const { data } = await httpClient.post<Page>('/v1/pages', payload);
  return data;
}

export async function getPage(id: string): Promise<Page> {
  const { data } = await httpClient.get<Page>(`/v1/pages/${id}`);
  return data;
}

export async function updatePage(id: string, payload: UpdatePagePayload): Promise<Page> {
  const { data } = await httpClient.patch<Page>(`/v1/pages/${id}`, payload);
  return data;
}

export async function deletePage(id: string): Promise<void> {
  await httpClient.delete(`/v1/pages/${id}`);
}
