import Contact from '../models/Contact.js';
import Company from '../models/Company.js';
import Activity from '../models/Activity.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const getContacts = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = { isActive: true };

  if (req.query.company) {
    filter.company = req.query.company;
  }

  if (req.query.search) {
    filter.$text = { $search: req.query.search };
  }

  if (req.query.leadStatus) {
    filter.leadStatus = req.query.leadStatus;
  }

  if (req.query.isDecisionMaker !== undefined) {
    filter.isDecisionMaker = req.query.isDecisionMaker === 'true';
  }

  if (req.query.department) {
    filter.department = req.query.department;
  }

  if (req.query.seniority) {
    filter.seniority = req.query.seniority;
  }

  if (req.query.owner) {
    filter.owner = req.query.owner;
  }

  const [contacts, total] = await Promise.all([
    Contact.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('company', 'name domain industry')
      .populate('owner', 'firstName lastName email')
      .lean(),
    Contact.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { contacts },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id)
    .populate('company', 'name domain industry accountTier intentScore')
    .populate('owner', 'firstName lastName email avatar')
    .lean();

  if (!contact) {
    throw new NotFoundError('Contact');
  }

  const [recentActivities, companyDeals] = await Promise.all([
    Activity.find({ contact: contact._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Activity.find({ company: contact.company._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('contact', 'firstName lastName email')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      contact: { ...contact, recentActivities, companyDeals },
    },
  });
});

const createContact = asyncHandler(async (req, res) => {
  const { company: companyId, email, ...contactData } = req.body;

  const company = await Company.findById(companyId);
  if (!company) {
    throw new NotFoundError('Company');
  }

  const existingContact = await Contact.findOne({ company: companyId, email });
  if (existingContact) {
    throw new ValidationError('Contact with this email already exists for this company');
  }

  const contact = await Contact.create({
    ...contactData,
    company: companyId,
    email,
    owner: req.user._id,
    leadSource: req.body.leadSource || 'manual',
  });

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'contact',
    resourceId: contact._id,
    description: `Created contact: ${contact.fullName} (${contact.email})`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.status(201).json({
    success: true,
    message: 'Contact created successfully',
    data: { contact },
  });
});

const updateContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    throw new NotFoundError('Contact');
  }

  const updates = { ...req.body };
  delete updates.company;
  delete updates.owner;
  delete updates.createdAt;
  delete updates.updatedAt;

  Object.assign(contact, updates);
  await contact.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'contact',
    resourceId: contact._id,
    description: `Updated contact: ${contact.fullName}`,
    changes: { after: updates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  res.json({
    success: true,
    message: 'Contact updated successfully',
    data: { contact },
  });
});

const deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    throw new NotFoundError('Contact');
  }

  contact.isActive = false;
  await contact.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'contact',
    resourceId: contact._id,
    description: `Deactivated contact: ${contact.fullName}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Contact deactivated successfully',
  });
});

const bulkUpdateContacts = asyncHandler(async (req, res) => {
  const { ids, updates } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw new ValidationError('Contact IDs array is required');
  }

  const allowedUpdates = ['leadStatus', 'owner', 'tags', 'isDecisionMaker', 'isInfluencer', 'isActive'];
  const filteredUpdates = {};
  for (const key of allowedUpdates) {
    if (updates[key] !== undefined) filteredUpdates[key] = updates[key];
  }

  const result = await Contact.updateMany(
    { _id: { $in: ids } },
    { $set: filteredUpdates }
  );

  await AuditLog.log({
    user: req.user._id,
    action: 'bulk_update',
    resource: 'contact',
    description: `Bulk updated ${result.modifiedCount} contacts`,
    changes: { after: filteredUpdates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: `${result.modifiedCount} contacts updated`,
    data: { modifiedCount: result.modifiedCount },
  });
});

const getContactStats = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);

  if (!contact) {
    throw new NotFoundError('Contact');
  }

  const [activitiesCount, activitiesByType, lastActivity] = await Promise.all([
    Activity.countDocuments({ contact: contact._id }),
    Activity.aggregate([
      { $match: { contact: contact._id } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Activity.findOne({ contact: contact._id }).sort({ createdAt: -1 }).lean(),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        activitiesCount,
        activitiesByType,
        lastActivity,
        engagementScore: contact.engagementScore,
      },
    },
  });
});

export {
  getContacts,
  getContact,
  createContact,
  updateContact,
  deleteContact,
  bulkUpdateContacts,
  getContactStats,
};