import apiClient from '../lib/api.js';

export const categoryService = {
  async getCategories(status = 'all', signal) {
    const response = await apiClient.get('/admin/categories', { params: status === 'all' ? {} : { status }, ...(signal ? { signal } : {}) });
    return response.data?.data || { categories: [], subcategories: [] };
  },
  async getCategory(id) {
    const response = await apiClient.get(`/admin/categories/${id}`);
    return response.data?.data?.category;
  },
  async createCategory(payload) {
    const response = await apiClient.post('/admin/categories', payload);
    return response.data?.data?.category;
  },
  async updateCategory(id, payload) {
    const response = await apiClient.patch(`/admin/categories/${id}`, payload);
    return response.data?.data?.category;
  },
  async deleteCategory(id) {
    const response = await apiClient.delete(`/admin/categories/${id}`);
    return response.data?.data?.category;
  },
};

export default categoryService;
