import { apiClient } from './client.js';
import type { AuthResponse, SignupRequest, LoginRequest, UserProfile } from '@sparks/shared';

export async function signup(data: SignupRequest): Promise<{ user: UserProfile }> {
  const response = await apiClient.post('/auth/signup', data);
  return response.data;
}

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const response = await apiClient.post('/auth/login', data);
  return response.data;
}

export async function refreshToken(token: string): Promise<{ accessToken: string; refreshToken: string }> {
  const response = await apiClient.post('/auth/refresh', { refreshToken: token });
  return response.data;
}

export async function logout(token: string): Promise<void> {
  await apiClient.post('/auth/logout', { refreshToken: token });
}

export async function getMe(): Promise<{ user: UserProfile }> {
  const response = await apiClient.get('/auth/me');
  return response.data;
}
