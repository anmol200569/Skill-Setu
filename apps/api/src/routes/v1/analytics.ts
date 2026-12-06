import { Router } from 'express';
import {
  getLearnerDashboardStats,
  getAdminAnalytics,
  getAdminLearners
} from '../../controllers/analyticsController';
import { authenticate } from '../../middleware/auth';
import { requireTrainerOrAdmin } from '../../middleware/rbac';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

// Learner dashboard metrics
router.get('/learner', asyncHandler(getLearnerDashboardStats));

// Admin / Trainer organization-level analytics & learner list
router.get('/admin', requireTrainerOrAdmin, asyncHandler(getAdminAnalytics));
router.get('/admin/learners', requireTrainerOrAdmin, asyncHandler(getAdminLearners));

export default router;
