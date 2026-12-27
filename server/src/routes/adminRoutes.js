import { Router } from 'express';
import {
  getDashboardStats,
  getAdminApps,
  getAdminUsers,
  updateAdminUser,
  verifyApp,
  refreshAppGitHub,
  getReports,
  resolveReport,
} from '../controllers/adminController.js';
import { listAdminSubmissions, reviewSubmission } from '../controllers/submissionController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reviewSubmissionSchema } from '../validators/communityValidators.js';

const router = Router();

router.use(authenticate, requireRole('admin', 'moderator'));

router.get('/dashboard', getDashboardStats);
router.get('/apps', getAdminApps);
router.post('/apps/:id/verify', verifyApp);
router.post('/apps/:id/refresh-github', refreshAppGitHub);
router.get('/submissions', listAdminSubmissions);
router.patch('/submissions/:id', validate(reviewSubmissionSchema), reviewSubmission);
router.get('/reports', getReports);
router.patch('/reports/:id', resolveReport);

router.get('/users', requireRole('admin'), getAdminUsers);
router.patch('/users/:id', requireRole('admin'), updateAdminUser);

export default router;
