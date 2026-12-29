import { Router } from 'express';
import {
  listApps,
  searchApps,
  getFeaturedApps,
  getRandomFeaturedApp,
  getTrendingApps,
  getHiddenGems,
  getAppBySlug,
  getSimilarApps,
  compareApps,
  createApp,
  updateApp,
  deleteApp,
  toggleUpvote,
  toggleBookmark,
} from '../controllers/appController.js';
import { getAppReviews, createReview } from '../controllers/reviewController.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createAppSchema, updateAppSchema } from '../validators/appValidators.js';
import { createReviewSchema } from '../validators/communityValidators.js';

const router = Router();

router.get('/', optionalAuth, listApps);
router.get('/featured', optionalAuth, getFeaturedApps);
router.get('/random', optionalAuth, getRandomFeaturedApp);
router.get('/trending', optionalAuth, getTrendingApps);
router.get('/hidden-gems', optionalAuth, getHiddenGems);
router.get('/search', searchApps);
router.get('/compare', compareApps);
router.get('/:slug', optionalAuth, getAppBySlug);

router.get('/:id/similar', getSimilarApps);
router.get('/:id/reviews', getAppReviews);
router.post('/:id/reviews', authenticate, validate(createReviewSchema), createReview);
router.post('/:id/upvote', authenticate, toggleUpvote);
router.post('/:id/bookmark', authenticate, toggleBookmark);

router.post('/', authenticate, requireRole('admin', 'moderator'), validate(createAppSchema), createApp);
router.patch('/:id', authenticate, requireRole('admin', 'moderator'), validate(updateAppSchema), updateApp);
router.delete('/:id', authenticate, requireRole('admin'), deleteApp);

export default router;
