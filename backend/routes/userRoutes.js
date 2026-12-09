import { Router } from 'express';
import {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  updateUserRole,
  getUserStats,
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.use(authorize('admin'));

router.get('/', getUsers);
router.get('/stats', getUserStats);
router.get('/:id', validateObjectId(), getUser);

router.post('/', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('role').isIn(['admin', 'sales_manager', 'marketing_manager', 'sales_rep', 'marketing_analyst', 'viewer']),
], validate, createUser);

router.put('/:id', validateObjectId(), [
  body('firstName').optional().trim().notEmpty(),
  body('lastName').optional().trim().notEmpty(),
  body('role').optional().isIn(['admin', 'sales_manager', 'marketing_manager', 'sales_rep', 'marketing_analyst', 'viewer']),
  body('isActive').optional().isBoolean(),
], validate, updateUser);

router.put('/:id/role', validateObjectId(), [
  body('role').isIn(['admin', 'sales_manager', 'marketing_manager', 'sales_rep', 'marketing_analyst', 'viewer']),
], validate, updateUserRole);

router.delete('/:id', validateObjectId(), deleteUser);

export default router;