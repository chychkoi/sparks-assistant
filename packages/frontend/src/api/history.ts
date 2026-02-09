import { apiClient } from './client.js';

export async function listGenerations(params?: { page?: number; limit?: number; sortBy?: string; order?: string }) {
  const response = await apiClient.get('/history/generations', { params });
  return response.data;
}

export async function getGeneration(id: string) {
  const response = await apiClient.get(`/history/generations/${id}`);
  return response.data;
}
