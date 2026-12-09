import Integration from '../models/Integration.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const getIntegrations = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = { isActive: true };

  if (req.query.type) {
    filter.type = req.query.type;
  }

  if (req.query.provider) {
    filter.provider = req.query.provider;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  const [integrations, total] = await Promise.all([
    Integration.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'firstName lastName email')
      .populate('team', 'firstName lastName email')
      .lean(),
    Integration.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { integrations },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getIntegration = asyncHandler(async (req, res) => {
  const integration = await Integration.findById(req.params.id)
    .populate('owner', 'firstName lastName email')
    .populate('team', 'firstName lastName email')
    .lean();

  if (!integration) {
    throw new NotFoundError('Integration');
  }

  const sanitized = { ...integration };
  if (sanitized.config) {
    delete sanitized.config.apiKey;
    delete sanitized.config.apiSecret;
    delete sanitized.config.accessToken;
    delete sanitized.config.refreshToken;
    delete sanitized.config.webhookSecret;
  }

  res.json({
    success: true,
    data: { integration: sanitized },
  });
});

const createIntegration = asyncHandler(async (req, res) => {
  const integrationData = {
    ...req.body,
    owner: req.user._id,
    team: req.body.team || [req.user._id],
  };

  const integration = await Integration.create(integrationData);

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'integration',
    resourceId: integration._id,
    description: `Created integration: ${integration.name} (${integration.provider})`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.status(201).json({
    success: true,
    message: 'Integration created successfully',
    data: { integration },
  });
});

const updateIntegration = asyncHandler(async (req, res) => {
  const integration = await Integration.findById(req.params.id);

  if (!integration) {
    throw new NotFoundError('Integration');
  }

  const updates = { ...req.body };
  delete updates.owner;
  delete updates.createdAt;
  delete updates.updatedAt;
  delete updates.syncSettings;

  Object.assign(integration, updates);
  await integration.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'integration',
    resourceId: integration._id,
    description: `Updated integration: ${integration.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Integration updated successfully',
    data: { integration },
  });
});

const deleteIntegration = asyncHandler(async (req, res) => {
  const integration = await Integration.findById(req.params.id);

  if (!integration) {
    throw new NotFoundError('Integration');
  }

  integration.isActive = false;
  integration.status = 'revoked';
  await integration.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'integration',
    resourceId: integration._id,
    description: `Revoked integration: ${integration.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'high',
  });

  res.json({
    success: true,
    message: 'Integration revoked successfully',
  });
});

const testIntegration = asyncHandler(async (req, res) => {
  const integration = await Integration.findById(req.params.id);

  if (!integration) {
    throw new NotFoundError('Integration');
  }

  const startTime = Date.now();
  let success = false;
  let error = null;

  try {
    // Mock test - in production, this would make actual API calls
    await new Promise(resolve => setTimeout(resolve, 100));
    success = true;
  } catch (err) {
    error = err.message;
  }

  const latency = Date.now() - startTime;

  integration.healthCheck = {
    lastCheck: new Date(),
    status: success ? 'healthy' : 'down',
    latency,
    errorRate: success ? 0 : 100,
  };

  if (error) {
    integration.errorLog.push({
      timestamp: new Date(),
      error,
      endpoint: '/test',
    });
  }

  await integration.save();

  res.json({
    success: true,
    message: success ? 'Integration test passed' : 'Integration test failed',
    data: { success, latency, error },
  });
});

const syncIntegration = asyncHandler(async (req, res) => {
  const integration = await Integration.findById(req.params.id);

  if (!integration) {
    throw new NotFoundError('Integration');
  }

  if (integration.status !== 'connected') {
    throw new ValidationError('Integration must be connected to sync');
  }

  integration.syncSettings.lastSyncAt = new Date();
  integration.syncSettings.lastSyncStatus = 'success';
  integration.syncSettings.recordsSynced += 100; // Mock
  integration.syncSettings.nextSyncAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await integration.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'integration',
    resourceId: integration._id,
    description: `Manual sync triggered for: ${integration.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Sync completed',
    data: { integration },
  });
});

const getIntegrationTypes = asyncHandler(async (req, res) => {
  const types = [
    { type: 'crm', label: 'CRM', providers: ['salesforce', 'hubspot', 'pipedrive', 'zoho', 'microsoft_dynamics'] },
    { type: 'marketing_automation', label: 'Marketing Automation', providers: ['marketo', 'pardot', 'activecampaign', 'klaviyo', 'mailchimp'] },
    { type: 'email', label: 'Email', providers: ['sendgrid', 'mailchimp'] },
    { type: 'calendar', label: 'Calendar', providers: ['google_calendar', 'outlook_calendar', 'calendly'] },
    { type: 'video_conferencing', label: 'Video Conferencing', providers: ['zoom', 'teams', 'google_meet'] },
    { type: 'chat', label: 'Chat', providers: ['slack', 'teams_chat', 'intercom', 'drift'] },
    { type: 'analytics', label: 'Analytics', providers: ['google_analytics', 'mixpanel', 'amplitude'] },
    { type: 'erp', label: 'ERP', providers: ['sap', 'oracle_netsuite', 'microsoft_dynamics'] },
    { type: 'ecommerce', label: 'E-commerce', providers: ['shopify', 'woocommerce', 'magento'] },
    { type: 'accounting', label: 'Accounting', providers: ['quickbooks', 'xero'] },
    { type: 'customer_support', label: 'Customer Support', providers: ['zendesk', 'freshdesk'] },
    { type: 'social_media', label: 'Social Media', providers: ['linkedin_ads', 'google_ads', 'facebook_ads'] },
    { type: 'webhook', label: 'Webhook', providers: ['webhook'] },
    { type: 'custom', label: 'Custom', providers: ['custom'] },
  ];

  res.json({
    success: true,
    data: { types },
  });
});

export {
  getIntegrations,
  getIntegration,
  createIntegration,
  updateIntegration,
  deleteIntegration,
  testIntegration,
  syncIntegration,
  getIntegrationTypes,
};