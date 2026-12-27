import { Router } from 'express';
import { updateReview, deleteReview, createReport } from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateReviewSchema, createReportSchema } from '../validators/communityValidators.js';

const router = Router();

router.patch('/reviews/:id', authenticate, validate(updateReviewSchema), updateReview);
router.delete('/reviews/:id', authenticate, deleteReview);
router.post('/reports', authenticate, validate(createReportSchema), createReport);

export default router;
