import api from './axios';

export const intentScoresApi = {
  getAll: (params) => api.get('/intent-scores', { params }),
  getByCompany: (companyId) => api.get(`/intent-scores/company/${companyId}`),
  getHistory: (companyId, params) => api.get(`/intent-scores/company/${companyId}/history`, { params }),
  recalculate: (companyId) => api.post(`/intent-scores/company/${companyId}/recalculate`),
  recalculateAll: () => api.post('/intent-scores/recalculate-all'),
  getDistribution: () => api.get('/intent-scores/distribution'),
  getHighIntent: (params) => api.get('/intent-scores/high-intent', { params }),
  getTrending: (params) => api.get('/intent-scores/trending', { params }),
};

export default intentScoresApi;