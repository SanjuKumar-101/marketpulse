import { Router } from 'express';
import {
  getCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  launchCampaign,
  pauseCampaign,
  completeCampaign,
  updateCampaignMetrics,
  getCampaignStats,
  cloneCampaign,
} from '../controllers/campaignController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.use(authorize('admin', 'sales_manager', 'marketing_manager', 'marketing_analyst'));

router.get('/', getCampaigns);
router.get('/:id', validateObjectId(), getCampaign);
router.get('/:id/stats', validateObjectId(), getCampaignStats);

router.post('/', authorize('admin', 'marketing_manager', 'marketing_analyst'), [
  body('name').trim().notEmpty().withMessage('Campaign name is required'),
  body('type').isIn([
    'email', 'linkedin', 'google_ads', 'facebook_ads', 'content_marketing',
    'webinar', 'event', 'direct_mail', 'sms', 'push_notification',
    'retargeting', 'account_based', 'other',
  ]).withMessage('Valid campaign type required'),
  body('targetCompanies').optional().isArray(),
  body('targetContacts').optional().isArray(),
], validate, createCampaign);

router.put('/:id', validateObjectId(), authorize('admin', 'marketing_manager', 'marketing_analyst'), updateCampaign);
router.delete('/:id', validateObjectId(), authorize('admin', 'marketing_manager'), deleteCampaign);

router.post('/:id/launch', validateObjectId(), authorize('admin', 'marketing_manager'), launchCampaign);
router.post('/:id/pause', validateObjectId(), authorize('admin', 'marketing_manager'), pauseCampaign);
router.post('/:id/complete', validateObjectId(), authorize('admin', 'marketing_manager'), completeCampaign);
router.post('/:id/clone', validateObjectId(), authorize('admin', 'marketing_manager', 'marketing_analyst'), cloneCampaign);

router.put('/:id/metrics', validateObjectId(), authorize('admin', 'marketing_manager', 'marketing_analyst'), [
  body('sent').optional().isInt({ min: 0 }),
  body('delivered').optional().isInt({ min: 0 }),
  body('opened').optional().isInt({ min: 0 }),
  body('clicked').optional().isInt({ min: 0 }),
  body('bounced').optional().isInt({ min: 0 }),
  body('unsubscribed').optional().isInt({ min: 0 }),
  body('conversions').optional().isInt({ min: 0 }),
  body('revenue').optional().isNumeric(),
], validate, updateCampaignMetrics);

export default router;