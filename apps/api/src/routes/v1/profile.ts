import { Router } from 'express';
import { getProfile, submitOnboarding, updateProfile } from '../../controllers/profileController';
import { authenticate } from '../../middleware/auth';
import { validateBody } from '../../middleware/validation';
import { onboardingSchema, profileUpdateSchema } from '@skill-setu/shared';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(getProfile));
router.post('/onboarding', validateBody(onboardingSchema), asyncHandler(submitOnboarding));
router.put('/', validateBody(profileUpdateSchema), asyncHandler(updateProfile));

export default router;
