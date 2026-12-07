import apiClient from './api.js';

const basePath = '/admin/enquiries';

export async function listEnquiries(params, signal) {
  const { data } = await apiClient.get(basePath, { params, signal });
  return { enquiries: data.data.enquiries, meta: data.meta };
}

export async function getEnquiryStats(signal) {
  const { data } = await apiClient.get(basePath + '/stats', { signal });
  return data.data.stats;
}

export async function getEnquiry(id, signal) {
  const { data } = await apiClient.get(`${basePath}/${id}`, { signal });
  return data.data.enquiry;
}

export async function updateEnquiryStatus(id, status) {
  const { data } = await apiClient.patch(`${basePath}/${id}/status`, { status });
  return data.data.enquiry;
}
