import api from './axios';

export const companiesApi = {
  getAll: (params) => api.get('/companies', { params }),
  getById: (id) => api.get(`/companies/${id}`),
  getStats: (id) => api.get(`/companies/${id}/stats`),
  create: (data) => api.post('/companies', data),
  update: (id, data) => api.put(`/companies/${id}`, data),
  delete: (id) => api.delete(`/companies/${id}`),
  recalculateScore: (id) => api.post(`/companies/${id}/recalculate-score`),
  bulkUpdate: (data) => api.post('/companies/bulk-update', data),
};

export default companiesApi;