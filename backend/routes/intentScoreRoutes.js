import { Router } from 'express';
import {
  getIntentScores,
  getIntentScore,
  recalculateScore,
  recalculateAllScores,
  getScoreDistribution,
  getHighIntentCompanies,
  getTrendingCompanies,
  getCompanyIntentHistory,
} from '../controllers/intentScoreController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect);
router.use(authorize('admin', 'sales_manager', 'marketing_manager', 'marketing_analyst', 'sales_rep'));

router.get('/', getIntentScores);
router.get('/distribution', getScoreDistribution);
router.get('/high-intent', getHighIntentCompanies);
router.get('/trending', getTrendingCompanies);
router.get('/company/:id', validateObjectId(), getIntentScore);
router.get('/company/:id/history', validateObjectId(), getCompanyIntentHistory);
router.post('/company/:id/recalculate', validateObjectId(), authorize('admin', 'sales_manager', 'marketing_manager'), recalculateScore);
router.post('/recalculate-all', authorize('admin'), recalculateAllScores);

export default router;