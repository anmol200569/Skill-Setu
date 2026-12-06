import { Router } from 'express';
import multer from 'multer';
import {
  uploadStudyMaterial,
  generateQuiz,
  listQuizzes,
  getQuizById,
  submitQuiz,
  exportQuizPdfEndpoint,
  updateQuiz,
  deleteQuiz
} from '../../controllers/quizController';
import { authenticate } from '../../middleware/auth';
import { requireTrainerOrAdmin } from '../../middleware/rbac';
import { aiQuizRateLimiter, aiQuizDailyCap } from '../../middleware/rateLimiter';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

// Multer memory storage with 10MB limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

router.use(authenticate);

// Document upload & text extraction
router.post('/upload', upload.single('file'), asyncHandler(uploadStudyMaterial));

// Generate quiz via Gemini backend
router.post('/generate', aiQuizRateLimiter, asyncHandler(aiQuizDailyCap), asyncHandler(generateQuiz));

// Quiz listing & attempt
router.get('/', asyncHandler(listQuizzes));
router.get('/:id', asyncHandler(getQuizById));
router.post('/submit', asyncHandler(submitQuiz));
router.get('/:id/export-pdf', asyncHandler(exportQuizPdfEndpoint));

// Trainer / Admin management
router.put('/:id', requireTrainerOrAdmin, asyncHandler(updateQuiz));
router.delete('/:id', requireTrainerOrAdmin, asyncHandler(deleteQuiz));

export default router;
