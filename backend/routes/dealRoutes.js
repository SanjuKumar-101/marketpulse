import { Router } from 'express';
import {
  getDeals,
  getDeal,
  createDeal,
  updateDeal,
  deleteDeal,
  addDealActivity,
  getDealPipeline,
  getDealStats,
  bulkUpdateDeals,
} from '../controllers/dealController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.use(authorize('admin', 'sales_manager', 'sales_rep', 'marketing_manager'));

router.get('/', getDeals);
router.get('/pipeline', getDealPipeline);
router.get('/stats', getDealStats);
router.get('/:id', validateObjectId(), getDeal);

router.post('/', authorize('admin', 'sales_manager', 'sales_rep'), [
  body('name').trim().notEmpty().withMessage('Deal name is required'),
  body('company').isMongoId().withMessage('Valid company ID required'),
  body('value.amount').isNumeric().withMessage('Deal value is required'),
  body('value.currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']),
  body('stage').optional().isIn(['prospecting', 'qualification', 'needs_analysis', 'proposal', 'negotiation', 'closed_won', 'closed_lost', 'on_hold']),
  body('probability').optional().isInt({ min: 0, max: 100 }),
  body('expectedCloseDate').optional().isISO8601(),
  body('source').optional().isIn(['inbound', 'outbound', 'referral', 'partner', 'demo_erp_site', 'event', 'marketing_campaign', 'other']),
], validate, createDeal);

router.put('/:id', validateObjectId(), authorize('admin', 'sales_manager', 'sales_rep'), updateDeal);
router.delete('/:id', validateObjectId(), authorize('admin', 'sales_manager'), deleteDeal);

router.post('/:id/activities', validateObjectId(), authorize('admin', 'sales_manager', 'sales_rep'), [
  body('type').isIn(['call', 'email', 'meeting', 'demo', 'proposal_sent', 'proposal_viewed', 'contract_sent', 'contract_signed', 'note', 'task']).withMessage('Valid activity type required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
], validate, addDealActivity);

router.post('/bulk-update', authorize('admin', 'sales_manager'), [
  body('ids').isArray({ min: 1 }).withMessage('At least one deal ID required'),
  body('updates').isObject().withMessage('Updates object required'),
], validate, bulkUpdateDeals);

export default router;