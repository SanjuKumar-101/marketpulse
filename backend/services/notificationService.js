import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { getIO } from '../app.js';

class NotificationService {
  async create(data) {
    const notification = await Notification.create(data);

    await this.deliverRealTime(notification);

    if (data.deliveryChannels?.email) {
      await this.queueEmail(notification);
    }

    if (data.deliveryChannels?.push) {
      await this.queuePush(notification);
    }

    return notification;
  }

  async createBulk(notifications) {
    const created = await Notification.insertMany(notifications);

    for (const notification of created) {
      await this.deliverRealTime(notification);
    }

    return created;
  }

  async deliverRealTime(notification) {
    try {
      const io = getIO();
      if (io) {
        io.to(`user:${notification.recipient}`).emit('notification', {
          id: notification._id,
          type: notification.type,
          category: notification.category,
          title: notification.title,
          message: notification.message,
          actionUrl: notification.actionUrl,
          actionText: notification.actionText,
          relatedEntity: notification.relatedEntity,
          createdAt: notification.createdAt,
          timeAgo: notification.timeAgo,
        });
      }
    } catch (error) {
      console.error('Real-time notification delivery failed:', error);
    }
  }

  async queueEmail(notification) {
    console.log(`[Email Queue] Notification ${notification._id} queued for email delivery`);
    notification.emailSent = true;
    notification.emailSentAt = new Date();
    await notification.save();
  }

  async queuePush(notification) {
    console.log(`[Push Queue] Notification ${notification._id} queued for push delivery`);
    notification.pushSent = true;
    notification.pushSentAt = new Date();
    await notification.save();
  }

  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    if (notification) {
      const io = getIO();
      if (io) {
        io.to(`user:${userId}`).emit('notification:read', { notificationId });
      }
    }

