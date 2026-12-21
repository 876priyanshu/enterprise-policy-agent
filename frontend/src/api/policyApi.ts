import { apiClient } from './client';

export interface Policy {
  id: number | string;
  title?: string;
  content?: string;
  department?: string;
  updated_at?: string;
  created_at?: string;
}

export interface PolicyUpdatePayload {
  title?: string;
  content?: string;
  department?: string;
}

export interface DocumentListResponse {
  documents: string[];
}

export const fetchPolicies = async (): Promise<Policy[]> => {
  const res = await apiClient.get('/api/policy/');
  return Array.isArray(res.data) ? res.data : res.data?.policies ?? [];
};

export const getPolicy = async (policyId: number | string): Promise<Policy> => {
  const res = await apiClient.get(`/api/policy/${policyId}`);
  return res.data;
};

export const updatePolicy = async (
  policyId: number | string,
  body: PolicyUpdatePayload
): Promise<Policy> => {
  const res = await apiClient.put(`/api/policy/${policyId}`, body);
  return res.data;
};

export const deletePolicy = async (policyId: number | string): Promise<void> => {
  await apiClient.delete(`/api/policy/${policyId}`);
};

export const fetchDocuments = async (): Promise<string[]> => {
  const res = await apiClient.get<DocumentListResponse | string[]>('/documents');
  if (Array.isArray(res.data)) return res.data;
  return res.data?.documents ?? [];
};