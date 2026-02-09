import { apiClient } from './client.js';

export async function uploadResume(file: File) {
  const formData = new FormData();
  formData.append('resume', file);
  const response = await apiClient.post('/resumes/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function listResumes() {
  const response = await apiClient.get('/resumes');
  return response.data;
}

export async function activateResume(id: string) {
  const response = await apiClient.patch(`/resumes/${id}/activate`);
  return response.data;
}

export async function deleteResume(id: string) {
  const response = await apiClient.delete(`/resumes/${id}`);
  return response.data;
}

export async function downloadResume(id: string) {
  const response = await apiClient.get(`/resumes/${id}/download`, { responseType: 'blob' });
  return response;
}
