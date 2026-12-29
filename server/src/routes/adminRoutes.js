import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getDashboardStats,
  getAdminApps,
  getAdminUsers,
  updateAdminUser,
  verifyApp,
  refreshAppGitHub,
  getReports,
  resolveReport,
  aiSearchApplications,
  aiResearchApplication,
} from '../controllers/adminController.js';
import { listAdminSubmissions, reviewSubmission } from '../controllers/submissionController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reviewSubmissionSchema } from '../validators/communityValidators.js';
import { aiSearchSchema, aiResearchRequestSchema } from '../validators/appValidators.js';

const router = Router();

const aiResearchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many AI research requests, please try again shortly.' },
});

router.use(authenticate, requireRole('admin', 'moderator'));

router.get('/dashboard', getDashboardStats);
router.get('/apps', getAdminApps);
router.post('/apps/:id/verify', verifyApp);
router.post('/apps/:id/refresh-github', refreshAppGitHub);
router.post('/ai/search', aiResearchLimiter, validate(aiSearchSchema), aiSearchApplications);
router.post('/ai/research', aiResearchLimiter, validate(aiResearchRequestSchema), aiResearchApplication);
router.get('/submissions', listAdminSubmissions);
router.patch('/submissions/:id', validate(reviewSubmissionSchema), reviewSubmission);
router.get('/reports', getReports);
router.patch('/reports/:id', resolveReport);

router.get('/users', requireRole('admin'), getAdminUsers);
router.patch('/users/:id', requireRole('admin'), updateAdminUser);

export default router;
