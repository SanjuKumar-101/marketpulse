import mongoose from 'mongoose';

const integrationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Integration name is required'],
    trim: true,
  },
  type: {
    type: String,
    required: true,
    enum: [
      'crm',
      'marketing_automation',
      'email',
      'calendar',
      'video_conferencing',
      'chat',
      'analytics',
      'erp',
      'ecommerce',
      'accounting',
      'customer_support',
      'social_media',
      'advertising',
      'webhook',
      'custom',
    ],
  },
  provider: {
    type: String,
    required: true,
    enum: [
      'salesforce',
      'hubspot',
      'pipedrive',
      'zoho',
      'marketo',
      'pardot',
      'activecampaign',
      'klaviyo',
      'mailchimp',
      'sendgrid',
      'google_calendar',
      'outlook_calendar',
      'calendly',
      'zoom',
      'teams',
      'google_meet',
      'slack',
      'teams_chat',
      'intercom',
      'drift',
      'google_analytics',
      'mixpanel',
      'amplitude',
      'sap',
      'oracle_netsuite',
      'microsoft_dynamics',
      'shopify',
      'woocommerce',
      'magento',
      'quickbooks',
      'xero',
      'zendesk',
      'freshdesk',
      'linkedin_ads',
      'google_ads',
      'facebook_ads',
      'webhook',
      'custom',
    ],
  },
  status: {
    type: String,
    enum: ['disconnected', 'connecting', 'connected', 'error', 'expired', 'revoked'],
    default: 'disconnected',
  },
  config: {
    apiKey: String,
    apiSecret: String,
    accessToken: String,
    refreshToken: String,
    tokenExpiresAt: Date,
    domain: String,
    accountId: String,
    webhookUrl: String,
    webhookSecret: String,
    customFields: mongoose.Schema.Types.Mixed,
  },
  syncSettings: {
    autoSync: { type: Boolean, default: false },
    syncFrequency: { type: String, enum: ['realtime', 'hourly', 'daily', 'weekly', 'manual'], default: 'daily' },
    syncDirection: { type: String, enum: ['one_way', 'two_way'], default: 'one_way' },
    fieldMappings: mongoose.Schema.Types.Mixed,
    filters: mongoose.Schema.Types.Mixed,
    lastSyncAt: Date,
    nextSyncAt: Date,
    lastSyncStatus: { type: String, enum: ['success', 'partial', 'failed', 'never'], default: 'never' },
    lastSyncError: String,
    recordsSynced: { type: Number, default: 0 },
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  team: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  isActive: {
    type: Boolean,
    default: true,
  },
  healthCheck: {
    lastCheck: Date,
    status: { type: String, enum: ['healthy', 'degraded', 'down', 'unknown'], default: 'unknown' },
    latency: Number,
    errorRate: Number,
  },
  rateLimits: {
    requestsPerMinute: Number,
    requestsPerHour: Number,
    requestsPerDay: Number,
    currentUsage: {
      minute: { type: Number, default: 0 },
      hour: { type: Number, default: 0 },
      day: { type: Number, default: 0 },
      resetAt: Date,
    },
  },
  errorLog: [{
    timestamp: { type: Date, default: Date.now },
    error: String,
    endpoint: String,
    requestId: String,
  }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

integrationSchema.index({ owner: 1 });
integrationSchema.index({ type: 1, provider: 1 });
integrationSchema.index({ status: 1 });
integrationSchema.index({ isActive: 1 });
integrationSchema.index({ 'syncSettings.nextSyncAt': 1 });

integrationSchema.virtual('isConnected').get(function() {
  return this.status === 'connected';
});

integrationSchema.virtual('isTokenExpired').get(function() {
  if (!this.config.tokenExpiresAt) return false;
  return new Date() >= this.config.tokenExpiresAt;
});

export default mongoose.model('Integration', integrationSchema);