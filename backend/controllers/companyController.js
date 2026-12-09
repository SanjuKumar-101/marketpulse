import Company from '../models/Company.js';
import Contact from '../models/Contact.js';
import Activity from '../models/Activity.js';
import IntentScore from '../models/IntentScore.js';
import Deal from '../models/Deal.js';
import AuditLog from '../models/AuditLog.js';
import { intentScoringService } from '../services/index.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const buildFilter = (query, user) => {
  const filter = { isActive: true };

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  if (query.industry) {
    filter.industry = query.industry;
  }

  if (query.accountTier) {
    filter.accountTier = query.accountTier;
  }

  if (query.companySize) {
    filter.companySize = query.companySize;
  }

  if (query.owner) {
    filter.owner = query.owner;
  }

  if (query.intentGrade) {
    filter['intentScore.grade'] = query.intentGrade;
  }

  if (query.minIntentScore) {
    filter['intentScore.current'] = { $gte: parseInt(query.minIntentScore) };
  }

  if (query.maxIntentScore) {
    filter['intentScore.current'] = { ...filter['intentScore.current'], $lte: parseInt(query.maxIntentScore) };
  }

  if (query.tags) {
    const tags = query.tags.split(',').map(t => t.trim());
    filter.tags = { $in: tags };
  }

  return filter;
};

const getCompanies = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = buildFilter(req.query, req.user);

  const [companies, total] = await Promise.all([
    Company.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('owner', 'firstName lastName email')
      .lean(),
    Company.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { companies },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id)
    .populate('owner', 'firstName lastName email avatar')
    .lean();

  if (!company) {
    throw new NotFoundError('Company');
  }

  const [contacts, recentActivities, intentScore, deals] = await Promise.all([
    Contact.find({ company: company._id, isActive: true })
      .populate('owner', 'firstName lastName email')
      .lean(),
    Activity.find({ company: company._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate('contact', 'firstName lastName email')
      .lean(),
    IntentScore.findOne({ company: company._id }).lean(),
    Deal.find({ company: company._id, isActive: true })
      .populate('owner', 'firstName lastName')
      .populate('primaryContact', 'firstName lastName')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      company: { ...company, contacts, recentActivities, intentScore, deals },
    },
  });
});

const createCompany = asyncHandler(async (req, res) => {
  const companyData = {
    ...req.body,
    owner: req.user._id,
  };

  if (companyData.domain) {
    const existing = await Company.findOne({ domain: companyData.domain });
    if (existing) {
      throw new ValidationError('Company with this domain already exists');
    }
  }

  const company = await Company.create(companyData);

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'company',
    resourceId: company._id,
    description: `Created company: ${company.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.status(201).json({
    success: true,
    message: 'Company created successfully',
    data: { company },
  });
});

const updateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);

  if (!company) {
    throw new NotFoundError('Company');
  }

  const updates = { ...req.body };
  delete updates.owner;
  delete updates.intentScore;
  delete updates.createdAt;
  delete updates.updatedAt;

  Object.assign(company, updates);
  await company.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'company',
    resourceId: company._id,
    description: `Updated company: ${company.name}`,
    changes: { after: updates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Company updated successfully',
    data: { company },
  });
});

const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);

  if (!company) {
    throw new NotFoundError('Company');
  }

  company.isActive = false;
  await company.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'company',
    resourceId: company._id,
    description: `Deactivated company: ${company.name}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Company deactivated successfully',
  });
});

const recalculateIntentScore = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);

  if (!company) {
    throw new NotFoundError('Company');
  }

  const intentScore = await intentScoringService.calculateScore(company._id);

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'intent_score',
    resourceId: intentScore._id,
    description: `Recalculated intent score for ${company.name}: ${intentScore.score}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Intent score recalculated',
    data: { intentScore },
  });
});

const getCompanyStats = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);

  if (!company) {
    throw new NotFoundError('Company');
  }

  const [contactsCount, activitiesCount, dealsCount, intentScore] = await Promise.all([
    Contact.countDocuments({ company: company._id, isActive: true }),
    Activity.countDocuments({ company: company._id }),
    Deal.countDocuments({ company: company._id, isActive: true }),
    IntentScore.findOne({ company: company._id }).lean(),
  ]);

  const activitiesByType = await Activity.aggregate([
    { $match: { company: company._id } },
    { $group: { _id: '$type', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const activitiesByDay = await Activity.aggregate([
    { $match: { company: company._id, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        contactsCount,
        activitiesCount,
        dealsCount,
        intentScore,
        activitiesByType,
        activitiesByDay,
      },
    },
  });
});

const bulkUpdateCompanies = asyncHandler(async (req, res) => {
  const { ids, updates } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw new ValidationError('Company IDs array is required');
  }

  const allowedUpdates = ['accountTier', 'owner', 'tags', 'isActive'];
  const filteredUpdates = {};
  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) filteredUpdates[key] = updates[key];
  }

  const result = await Company.updateMany(
    { _id: { $in: ids } },
    { $set: filteredUpdates }
  );

  await AuditLog.log({
    user: req.user._id,
    action: 'bulk_update',
    resource: 'company',
    description: `Bulk updated ${result.modifiedCount} companies`,
    changes: { after: filteredUpdates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: `${result.modifiedCount} companies updated`,
    data: { modifiedCount: result.modifiedCount },
  });
});

export {
  getCompanies,
  getCompany,
  createCompany,
  updateCompany,
  deleteCompany,
  recalculateIntentScore,
  getCompanyStats,
  bulkUpdateCompanies,
};