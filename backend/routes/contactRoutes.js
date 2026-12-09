import { Router } from 'express';
import {
  getContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
  bulkUpdateContacts,
  getContactStats,
} from '../controllers/contactController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getContacts);
router.get('/stats', getContactStats);
router.get('/:id', validateObjectId(), getContact);
router.get('/:id/stats', validateObjectId(), getContactStats);

router.post('/', authorize('admin', 'sales_manager', 'marketing_manager', 'sales_rep'), [
  body('company').isMongoId().withMessage('Valid company ID required'),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('phone').optional().trim(),
  body('title').optional().trim(),
  body('department').optional().isIn(['executive', 'sales', 'marketing', 'operations', 'finance', 'it', 'procurement', 'other']),
  body('seniority').optional().isIn(['c_level', 'vp', 'director', 'manager', 'individual_contributor', 'unknown']),
  body('leadSource').optional().isIn(['website', 'linkedin', 'referral', 'event', 'cold_outreach', 'inbound', 'demo_erp_site', 'other']),
], validate, createContact);

router.put('/:id', validateObjectId(), authorize('admin', 'sales_manager', 'marketing_manager', 'sales_rep'), updateContact);
router.delete('/:id', validateObjectId(), authorize('admin', 'sales_manager'), deleteContact);

router.post('/bulk-update', authorize('admin', 'sales_manager'), [
  body('ids').isArray({ min: 1 }).withMessage('At least one contact ID required'),
  body('updates').isObject().withMessage('Updates object required'),
], validate, bulkUpdateContacts);

export default router;