    return notification;
  }

  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    const io = getIO();
    if (io) {
      io.to(`user:${userId}`).emit('notifications:all_read');
    }

    return result;
  }

  async archive(notificationId, userId) {
    return Notification.findOneAndUpdate(
      { _id: notificationId, recipient: userId },
      { isArchived: true, archivedAt: new Date() },
      { new: true }
    );
  }

  async getUnreadCount(userId) {
    return Notification.countDocuments({ recipient: userId, isRead: false, isArchived: false });
  }

  async getNotifications(userId, options = {}) {
    const {
      page = 1,
      limit = 20,
      unreadOnly = false,
      archived = false,
      type,
      category,
    } = options;

    const query = { recipient: userId, isArchived: archived };

    if (unreadOnly) query.isRead = false;
    if (type) query.type = type;
    if (category) query.category = category;

    const [notifications, total] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('actor', 'firstName lastName avatar')
        .lean(),
      Notification.countDocuments(query),
    ]);

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async deleteNotification(notificationId, userId) {
    return Notification.findOneAndDelete({ _id: notificationId, recipient: userId });
  }

  async createIntentScoreChangeNotification(companyId, companyName, oldScore, newScore, recipientId) {
    const diff = newScore - oldScore;
    const isIncrease = diff > 0;

    return this.create({
      recipient: recipientId,
      type: 'intent_score_change',
      category: isIncrease ? 'success' : 'warning',
      title: `Intent Score ${isIncrease ? 'Increased' : 'Decreased'} for ${companyName}`,
      message: `${companyName}'s buying intent score changed from ${oldScore} to ${newScore} (${isIncrease ? '+' : ''}${diff}).`,
      actionUrl: `/companies/${companyId}`,
      actionText: 'View Company',
      relatedEntity: { type: 'company', id: companyId },
      deliveryChannels: { inApp: true, email: Math.abs(diff) >= 20 },
      metadata: { oldScore, newScore, change: diff },
      priority: Math.abs(diff) >= 20 ? 1 : 0,
    });
  }

  async createDealStageChangeNotification(dealId, dealName, oldStage, newStage, recipientId) {
    const stageLabels = {
      prospecting: 'Prospecting',
      qualification: 'Qualification',
      needs_analysis: 'Needs Analysis',
      proposal: 'Proposal',
      negotiation: 'Negotiation',
      closed_won: 'Closed Won',
      closed_lost: 'Closed Lost',
      on_hold: 'On Hold',
    };

    const isPositive = ['proposal', 'negotiation', 'closed_won'].includes(newStage);

    return this.create({
      recipient: recipientId,
      type: 'deal_stage_change',
      category: isPositive ? 'success' : newStage === 'closed_lost' ? 'error' : 'info',
      title: `Deal Stage Updated: ${dealName}`,
      message: `Deal "${dealName}" moved from ${stageLabels[oldStage]} to ${stageLabels[newStage]}.`,
      actionUrl: `/deals/${dealId}`,
      actionText: 'View Deal',
      relatedEntity: { type: 'deal', id: dealId },
      deliveryChannels: { inApp: true, email: isPositive || newStage === 'closed_lost' },
      metadata: { oldStage, newStage },
      priority: isPositive || newStage === 'closed_lost' ? 1 : 0,
    });
  }

  async createNewActivityNotification(companyId, companyName, activityType, recipientId, contactName = null) {
    const typeLabels = {
      page_view: 'Page View',
      download: 'Download',
      form_submit: 'Form Submission',
      pricing_view: 'Pricing Page View',
      demo_request: 'Demo Request',
      contact_request: 'Contact Request',
    };

    return this.create({
      recipient: recipientId,
      type: 'new_activity',
      category: ['demo_request', 'pricing_view', 'form_submit'].includes(activityType) ? 'success' : 'info',
      title: `New ${typeLabels[activityType] || 'Activity'} from ${companyName}`,
      message: `${contactName ? `${contactName} from ` : ''}${companyName} performed a ${typeLabels[activityType].toLowerCase()}.`,
      actionUrl: `/companies/${companyId}`,
      actionText: 'View Activity',
      relatedEntity: { type: 'company', id: companyId },
      deliveryChannels: { inApp: true, email: ['demo_request', 'pricing_view', 'form_submit'].includes(activityType) },
      metadata: { activityType },
      priority: ['demo_request', 'pricing_view', 'form_submit'].includes(activityType) ? 1 : 0,
    });
  }

  async createTaskAssignedNotification(taskId, taskTitle, recipientId, assignerName) {
    return this.create({
      recipient: recipientId,
      type: 'task_assigned',
      category: 'info',
      title: `New Task Assigned: ${taskTitle}`,
      message: `${assignerName} assigned you a new task.`,
      actionUrl: `/tasks/${taskId}`,
      actionText: 'View Task',
      relatedEntity: { type: 'task', id: taskId },
      deliveryChannels: { inApp: true, email: true },
      priority: 1,
    });
  }

  async createTaskDueNotification(taskId, taskTitle, recipientId, dueDate) {
    return this.create({
      recipient: recipientId,
      type: 'task_due',
      category: 'warning',
      title: `Task Due Soon: ${taskTitle}`,
      message: `Task "${taskTitle}" is due on ${new Date(dueDate).toLocaleDateString()}.`,
      actionUrl: `/tasks/${taskId}`,
      actionText: 'View Task',
      relatedEntity: { type: 'task', id: taskId },
      deliveryChannels: { inApp: true, email: true },
      priority: 1,
    });
  }

  async createSystemAlertNotification(title, message, recipientIds, category = 'info', actionUrl = null) {
    const notifications = recipientIds.map(userId => ({
      recipient: userId,
      type: 'system_alert',
      category,
      title,
      message,
      actionUrl,
      actionText: actionUrl ? 'View Details' : undefined,
      deliveryChannels: { inApp: true, email: category === 'error' || category === 'urgent' },
      priority: category === 'urgent' ? 2 : category === 'error' ? 1 : 0,
    }));

    return this.createBulk(notifications);
  }

  async cleanupExpired() {
    const result = await Notification.deleteMany({
      $or: [
        { expiresAt: { $lt: new Date() } },
        { isArchived: true, archivedAt: { $lt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } },
      ],
    });
    return result.deletedCount;
  }
}

export default new NotificationService();