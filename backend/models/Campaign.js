import mongoose from 'mongoose';

const campaignSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Campaign name is required'],
    trim: true,
    maxlength: [200, 'Campaign name cannot exceed 200 characters'],
  },
  description: String,
  type: {
    type: String,
    required: true,
    enum: [
      'email',
      'linkedin',
      'google_ads',
      'facebook_ads',
      'content_marketing',
      'webinar',
      'event',
      'direct_mail',
      'sms',
      'push_notification',
      'retargeting',
      'account_based',
      'other',
    ],
  },
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'active', 'paused', 'completed', 'archived'],
    default: 'draft',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Campaign owner is required'],
  },
  team: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  startDate: Date,
  endDate: Date,
  budget: {
    planned: { type: Number, default: 0 },
    spent: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
  },
  targetAudience: {
    industries: [String],
    companySizes: [String],
    accountTiers: [String],
    geographies: [String],
    jobTitles: [String],
    seniorities: [String],
    technologies: [String],
    customFilters: mongoose.Schema.Types.Mixed,
  },
  targetCompanies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
  }],
  targetContacts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contact',
  }],
  content: {
    subject: String,
    preheader: String,
    body: String,
    htmlBody: String,
    ctaText: String,
    ctaUrl: String,
    attachments: [{
      name: String,
      url: String,
      type: String,
    }],
    templateId: String,
  },
  settings: {
    sendTimeOptimization: { type: Boolean, default: false },
    timezone: { type: String, default: 'UTC' },
    frequencyCap: Number,
    abTestEnabled: { type: Boolean, default: false },
    abTestVariant: String,
    trackingEnabled: { type: Boolean, default: true },
    utmSource: String,
    utmMedium: String,
    utmCampaign: String,
  },
  metrics: {
    sent: { type: Number, default: 0 },
    delivered: { type: Number, default: 0 },
    opened: { type: Number, default: 0 },
    clicked: { type: Number, default: 0 },
    bounced: { type: Number, default: 0 },
    unsubscribed: { type: Number, default: 0 },
    spamComplaints: { type: Number, default: 0 },
    conversions: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
    roi: { type: Number, default: 0 },
  },
  engagement: {
    openRate: { type: Number, default: 0 },
    clickRate: { type: Number, default: 0 },
    clickToOpenRate: { type: Number, default: 0 },
    bounceRate: { type: Number, default: 0 },
    unsubscribeRate: { type: Number, default: 0 },
  },
  schedule: {
    timezone: String,
    sendAt: Date,
    recurrence: {
      enabled: { type: Boolean, default: false },
      frequency: { type: String, enum: ['daily', 'weekly', 'monthly'] },
      interval: { type: Number, default: 1 },
      daysOfWeek: [Number],
      dayOfMonth: Number,
      endAfter: Number,
      endDate: Date,
    },
  },
  tags: [String],
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

campaignSchema.virtual('deals', {
  ref: 'Deal',
  localField: '_id',
  foreignField: 'campaign',
});

campaignSchema.virtual('activities', {
  ref: 'Activity',
  localField: '_id',
  foreignField: 'metadata.campaignId',
});

campaignSchema.index({ owner: 1 });
campaignSchema.index({ status: 1 });
campaignSchema.index({ type: 1 });
campaignSchema.index({ startDate: 1, endDate: 1 });
campaignSchema.index({ isActive: 1 });
campaignSchema.index({ createdAt: -1 });
campaignSchema.index({ name: 'text', description: 'text' });

campaignSchema.pre('save', function(next) {
  if (this.metrics.delivered > 0) {
    this.engagement.openRate = (this.metrics.opened / this.metrics.delivered) * 100;
    this.engagement.clickRate = (this.metrics.clicked / this.metrics.delivered) * 100;
    this.engagement.bounceRate = (this.metrics.bounced / this.metrics.delivered) * 100;
    this.engagement.unsubscribeRate = (this.metrics.unsubscribed / this.metrics.delivered) * 100;
  }
  if (this.metrics.opened > 0) {
    this.engagement.clickToOpenRate = (this.metrics.clicked / this.metrics.opened) * 100;
  }
  if (this.budget.spent > 0) {
    this.metrics.roi = ((this.metrics.revenue - this.budget.spent) / this.budget.spent) * 100;
  }
  next();
});

export default mongoose.model('Campaign', campaignSchema);