import { Router } from 'express';
import {
  getNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  deleteNotification,
  getUnreadCount,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = Router();

router.use(protect);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.get('/:id', validateObjectId(), getNotification);

router.put('/:id/read', validateObjectId(), markAsRead);
router.put('/read-all', markAllAsRead);
router.put('/:id/archive', validateObjectId(), archiveNotification);
router.delete('/:id', validateObjectId(), deleteNotification);

export default router;