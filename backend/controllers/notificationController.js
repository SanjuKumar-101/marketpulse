import Notification from '../models/Notification.js';
import { notificationService } from '../services/index.js';
import { asyncHandler, NotFoundError } from '../middleware/errorHandler.js';

const getNotifications = asyncHandler(async (req, res) => {
  const options = {
    page: parseInt(req.query.page) || 1,
    limit: Math.min(parseInt(req.query.limit) || 20, 100),
    unreadOnly: req.query.unreadOnly === 'true',
    archived: req.query.archived === 'true',
    type: req.query.type,
    category: req.query.category,
  };

  const result = await notificationService.getNotifications(req.user._id, options);

  res.json({
    success: true,
    data: result,
  });
});

const getNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  }).populate('actor', 'firstName lastName avatar').lean();

  if (!notification) {
    throw new NotFoundError('Notification');
  }

  res.json({
    success: true,
    data: { notification },
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user._id);

  if (!notification) {
    throw new NotFoundError('Notification');
  }

  res.json({
    success: true,
    message: 'Notification marked as read',
    data: { notification },
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);

  res.json({
    success: true,
    message: 'All notifications marked as read',
    data: { modifiedCount: result.modifiedCount },
  });
});

const archiveNotification = asyncHandler(async (req, res) => {
  const notification = await notificationService.archive(req.params.id, req.user._id);

  if (!notification) {
    throw new NotFoundError('Notification');
  }

  res.json({
    success: true,
    message: 'Notification archived',
    data: { notification },
  });
});

const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await notificationService.deleteNotification(req.params.id, req.user._id);

  if (!notification) {
    throw new NotFoundError('Notification');
  }

  res.json({
    success: true,
    message: 'Notification deleted',
  });
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await notificationService.getUnreadCount(req.user._id);

  res.json({
    success: true,
    data: { count },
  });
});

export {
  getNotifications,
  getNotification,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  deleteNotification,
  getUnreadCount,
};