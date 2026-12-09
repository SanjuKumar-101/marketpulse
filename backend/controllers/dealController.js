import Deal from '../models/Deal.js';
import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import User from '../models/User.js';
import Campaign from '../models/Campaign.js';
import AuditLog from '../models/AuditLog.js';
import { notificationService } from '../services/index.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const STAGE_ORDER = [
  'prospecting',
  'qualification',
  'needs_analysis',
  'proposal',
  'negotiation',
  'closed_won',
  'closed_lost',
  'on_hold',
];

const getDeals = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = { isActive: true };

  if (req.query.company) {
    filter.company = req.query.company;
  }

  if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  if (req.query.stage) {
    filter.stage = req.query.stage;
  }

  if (req.query.source) {
    filter.source = req.query.source;
  }

  if (req.query.campaign) {
    filter.campaign = req.query.campaign;
  }

  if (req.query.minValue) {
    filter['value.amount'] = { $gte: parseFloat(req.query.minValue) };
  }

  if (req.query.maxValue) {
    filter['value.amount'] = { ...filter['value.amount'], $lte: parseFloat(req.query.maxValue) };
  }

  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { description: { $regex: req.query.search, $options: 'i' } },
    ];
  }

  if (req.query.expectedCloseStart || req.query.expectedCloseEnd) {
    filter.expectedCloseDate = {};
    if (req.query.expectedCloseStart) filter.expectedCloseDate.$gte = new Date(req.query.expectedCloseStart);
    if (req.query.expectedCloseEnd) filter.expectedCloseDate.$lte = new Date(req.query.expectedCloseEnd);
  }

  const [deals, total] = await Promise.all([
    Deal.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'name domain industry')
      .populate('primaryContact', 'firstName lastName email')
      .populate('owner', 'firstName lastName email avatar')
      .populate('campaign', 'name')
      .lean(),
    Deal.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { deals },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getDeal = asyncHandler(async (req, res) => {
  const deal = await Deal.findById(req.params.id)
    .populate('company', 'name domain industry accountTier intentScore')
    .populate('primaryContact', 'firstName lastName email title department')
    .populate('owner', 'firstName lastName email avatar')
    .populate('campaign', 'name type')
    .populate('activities.performedBy', 'firstName lastName')
    .populate('documents.uploadedBy', 'firstName lastName')
    .lean();

  if (!deal) {
    throw new NotFoundError('Deal');
  }

  res.json({
    success: true,
    data: { deal },
  });
});

const createDeal = asyncHandler(async (req, res) => {
  const { company: companyId, primaryContact, ...dealData } = req.body;

  const company = await Company.findById(companyId);
  if (!company) {
    throw new NotFoundError('Company');
  }

  if (primaryContact) {
    const contact = await Contact.findById(primaryContact);
    if (!contact || contact.company.toString() !== companyId) {
      throw new ValidationError('Invalid primary contact for this company');
    }
  }

  const deal = await Deal.create({
    ...dealData,
    company: companyId,
    primaryContact,
    owner: req.user._id,
    stage: dealData.stage || 'prospecting',
  });

  await Company.findByIdAndUpdate(companyId, { accountTier: 'opportunity' });

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'deal',
    resourceId: deal._id,
    description: `Created deal: ${deal.name} (${deal.formattedValue})`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  if (deal.owner.toString() !== req.user._id.toString()) {
    await notificationService.createTaskAssignedNotification(
      deal._id,
      deal.name,
      deal.owner,
      req.user.fullName
    );
  }

  res.status(201).json({
    success: true,
    message: 'Deal created successfully',
    data: { deal },
  });
});

const updateDeal = asyncHandler(async (req, res) => {
  const deal = await Deal.findById(req.params.id);

  if (!deal) {
    throw new NotFoundError('Deal');
  }

  const oldStage = deal.stage;
  const updates = { ...req.body };
  delete updates.company;
  delete updates.owner;
  delete updates.createdAt;
  delete updates.updatedAt;
  delete updates.weightedValue;

  Object.assign(deal, updates);
  await deal.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'deal',
    resourceId: deal._id,
    description: `Updated deal: ${deal.name}`,
    changes: { before: { stage: oldStage }, after: updates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  if (oldStage !== deal.stage) {
    await notificationService.createDealStageChangeNotification(
      deal._id,
      deal.name,
      oldStage,
      deal.stage,
      deal.owner
    );

    if (['closed_won', 'closed_lost'].includes(deal.stage)) {
      await Company.findByIdAndUpdate(deal.company, {
        accountTier: deal.stage === 'closed_won' ? 'customer' : 'target',
      });
    }
  }

  res.json({
    success: true,
    message: 'Deal updated successfully',
    data: { deal },
  });
});

const deleteDeal = asyncHandler(async (req, res) => {
  const deal = await Deal.findById(req.params.id);

  if (!deal) {
    throw new NotFoundError('Deal');
  }

  deal.isActive = false;
  await deal.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'deal',
    resourceId: deal._id,
    description: `Deactivated deal: ${deal.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Deal deactivated successfully',
  });
});

const addDealActivity = asyncHandler(async (req, res) => {
  const deal = await Deal.findById(req.params.id);

  if (!deal) {
    throw new NotFoundError('Deal');
  }

  const { type, description, metadata } = req.body;

  if (!type || !description) {
    throw new ValidationError('Type and description are required');
  }

  deal.activities.push({
    type,
    description,
    performedBy: req.user._id,
    metadata,
  });

  await deal.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'deal',
    resourceId: deal._id,
    description: `Added activity to deal: ${type}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Activity added',
    data: { deal },
  });
});

