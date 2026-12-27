import { Router } from 'express';
import {
  listCollections,
  getCollectionBySlug,
  createCollection,
  updateCollection,
  deleteCollection,
  toggleSaveCollection,
} from '../controllers/collectionController.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCollectionSchema, updateCollectionSchema } from '../validators/communityValidators.js';

const router = Router();

router.get('/', listCollections);
router.get('/:slug', optionalAuth, getCollectionBySlug);
router.post('/', authenticate, validate(createCollectionSchema), createCollection);
router.patch('/:id', authenticate, validate(updateCollectionSchema), updateCollection);
router.delete('/:id', authenticate, deleteCollection);
router.post('/:id/save', authenticate, toggleSaveCollection);

export default router;
