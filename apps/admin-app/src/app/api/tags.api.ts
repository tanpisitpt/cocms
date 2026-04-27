import { httpClient } from './http-client';

export interface Tag {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTagPayload {
  name: string;
  slug?: string;
  description?: string;
}

export type UpdateTagPayload = Partial<CreateTagPayload>;

export async function listTags(): Promise<Tag[]> {
  const { data } = await httpClient.get<Tag[]>('/v1/tags');
  return data;
}

export async function createTag(payload: CreateTagPayload): Promise<Tag> {
  const { data } = await httpClient.post<Tag>('/v1/tags', payload);
  return data;
}

export async function updateTag(id: string, payload: UpdateTagPayload): Promise<Tag> {
  const { data } = await httpClient.patch<Tag>(`/v1/tags/${id}`, payload);
  return data;
}

export async function deleteTag(id: string): Promise<void> {
  await httpClient.delete(`/v1/tags/${id}`);
}
