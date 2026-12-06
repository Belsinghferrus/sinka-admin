import apiClient from '../lib/api.js';
import bannerService from './banner.service.js';

const endpoint = '/admin/rooms';

const roomService = {
  async list(params, signal) {
    const { data } = await apiClient.get(endpoint, { params, signal });
    return { rooms: data.data.rooms, meta: data.meta };
  },
  async listOptions(status, signal) {
    const byId = new Map();
    let page = 1;
    let totalPages;
    do {
      if (signal?.aborted) break;
      const { data } = await apiClient.get(endpoint, { params: { status, page, limit: 100 }, signal });
      for (const room of data.data.rooms) byId.set(room._id, room);
      totalPages = data.meta.totalPages;
      page++;
    } while (page <= totalPages);
    return [...byId.values()];
  },
  async get(id, signal) {
    const { data } = await apiClient.get(`${endpoint}/${id}`, { signal });
    return data.data.room;
  },
  async countProducts(id, signal) {
    const { data } = await apiClient.get(`${endpoint}/${id}/product-count`, { signal });
    return data.data.counts;
  },
  async listProducts(id, page, signal) {
    const { data } = await apiClient.get(`${endpoint}/${id}/products`, { params: { page, limit: 8 }, signal });
    return { products: data.data.products, meta: data.meta };
  },
  async save(id, payload) {
    const { data } = id
      ? await apiClient.patch(`${endpoint}/${id}`, payload)
      : await apiClient.post(endpoint, payload);
    return data.data.room;
  },
  async setActive(id, isActive) {
    const { data } = await apiClient.patch(`${endpoint}/${id}/status`, { isActive });
    return data.data.room;
  },
  async remove(id) {
    await apiClient.delete(`${endpoint}/${id}`);
  },
  async uploadImage(file) {
    const image = await bannerService.uploadBannerImage(file);
    if (!image?.url) throw new Error('The upload did not return an image URL.');
    return image.url;
  },
};

export default roomService;
