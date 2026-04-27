import { httpClient } from './http-client';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  full_name: string;
  email: string;
  password: string;
  role: string;
}

export interface UpdateUserPayload {
  full_name?: string;
  password?: string;
  role?: string;
}

export async function listUsers(params?: { role?: string; status?: string }): Promise<User[]> {
  const { data } = await httpClient.get<User[]>('/v1/users', { params });
  return data;
}

export async function getUser(id: string): Promise<User> {
  const { data } = await httpClient.get<User>(`/v1/users/${id}`);
  return data;
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  const { data } = await httpClient.post<User>('/v1/users', payload);
  return data;
}

export async function updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
  const { data } = await httpClient.patch<User>(`/v1/users/${id}`, payload);
  return data;
}

export async function reactivateUser(id: string): Promise<void> {
  await httpClient.patch(`/v1/users/${id}/reactivate`);
}

export async function deactivateUser(id: string): Promise<void> {
  await httpClient.patch(`/v1/users/${id}/deactivate`);
}
