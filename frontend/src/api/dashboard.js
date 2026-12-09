import api from './axios';

export const dashboardApi = {
  getOverview: () => api.get('/dashboard/overview'),
  getSales: () => api.get('/dashboard/sales'),
  getMarketing: () => api.get('/dashboard/marketing'),
  getIntent: () => api.get('/dashboard/intent'),
};

export default dashboardApi;