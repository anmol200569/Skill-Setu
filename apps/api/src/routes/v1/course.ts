import { Router } from 'express';
import {
  listCourses,
  getCourseById,
  getRecommendedCourses,
  createCourse,
  updateCourse,
  deleteCourse
} from '../../controllers/courseController';
import { authenticate } from '../../middleware/auth';
import { requireTrainerOrAdmin } from '../../middleware/rbac';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

// Public / Learner routes
router.get('/', asyncHandler(listCourses));
router.get('/recommendations', authenticate, asyncHandler(getRecommendedCourses));
router.get('/:id', asyncHandler(getCourseById));

// Trainer & Admin course management routes
router.post('/', authenticate, requireTrainerOrAdmin, asyncHandler(createCourse));
router.put('/:id', authenticate, requireTrainerOrAdmin, asyncHandler(updateCourse));
router.delete('/:id', authenticate, requireTrainerOrAdmin, asyncHandler(deleteCourse));

export default router;
