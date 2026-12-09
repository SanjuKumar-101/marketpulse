import Campaign from '../models/Campaign.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Deal from '../models/Deal.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const getCampaigns = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = { isActive: true };

  if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.type) {
    filter.type = req.query.type;
  }

  if (req.query.search) {
    filter.$text = { $search: req.query.search };
  }

  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }

  const [campaigns, total] = await Promise.all([
    Campaign.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'firstName lastName email avatar')
      .populate('team', 'firstName lastName email')
      .lean(),
    Campaign.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { campaigns },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id)
    .populate('owner', 'firstName lastName email avatar')
    .populate('team', 'firstName lastName email')
    .populate('targetCompanies', 'name domain industry')
    .lean();

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  const [deals, targetContactsCount] = await Promise.all([
    Deal.find({ campaign: campaign._id })
      .populate('company', 'name')
      .populate('owner', 'firstName lastName')
      .lean(),
    Contact.countDocuments({ _id: { $in: campaign.targetContacts || [] } }),
  ]);

  res.json({
    success: true,
    data: {
      campaign: { ...campaign.toObject(), deals, targetContactsCount },
    },
  });
});

const createCampaign = asyncHandler(async (req, res) => {
  const campaignData = {
    ...req.body,
    owner: req.user._id,
    team: req.body.team || [req.user._id],
  };

  if (campaignData.targetCompanies && campaignData.targetCompanies.length > 0) {
    const companies = await Company.find({ _id: { $in: campaignData.targetCompanies } }).lean();
    if (companies.length !== campaignData.targetCompanies.length) {
      throw new ValidationError('One or more target companies not found');
    }
  }

  if (campaignData.targetContacts && campaignData.targetContacts.length > 0) {
    const contacts = await Contact.find({ _id: { $in: campaignData.targetContacts } }).lean();
    if (contacts.length !== campaignData.targetContacts.length) {
      throw new ValidationError('One or more target contacts not found');
    }
  }

  const campaign = await Campaign.create(campaignData);

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'campaign',
    resourceId: campaign._id,
    description: `Created campaign: ${campaign.name} (${campaign.type})`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.status(201).json({
    success: true,
    message: 'Campaign created successfully',
    data: { campaign },
  });
});

const updateCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  const updates = { ...req.body };
  delete updates.owner;
  delete updates.metrics;
  delete updates.engagement;
  delete updates.createdAt;
  delete updates.updatedAt;

  Object.assign(campaign, updates);
  await campaign.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'campaign',
    resourceId: campaign._id,
    description: `Updated campaign: ${campaign.name}`,
    changes: { after: updates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Campaign updated successfully',
    data: { campaign },
  });
});

const deleteCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  campaign.isActive = false;
  campaign.status = 'archived';
  await campaign.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'campaign',
    resourceId: campaign._id,
    description: `Archived campaign: ${campaign.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Campaign archived successfully',
  });
});

const launchCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  if (campaign.status !== 'draft' && campaign.status !== 'scheduled') {
    throw new ValidationError('Campaign can only be launched from draft or scheduled status');
  }

  campaign.status = 'active';
  campaign.startDate = campaign.startDate || new Date();
  await campaign.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'campaign',
    resourceId: campaign._id,
    description: `Launched campaign: ${campaign.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Campaign launched',
    data: { campaign },
  });
});

const pauseCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  if (campaign.status !== 'active') {
    throw new ValidationError('Only active campaigns can be paused');
  }

  campaign.status = 'paused';
  await campaign.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'campaign',
    resourceId: campaign._id,
    description: `Paused campaign: ${campaign.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Campaign paused',
    data: { campaign },
  });
});

const completeCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  if (!['active', 'paused'].includes(campaign.status)) {
    throw new ValidationError('Only active or paused campaigns can be completed');
  }

  campaign.status = 'completed';
  campaign.endDate = new Date();
  await campaign.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'campaign',
    resourceId: campaign._id,
    description: `Completed campaign: ${campaign.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Campaign completed',
    data: { campaign },
  });
});

const updateCampaignMetrics = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  const { sent, delivered, opened, clicked, bounced, unsubscribed, spamComplaints, conversions, revenue } = req.body;

  if (sent !== undefined) campaign.metrics.sent = sent;
  if (delivered !== undefined) campaign.metrics.delivered = delivered;
  if (opened !== undefined) campaign.metrics.opened = opened;
  if (clicked !== undefined) campaign.metrics.clicked = clicked;
  if (bounced !== undefined) campaign.metrics.bounced = bounced;
  if (unsubscribed !== undefined) campaign.metrics.unsubscribed = unsubscribed;
  if (spamComplaints !== undefined) campaign.metrics.spamComplaints = spamComplaints;
  if (conversions !== undefined) campaign.metrics.conversions = conversions;
  if (revenue !== undefined) campaign.metrics.revenue = revenue;

  await campaign.save();

  res.json({
    success: true,
    message: 'Campaign metrics updated',
    data: { campaign },
  });
});

const getCampaignStats = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  const [deals, totalDealsValue, targetCompaniesCount] = await Promise.all([
    Deal.find({ campaign: campaign._id })
      .populate('company', 'name')
      .populate('owner', 'firstName lastName')
      .lean(),
    Deal.aggregate([
      { $match: { campaign: campaign._id } },
      { $group: { _id: null, total: { $sum: '$value.amount' }, weighted: { $sum: '$weightedValue' } } },
    ]),
    Company.countDocuments({ _id: { $in: campaign.targetCompanies || [] } }),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        ...campaign.metrics,
        ...campaign.engagement,
        dealsCount: deals.length,
        dealsValue: totalDealsValue[0]?.total || 0,
        weightedValue: totalDealsValue[0]?.weighted || 0,
        targetCompaniesCount,
        roi: campaign.metrics.roi,
      },
    },
  });
});

const cloneCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);

  if (!campaign) {
    throw new NotFoundError('Campaign');
  }

  const clonedData = campaign.toObject();
  delete clonedData._id;
  delete clonedData.createdAt;
  delete clonedData.updatedAt;
  delete clonedData.metrics;
  delete clonedData.engagement;
  delete clonedData.__v;

  clonedData.name = `${campaign.name} (Copy)`;
  clonedData.status = 'draft';
  clonedData.owner = req.user._id;
  clonedData.team = [req.user._id];

  const clonedCampaign = await Campaign.create(clonedData);

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'campaign',
    resourceId: clonedCampaign._id,
    description: `Cloned campaign: ${clonedCampaign.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.status(201).json({
    success: true,
    message: 'Campaign cloned successfully',
    data: { campaign: clonedCampaign },
  });
});

export {
  getCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  launchCampaign,
  pauseCampaign,
  completeCampaign,
  updateCampaignMetrics,
  getCampaignStats,
  cloneCampaign,
};