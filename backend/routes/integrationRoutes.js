import { Router } from 'express';
import {
  getIntegrations,
  getIntegration,
  createIntegration,
  updateIntegration,
  deleteIntegration,
  testIntegration,
  syncIntegration,
  getIntegrationTypes,
} from '../controllers/integrationController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.use(authorize('admin', 'sales_manager', 'marketing_manager'));

router.get('/types', getIntegrationTypes);
router.get('/', getIntegrations);
router.get('/:id', validateObjectId(), getIntegration);

router.post('/', authorize('admin'), [
  body('name').trim().notEmpty().withMessage('Integration name is required'),
  body('type').isIn([
    'crm', 'marketing_automation', 'email', 'calendar', 'video_conferencing',
    'chat', 'analytics', 'erp', 'ecommerce', 'accounting', 'customer_support',
    'social_media', 'advertising', 'webhook', 'custom',
  ]).withMessage('Valid integration type required'),
  body('provider').isIn([
    'salesforce', 'hubspot', 'pipedrive', 'zoho', 'marketo', 'pardot',
    'activecampaign', 'klaviyo', 'mailchimp', 'sendgrid', 'google_calendar',
    'outlook_calendar', 'calendly', 'zoom', 'teams', 'google_meet', 'slack',
    'teams_chat', 'intercom', 'drift', 'google_analytics', 'mixpanel', 'amplitude',
    'sap', 'oracle_netsuite', 'microsoft_dynamics', 'shopify', 'woocommerce',
    'magento', 'quickbooks', 'xero', 'zendesk', 'freshdesk', 'linkedin_ads',
    'google_ads', 'facebook_ads', 'webhook', 'custom',
  ]).withMessage('Valid provider required'),
], validate, createIntegration);

router.put('/:id', validateObjectId(), authorize('admin'), updateIntegration);
router.delete('/:id', validateObjectId(), authorize('admin'), deleteIntegration);

router.post('/:id/test', validateObjectId(), authorize('admin'), testIntegration);
router.post('/:id/sync', validateObjectId(), authorize('admin'), syncIntegration);

export default router;