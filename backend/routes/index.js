import authRoutes from './authRoutes.js';
import companyRoutes from './companyRoutes.js';
import contactRoutes from './contactRoutes.js';
import activityRoutes from './activityRoutes.js';
import intentScoreRoutes from './intentScoreRoutes.js';
import dealRoutes from './dealRoutes.js';
import campaignRoutes from './campaignRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import userRoutes from './userRoutes.js';
import taskRoutes from './taskRoutes.js';
import integrationRoutes from './integrationRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';

export const routes = {
  auth: authRoutes,
  companies: companyRoutes,
  contacts: contactRoutes,
  activities: activityRoutes,
  intentScores: intentScoreRoutes,
  deals: dealRoutes,
  campaigns: campaignRoutes,
  notifications: notificationRoutes,
  users: userRoutes,
  tasks: taskRoutes,
  integrations: integrationRoutes,
  dashboard: dashboardRoutes,
};

export default routes;