import Task from '../models/Task.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { notificationService } from '../services/index.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';

const getTasks = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const sortBy = req.query.sortBy || 'dueDate';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const filter = {};

  if (req.query.assignee) {
    filter.assignee = req.query.assignee;
  } else if (!['admin', 'sales_manager', 'marketing_manager'].includes(req.user.role)) {
    filter.assignee = req.user._id;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.priority) {
    filter.priority = req.query.priority;
  }

  if (req.query.type) {
    filter.type = req.query.type;
  }

  if (req.query.relatedEntityType && req.query.relatedEntityId) {
    filter['relatedEntity.type'] = req.query.relatedEntityType;
    filter['relatedEntity.id'] = req.query.relatedEntityId;
  }

  if (req.query.dueDateStart || req.query.dueDateEnd) {
    filter.dueDate = {};
    if (req.query.dueDateStart) filter.dueDate.$gte = new Date(req.query.dueDateStart);
    if (req.query.dueDateEnd) filter.dueDate.$lte = new Date(req.query.dueDateEnd);
  }

  if (req.query.isOverdue === 'true') {
    filter.dueDate = { $lt: new Date() };
    filter.status = { $ne: 'completed' };
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('assignee', 'firstName lastName email avatar')
      .populate('creator', 'firstName lastName email')
      .populate('completedBy', 'firstName lastName')
      .lean(),
    Task.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { tasks },
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate('assignee', 'firstName lastName email avatar')
    .populate('creator', 'firstName lastName email')
    .populate('completedBy', 'firstName lastName')
    .populate('comments.author', 'firstName lastName avatar')
    .lean();

  if (!task) {
    throw new NotFoundError('Task');
  }

  res.json({
    success: true,
    data: { task },
  });
});

const createTask = asyncHandler(async (req, res) => {
  const taskData = {
    ...req.body,
    creator: req.user._id,
  };

  if (!taskData.assignee) {
    taskData.assignee = req.user._id;
  }

  const assignee = await User.findById(taskData.assignee);
  if (!assignee) {
    throw new ValidationError('Assignee not found');
  }

  const task = await Task.create(taskData);

  await AuditLog.log({
    user: req.user._id,
    action: 'create',
    resource: 'task',
    resourceId: task._id,
    description: `Created task: ${task.title}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  if (task.assignee.toString() !== req.user._id.toString()) {
    await notificationService.createTaskAssignedNotification(
      task._id,
      task.title,
      task.assignee,
      req.user.fullName
    );
  }

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: { task },
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new NotFoundError('Task');
  }

  const oldStatus = task.status;
  const oldAssignee = task.assignee;

  const updates = { ...req.body };
  delete updates.creator;
  delete updates.createdAt;
  delete updates.updatedAt;
  delete updates.completedAt;
  delete updates.completedBy;

  Object.assign(task, updates);
  await task.save();

  await AuditLog.log({
    user: req.user._id,
    action: 'update',
    resource: 'task',
    resourceId: task._id,
    description: `Updated task: ${task.title}`,
    changes: { before: { status: oldStatus, assignee: oldAssignee }, after: updates },
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'low',
  });

  if (oldAssignee && task.assignee.toString() !== oldAssignee.toString()) {
    await notificationService.createTaskAssignedNotification(
      task._id,
      task.title,
      task.assignee,
      req.user.fullName
    );
  }

  if (oldStatus !== 'completed' && task.status === 'completed') {
    await notificationService.createTaskAssignedNotification(
      task._id,
      task.title,
      task.creator,
      task.assignee.toString() === req.user._id.toString() ? 'You' : req.user.fullName
    );
  }

  res.json({
    success: true,
    message: 'Task updated successfully',
    data: { task },
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new NotFoundError('Task');
  }

  await task.deleteOne();

  await AuditLog.log({
    user: req.user._id,
    action: 'delete',
    resource: 'task',
    resourceId: req.params.id,
    description: `Deleted task: ${task.title}`,
    metadata: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
    severity: 'medium',
  });

  res.json({
    success: true,
    message: 'Task deleted successfully',
  });
});

const addTaskComment = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new NotFoundError('Task');
  }

  const { content } = req.body;
  if (!content) {
    throw new ValidationError('Comment content is required');
  }

  task.comments.push({
    author: req.user._id,
    content,
  });

  await task.save();

  res.json({
    success: true,
    message: 'Comment added',
    data: { task },
  });
});

const getTaskStats = asyncHandler(async (req, res) => {
  const filter = req.query.assignee ? { assignee: req.query.assignee } : {};

  if (!['admin', 'sales_manager', 'marketing_manager'].includes(req.user.role)) {
    filter.assignee = req.user._id;
  }

  const [totalTasks, byStatus, byPriority, byType, overdueTasks, dueThisWeek, completedThisMonth] = await Promise.all([
    Task.countDocuments(filter),
    Task.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: filter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Task.aggregate([
      { $match: filter },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
    Task.countDocuments({
      ...filter,
      dueDate: { $lt: new Date() },
      status: { $ne: 'completed' },
    }),
    Task.countDocuments({
      ...filter,
      dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      status: { $ne: 'completed' },
    }),
    Task.countDocuments({
      ...filter,
      status: 'completed',
      completedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    }),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalTasks,
        byStatus,
        byPriority,
        byType,
        overdueTasks,
        dueThisWeek,
        completedThisMonth,
      },
    },
  });
});

export {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addTaskComment,
  getTaskStats,
};