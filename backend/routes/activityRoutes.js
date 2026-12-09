import { Router } from 'express';
import {
  trackActivity,
  getActivities,
  getActivity,
  getActivityStats,
  getSessionActivities,
} from '../controllers/activityController.js';
import { protect, authorize, optionalAuth } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/track', optionalAuth, [
  body('sessionId').notEmpty().withMessage('Session ID is required'),
  body('type').isIn([
    'page_view', 'scroll', 'click', 'download', 'form_submit', 'form_start', 'form_abandon',
    'video_play', 'video_complete', 'chat_start', 'chat_message', 'search', 'filter',
    'pricing_view', 'demo_request', 'contact_request', 'newsletter_signup',
    'webinar_register', 'webinar_attend', 'logout', 'login', 'signup',
  ]).withMessage('Valid activity type required'),
], validate, trackActivity);

router.use(protect);
router.use(authorize('admin', 'sales_manager', 'marketing_manager', 'marketing_analyst'));

router.get('/', getActivities);
router.get('/stats', getActivityStats);
router.get('/session/:sessionId', getSessionActivities);
router.get('/:id', validateObjectId(), getActivity);

export default router;