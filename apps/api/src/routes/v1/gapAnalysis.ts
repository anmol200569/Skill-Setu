import { Router } from 'express';
import { getSkillGapAnalysis } from '../../controllers/gapAnalysisController';
import { authenticate } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getSkillGapAnalysis));

export default router;
