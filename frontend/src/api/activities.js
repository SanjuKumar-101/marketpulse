import api from './axios';

export const activitiesApi = {
  track: (data) => api.post('/activities/track', data),
  getAll: (params) => api.get('/activities', { params }),
  getById: (id) => api.get(`/activities/${id}`),
  getStats: (params) => api.get('/activities/stats', { params }),
  getSession: (sessionId) => api.get(`/activities/session/${sessionId}`),
};

export default activitiesApi;