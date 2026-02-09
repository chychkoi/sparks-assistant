import { apiClient } from './client.js';

export async function listUsers(status?: string) {
  const response = await apiClient.get('/admin/users', { params: status ? { status } : {} });
  return response.data;
}

export async function getUser(id: string) {
  const response = await apiClient.get(`/admin/users/${id}`);
  return response.data;
}

export async function updateUserStatus(id: string, status: 'APPROVED' | 'REJECTED') {
  const response = await apiClient.patch(`/admin/users/${id}/status`, { status });
  return response.data;
}

export async function getAnalytics(params?: { startDate?: string; endDate?: string }) {
  const response = await apiClient.get('/admin/analytics', { params });
  return response.data;
}
