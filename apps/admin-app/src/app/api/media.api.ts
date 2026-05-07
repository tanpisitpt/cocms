import { httpClient } from './http-client';

export interface MediaFile {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  storagePath: string;
  uploadedById: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListMediaParams {
  page?: number;
  limit?: number;
  mimeType?: string;
}

export interface ListMediaResponse {
  data: MediaFile[];
  total: number;
  page: number;
  limit: number;
}

export async function listMedia(params?: ListMediaParams): Promise<ListMediaResponse> {
  const { data } = await httpClient.get<ListMediaResponse>('/v1/media', { params });
  return data;
}

export async function uploadMedia(file: File): Promise<MediaFile> {
  const form = new FormData();
  form.append('file', file);
  const { data } = await httpClient.post<MediaFile>('/v1/media/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function getMedia(id: string): Promise<MediaFile> {
  const { data } = await httpClient.get<MediaFile>(`/v1/media/${id}`);
  return data;
}

export async function deleteMedia(id: string): Promise<{ warnings: string[] }> {
  const { data } = await httpClient.delete<{ warnings: string[] }>(`/v1/media/${id}`);
  return data;
}

export function getFileUrl(storagePath: string): string {
  const base = (import.meta.env['VITE_API_URL'] as string) ?? 'http://localhost:3000';
  const clean = storagePath.replace(/\\/g, '/').replace(/^uploads\//, '');
  return `${base}/uploads/${clean}`;
}
