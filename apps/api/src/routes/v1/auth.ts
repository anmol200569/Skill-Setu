import { Router } from 'express';
import { getCurrentUser, bootstrapAdmin } from '../../controllers/authController';
import { authenticate } from '../../middleware/auth';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

// Current user profile & role
router.get('/me', authenticate, asyncHandler(getCurrentUser));

// Secure administrator bootstrap
router.post('/bootstrap-admin', asyncHandler(bootstrapAdmin));

export default router;
