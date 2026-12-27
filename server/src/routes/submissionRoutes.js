import { Router } from 'express';
import { createSubmission, getMySubmissions } from '../controllers/submissionController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createSubmissionSchema } from '../validators/communityValidators.js';

const router = Router();

router.post('/', authenticate, validate(createSubmissionSchema), createSubmission);
router.get('/my', authenticate, getMySubmissions);

export default router;
