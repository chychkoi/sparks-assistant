import { apiClient } from './client.js';
import type { GenerationRequest, GenerationStatusResponse, DownloadResponse } from '@sparks/shared';

export async function createGeneration(data: GenerationRequest) {
  const response = await apiClient.post('/generations', data);
  return response.data;
}

export async function getGenerationStatus(id: string): Promise<GenerationStatusResponse> {
  const response = await apiClient.get(`/generations/${id}/status`);
  return response.data;
}

export async function getDownloadLink(id: string, format: 'pdf' | 'docx'): Promise<DownloadResponse> {
  const response = await apiClient.get(`/generations/${id}/download/${format}`);
  return response.data;
}
