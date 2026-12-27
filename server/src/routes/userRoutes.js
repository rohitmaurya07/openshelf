import { Router } from 'express';
import {
  getPublicProfile,
  updateMe,
  getMyBookmarks,
  getMyCollections,
  toggleFollowCreator,
} from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/authValidators.js';

const router = Router();

router.patch('/me', authenticate, validate(updateProfileSchema), updateMe);
router.get('/me/bookmarks', authenticate, getMyBookmarks);
router.get('/me/collections', authenticate, getMyCollections);
router.post('/:id/follow', authenticate, toggleFollowCreator);
router.get('/:username', getPublicProfile);

export default router;
