import api from './axios';

export const contactsApi = {
  getAll: (params) => api.get('/contacts', { params }),
  getById: (id) => api.get(`/contacts/${id}`),
  getStats: (id) => api.get(`/contacts/${id}/stats`),
  create: (data) => api.post('/contacts', data),
  update: (id, data) => api.put(`/contacts/${id}`, data),
  delete: (id) => api.delete(`/contacts/${id}`),
  bulkUpdate: (data) => api.post('/contacts/bulk-update', data),
};

export default contactsApi;