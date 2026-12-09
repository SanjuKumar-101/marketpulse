import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';
import { requirePermission } from '../middleware/roleMiddleware.js';

const getUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = {};

  if (req.query.role) {
    filter.role = req.query.role;
  }

  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === 'true';
  }

  if (req.query.search) {
    filter.$or = [
      { firstName: { $regex: req.query.search, $options: 'i' } },
      { lastName: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-password')
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { users },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password').lean();

  if (!user) {
    throw new NotFoundError('User');
  }

  res.json({
    success: true,
    data: { user },
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, role, isActive } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ValidationError('Email already registered');
  }

  const user = await User.create({
    email,
    password,
    firstName,
    lastName,
    role: role || 'viewer',
    isActive: isActive !== undefined ? isActive : true,
  });

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'user',
    resourceId: user._id,
    description: `Created user: ${user.email} (${user.role})`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: { user: user.toJSON() },
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new NotFoundError('User');
  }

  const updates = { ...req.body };
  delete updates.password;
  delete updates.email;
  delete updates.createdAt;
  delete updates.updatedAt;
  delete updates.lastLogin;

  const oldRole = user.role;
  Object.assign(user, updates);
  await user.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'user',
    resourceId: user._id,
    description: `Updated user: ${user.email}`,
    changes: { before: { role: oldRole }, after: { role: user.role } },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: oldRole !== user.role ? 'medium' : 'low',
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    data: { user: user.toJSON() },
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new NotFoundError('User');
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new ValidationError('Cannot delete your own account');
  }

  user.isActive = false;
  await user.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'user',
    resourceId: user._id,
    description: `Deactivated user: ${user.email}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'high',
  });

  res.json({
    success: true,
    message: 'User deactivated successfully',
  });
});

const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  const validRoles = ['admin', 'sales_manager', 'marketing_manager', 'sales_rep', 'marketing_analyst', 'viewer'];
  if (!validRoles.includes(role)) {
    throw new ValidationError('Invalid role');
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    throw new NotFoundError('User');
  }

  if (user._id.toString() === req.user._id.toString()) {
    throw new ValidationError('Cannot change your own role');
  }

  const oldRole = user.role;
  user.role = role;
  await user.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'role_change',
    resource: 'user',
    resourceId: user._id,
    description: `Changed role for ${user.email}: ${oldRole} -> ${role}`,
    changes: { before: { role: oldRole }, after: { role } },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'high',
  });

  res.json({
    success: true,
    message: 'User role updated',
    data: { user: user.toJSON() },
  });
});

const getUserStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    byRole,
    recentLogins,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    User.find({ lastLogin: { $exists: true } })
      .sort({ lastLogin: -1 })
      .limit(10)
      .select('firstName lastName email lastLogin')
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        byRole,
        recentLogins,
      },
    },
  });
});

export {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  updateUserRole,
  getUserStats,
};