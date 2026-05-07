import { httpClient } from './http-client';

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  expires_in: number;
}

export interface MeResponse {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export async function login(dto: LoginDto): Promise<AuthResponse> {
  const { data } = await httpClient.post<AuthResponse>('/v1/auth/login', dto);
  return data;
}

export async function refresh(): Promise<AuthResponse> {
  const { data } = await httpClient.post<AuthResponse>('/v1/auth/refresh');
  return data;
}

export async function logout(): Promise<void> {
  await httpClient.delete('/v1/auth/logout');
}

export async function me(): Promise<MeResponse> {
  const { data } = await httpClient.get<MeResponse>('/v1/auth/me');
  return data;
}
