import { Router } from 'express';
import {
  listCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCategorySchema, updateCategorySchema } from '../validators/appValidators.js';

const router = Router();

router.get('/', listCategories);
router.get('/:slug', getCategoryBySlug);
router.post('/', authenticate, requireRole('admin'), validate(createCategorySchema), createCategory);
router.patch('/:id', authenticate, requireRole('admin'), validate(updateCategorySchema), updateCategory);
router.delete('/:id', authenticate, requireRole('admin'), deleteCategory);

export default router;
