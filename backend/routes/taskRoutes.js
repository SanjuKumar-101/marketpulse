import { Router } from 'express';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addTaskComment,
  getTaskStats,
} from '../controllers/taskController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getTasks);
router.get('/stats', getTaskStats);
router.get('/:id', validateObjectId(), getTask);

router.post('/', [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('type').optional().isIn(['call', 'email', 'meeting', 'demo', 'follow_up', 'proposal', 'contract', 'research', 'admin', 'other']),
  body('status').optional().isIn(['pending', 'in_progress', 'completed', 'cancelled', 'deferred']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('assignee').isMongoId().withMessage('Valid assignee ID required'),
  body('dueDate').optional().isISO8601(),
  body('relatedEntity.type').optional().isIn(['company', 'contact', 'deal', 'campaign', 'intent_score']),
  body('relatedEntity.id').optional().isMongoId(),
], validate, createTask);

router.put('/:id', validateObjectId(), updateTask);
router.delete('/:id', validateObjectId(), authorize('admin', 'sales_manager', 'marketing_manager'), deleteTask);

router.post('/:id/comments', validateObjectId(), [
  body('content').trim().notEmpty().withMessage('Comment content is required'),
], validate, addTaskComment);

export default router;