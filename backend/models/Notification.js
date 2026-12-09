import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required'],
    index: true,
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  type: {
    type: String,
    required: [true, 'Notification type is required'],
    enum: [
      'intent_score_change',
      'new_activity',
      'deal_stage_change',
      'deal_created',
      'deal_won',
      'deal_lost',
      'new_lead',
      'lead_assigned',
      'task_assigned',
      'task_due',
      'task_overdue',
      'meeting_scheduled',
      'meeting_reminder',
      'email_opened',
      'email_clicked',
      'form_submission',
      'demo_requested',
      'pricing_viewed',
      'competitor_mentioned',
      'mention',
      'comment',
      'system_alert',
      'campaign_launch',
      'campaign_complete',
      'report_ready',
      'custom',
    ],
  },
  category: {
    type: String,
    enum: ['info', 'success', 'warning', 'error', 'urgent'],
    default: 'info',
  },
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    maxlength: [1000, 'Message cannot exceed 1000 characters'],
  },
  actionUrl: String,
  actionText: String,
  relatedEntity: {
    type: {
      type: String,
      enum: ['company', 'contact', 'deal', 'campaign', 'activity', 'intent_score', 'task', 'meeting', 'user'],
    },
    id: {
      type: mongoose.Schema.Types.ObjectId,
    },
  },
  metadata: mongoose.Schema.Types.Mixed,
  isRead: {
    type: Boolean,
    default: false,
  },
  readAt: Date,
  isArchived: {
    type: Boolean,
    default: false,
  },
  archivedAt: Date,
  deliveryChannels: {
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: false },
    push: { type: Boolean, default: false },
    sms: { type: Boolean, default: false },
  },
  emailSent: {
    type: Boolean,
    default: false,
  },
  emailSentAt: Date,
  pushSent: {
    type: Boolean,
    default: false,
  },
  pushSentAt: Date,
  priority: {
    type: Number,
    default: 0,
  },
  expiresAt: Date,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isArchived: 1, createdAt: -1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ category: 1 });
notificationSchema.index({ 'relatedEntity.type': 1, 'relatedEntity.id': 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

notificationSchema.virtual('timeAgo').get(function() {
  const seconds = Math.floor((Date.now() - this.createdAt.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return this.createdAt.toLocaleDateString();
});

export default mongoose.model('Notification', notificationSchema);