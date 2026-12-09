import api from './axios';

export const campaignsApi = {
  getAll: (params) => api.get('/campaigns', { params }),
  getById: (id) => api.get(`/campaigns/${id}`),
  getStats: (id) => api.get(`/campaigns/${id}/stats`),
  create: (data) => api.post('/campaigns', data),
  update: (id, data) => api.put(`/campaigns/${id}`, data),
  delete: (id) => api.delete(`/campaigns/${id}`),
  launch: (id) => api.post(`/campaigns/${id}/launch`),
  pause: (id) => api.post(`/campaigns/${id}/pause`),
  complete: (id) => api.post(`/campaigns/${id}/complete`),
  clone: (id) => api.post(`/campaigns/${id}/clone`),
  updateMetrics: (id, data) => api.put(`/campaigns/${id}/metrics`, data),
};

export default campaignsApi;