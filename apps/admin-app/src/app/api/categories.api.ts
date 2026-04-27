import { httpClient } from './http-client';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryPayload {
  name: string;
  slug?: string;
  description?: string;
  parent_id?: string;
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export async function listCategories(): Promise<Category[]> {
  const { data } = await httpClient.get<Category[]>('/v1/categories');
  return data;
}

export async function createCategory(payload: CreateCategoryPayload): Promise<Category> {
  const { data } = await httpClient.post<Category>('/v1/categories', payload);
  return data;
}

export async function updateCategory(id: string, payload: UpdateCategoryPayload): Promise<Category> {
  const { data } = await httpClient.patch<Category>(`/v1/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  await httpClient.delete(`/v1/categories/${id}`);
}
