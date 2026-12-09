import api from './axios';

export const dealsApi = {
  getAll: (params) => api.get('/deals', { params }),
  getById: (id) => api.get(`/deals/${id}`),
  create: (data) => api.post('/deals', data),
  update: (id, data) => api.put(`/deals/${id}`, data),
  delete: (id) => api.delete(`/deals/${id}`),
  addActivity: (id, data) => api.post(`/deals/${id}/activities`, data),
  getPipeline: () => api.get('/deals/pipeline'),
  getStats: (params) => api.get('/deals/stats', { params }),
  bulkUpdate: (data) => api.post('/deals/bulk-update', data),
};

export default dealsApi;