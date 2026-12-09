import { Router } from 'express';
import {
  getDashboardOverview,
  getSalesDashboard,
  getMarketingDashboard,
  getIntentDashboard,
} from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/overview', getDashboardOverview);
router.get('/sales', authorize('admin', 'sales_manager', 'sales_rep'), getSalesDashboard);
router.get('/marketing', authorize('admin', 'marketing_manager', 'marketing_analyst'), getMarketingDashboard);
router.get('/intent', authorize('admin', 'sales_manager', 'marketing_manager', 'marketing_analyst'), getIntentDashboard);

export default router;