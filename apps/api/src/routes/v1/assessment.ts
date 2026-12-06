import { Router } from 'express';
import {
  getSkillAssessmentQuestions,
  getAdaptiveNextQuestion,
  submitAssessment,
  getAssessmentHistory
} from '../../controllers/assessmentController';
import { authenticate } from '../../middleware/auth';
import { validateBody } from '../../middleware/validation';
import { adaptiveNextQuestionSchema, submitAssessmentSchema } from '@skill-setu/shared';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/questions/:skillId', asyncHandler(getSkillAssessmentQuestions));
router.post('/adaptive/next', validateBody(adaptiveNextQuestionSchema), asyncHandler(getAdaptiveNextQuestion));
router.post('/submit', validateBody(submitAssessmentSchema), asyncHandler(submitAssessment));
router.get('/history', asyncHandler(getAssessmentHistory));

export default router;