const getDealPipeline = asyncHandler(async (req, res) => {
  const filter = { isActive: true };

  if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  const deals = await Deal.find(filter)
    .populate('company', 'name domain')
    .populate('primaryContact', 'firstName lastName email')
    .populate('owner', 'firstName lastName email avatar')
    .lean();

  const pipeline = STAGE_ORDER.reduce((acc, stage) => {
    acc[stage] = deals
      .filter(d => d.stage === stage)
      .sort((a, b) => new Date(b.expectedCloseDate || 0) - new Date(a.expectedCloseDate || 0));
    return acc;
  }, {});

  const summary = STAGE_ORDER.map(stage => ({
    stage,
    label: stage.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    count: pipeline[stage]?.length || 0,
    value: pipeline[stage]?.reduce((sum, d) => sum + d.value.amount, 0) || 0,
    weightedValue: pipeline[stage]?.reduce((sum, d) => sum + d.weightedValue, 0) || 0,
  }));

  res.json({
    success: true,
    data: { pipeline, summary },
  });
});

const getDealStats = asyncHandler(async (req, res) => {
  const filter = { isActive: true };

  if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }

  const [totalDeals, byStage, bySource, byOwner, wonDeals, lostDeals, avgDealSize, avgSalesCycle] = await Promise.all([
    Deal.countDocuments(filter),
    Deal.aggregate([
      { $match: filter },
      { $group: { _id: '$stage', count: { $sum: 1 }, value: { $sum: '$value.amount' }, weightedValue: { $sum: '$weightedValue' } } },
    ]),
    Deal.aggregate([
      { $match: filter },
      { $group: { _id: '$source', count: { $sum: 1 }, value: { $sum: '$value.amount' } } },
    ]),
    Deal.aggregate([
      { $match: filter },
      { $group: { _id: '$owner', count: { $sum: 1 }, value: { $sum: '$value.amount' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'owner' } },
      { $unwind: '$owner' },
      { $project: { _id: 1, count: 1, value: 1, ownerName: { $concat: ['$owner.firstName', ' ', '$owner.lastName'] } } },
    ]),
    Deal.countDocuments({ ...filter, stage: 'closed_won' }),
    Deal.countDocuments({ ...filter, stage: 'closed_lost' }),
    Deal.aggregate([
      { $match: { ...filter, stage: 'closed_won' } },
      { $group: { _id: null, avg: { $avg: '$value.amount' } } },
    ]),
    Deal.aggregate([
      { $match: { ...filter, stage: 'closed_won', actualCloseDate: { $exists: true } } },
      { $project: { cycleDays: { $divide: [{ $subtract: ['$actualCloseDate', '$createdAt'] }, 1000 * 60 * 60 * 24] } } },
      { $group: { _id: null, avg: { $avg: '$cycleDays' } } },
    ]),
  ]);

  const winRate = (wonDeals + lostDeals) > 0 ? (wonDeals / (wonDeals + lostDeals) * 100).toFixed(1) : 0;

  res.json({
    success: true,
    data: {
      stats: {
        totalDeals,
        wonDeals,
        lostDeals,
        winRate: parseFloat(winRate),
        avgDealSize: avgDealSize[0]?.avg || 0,
        avgSalesCycle: avgSalesCycle[0]?.avg || 0,
        byStage,
        bySource,
        byOwner,
      },
    },
  });
});

const bulkUpdateDeals = asyncHandler(async (req, res) => {
  const { ids, updates } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw new ValidationError('Deal IDs array is required');
  }

  const allowedUpdates = ['stage', 'owner', 'expectedCloseDate', 'probability', 'tags', 'isActive'];
  const filteredUpdates = {};
  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) filteredUpdates[key] = updates[key];
  }

  const result = await Deal.updateMany(
    { _id: { $in: ids } },
    { $set: filteredUpdates }
  );

  await AuditLog.log({
    user: req.user._id,
    action: 'bulk_update',
    resource: 'deal',
    description: `Bulk updated ${result.modifiedCount} deals`,
    changes: { after: filteredUpdates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: `${result.modifiedCount} deals updated`,
    data: { modifiedCount: result.modifiedCount },
  });
});

export {
  getDeals,
  getDeal,
  createDeal,
  updateDeal,
  deleteDeal,
  addDealActivity,
  getDealPipeline,
  getDealStats,
  bulkUpdateDeals,
};