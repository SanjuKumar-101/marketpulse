import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  sessionId: {
    type: String,
    index: true,
  },
  action: {
    type: String,
    required: [true, 'Action is required'],
    enum: [
      'create',
      'read',
      'update',
      'delete',
      'login',
      'logout',
      'login_failed',
      'password_change',
      'password_reset_request',
      'password_reset',
      'email_verify',
      'role_change',
      'permission_change',
      'data_export',
      'data_import',
      'bulk_update',
      'bulk_delete',
      'settings_change',
      'integration_connect',
      'integration_disconnect',
      'api_key_create',
      'api_key_revoke',
      'custom',
    ],
  },
  resource: {
    type: String,
    required: [true, 'Resource type is required'],
    enum: [
      'user',
      'company',
      'contact',
      'activity',
      'intent_score',
      'deal',
      'campaign',
      'notification',
      'audit_log',
      'settings',
      'integration',
      'api_key',
      'report',
      'custom',
    ],
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true,
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot exceed 500 characters'],
  },
  changes: {
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    fields: [String],
  },
  metadata: {
    ipAddress: String,
    userAgent: String,
    deviceType: String,
    browser: String,
    os: String,
    country: String,
    region: String,
    city: String,
    requestId: String,
    endpoint: String,
    method: String,
    statusCode: Number,
    responseTime: Number,
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'low',
  },
  tags: [String],
  isSystem: {
    type: Boolean,
    default: false,
  },
  correlationId: String,
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ resource: 1, resourceId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ severity: 1 });
auditLogSchema.index({ correlationId: 1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ 'metadata.ipAddress': 1 });

auditLogSchema.statics.log = async function(data) {
  return this.create({
    ...data,
    metadata: {
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      deviceType: data.deviceType,
      browser: data.browser,
      os: data.os,
      country: data.country,
      region: data.region,
      city: data.city,
      requestId: data.requestId,
      endpoint: data.endpoint,
      method: data.method,
      statusCode: data.statusCode,
      responseTime: data.responseTime,
    },
  });
};

export default mongoose.model('AuditLog', auditLogSchema);