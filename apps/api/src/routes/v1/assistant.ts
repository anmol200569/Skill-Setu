import { Router } from 'express';
import { sendChatMessage, getChatHistory } from '../../controllers/assistantController';
import { authenticate } from '../../middleware/auth';
import { aiRateLimiter } from '../../middleware/rateLimiter';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.post('/chat', aiRateLimiter, asyncHandler(sendChatMessage));
router.get('/history', asyncHandler(getChatHistory));

export default router;
