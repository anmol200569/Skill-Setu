import { Router } from 'express';
import {
  getSkillAssessmentQuestions,
  submitAssessment,
  getAssessmentHistory
} from '../../controllers/assessmentController';
import { authenticate } from '../../middleware/auth';
import { validateBody } from '../../middleware/validation';
import { submitAssessmentSchema } from '@skill-setu/shared';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/questions/:skillId', asyncHandler(getSkillAssessmentQuestions));
router.post('/submit', validateBody(submitAssessmentSchema), asyncHandler(submitAssessment));
router.get('/history', asyncHandler(getAssessmentHistory));

export default router;
