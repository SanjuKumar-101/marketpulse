import { Router } from 'express';
import {
  getCompanies,
  getCompany,
  createCompany,
  updateCompany,
  deleteCompany,
  recalculateIntentScore,
  getCompanyStats,
  bulkUpdateCompanies,
} from '../controllers/companyController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getCompanies);
router.get('/stats', getCompanyStats);
router.get('/:id', validateObjectId(), getCompany);
router.get('/:id/stats', validateObjectId(), getCompanyStats);

router.post('/', authorize('admin', 'sales_manager', 'marketing_manager', 'sales_rep'), [
  body('name').trim().notEmpty().withMessage('Company name is required'),
  body('domain').optional().matches(/^[a-zA-Z0-9][a-zA-Z0-9-]{1,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/).withMessage('Valid domain required'),
  body('industry').optional().isIn([
    'jewellery_manufacturing',
    'jewellery_wholesale',
    'jewellery_retail',
    'gemstone_trading',
    'precious_metals',
    'jewellery_software',
    'other',
  ]),
  body('companySize').optional().isIn(['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']),
  body('annualRevenue').optional().isIn(['<$1M', '$1M-$10M', '$10M-$50M', '$50M-$100M', '$100M-$500M', '$500M+']),
], validate, createCompany);

router.put('/:id', validateObjectId(), authorize('admin', 'sales_manager', 'marketing_manager', 'sales_rep'), updateCompany);
router.delete('/:id', validateObjectId(), authorize('admin', 'sales_manager'), deleteCompany);

router.post('/:id/recalculate-score', validateObjectId(), authorize('admin', 'sales_manager', 'marketing_manager'), recalculateIntentScore);

router.post('/bulk-update', authorize('admin', 'sales_manager'), [
  body('ids').isArray({ min: 1 }).withMessage('At least one company ID required'),
  body('updates').isObject().withMessage('Updates object required'),
], validate, bulkUpdateCompanies);

export default router;