import api from './axios';

export const notificationsApi = {
  getAll: (params) => api.get('/notifications', { params }),
  getById: (id) => api.get(`/notifications/${id}`),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  archive: (id) => api.put(`/notifications/${id}/archive`),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export default notificationsApi;