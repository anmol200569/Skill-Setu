import { Router } from 'express';
import { sendChatMessage, getChatHistory } from '../../controllers/assistantController';
import { authenticate } from '../../middleware/auth';
import { aiMentorRateLimiter, aiMentorDailyCap } from '../../middleware/rateLimiter';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.post('/chat', asyncHandler(aiMentorRateLimiter), asyncHandler(aiMentorDailyCap), asyncHandler(sendChatMessage));
router.get('/history', asyncHandler(getChatHistory));

export default router;
