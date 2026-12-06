import { Router } from 'express';
import {
  getLearnerLearningPath,
  regenerateLearningPath,
  updateCourseProgress
} from '../../controllers/learningPathController';
import { authenticate } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getLearnerLearningPath));
router.post('/regenerate', asyncHandler(regenerateLearningPath));
router.post('/progress', asyncHandler(updateCourseProgress));
router.post('/add', asyncHandler(updateCourseProgress));

export default router;
