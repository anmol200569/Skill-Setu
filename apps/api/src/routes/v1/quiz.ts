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
import { MAX_FILE_SIZE_BYTES } from '../../services/fileExtractionService';

const router = Router();

// Multer memory storage with 4 MB limit (safely below Vercel's 4.5 MB payload cap)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES }
});

router.use(authenticate);

// Document upload & text extraction
router.post('/upload', upload.single('file'), asyncHandler(uploadStudyMaterial));

// Generate quiz via Gemini backend
router.post('/generate', asyncHandler(aiQuizRateLimiter), asyncHandler(aiQuizDailyCap), asyncHandler(generateQuiz));

// Quiz listing & attempt
router.get('/', asyncHandler(listQuizzes));
router.get('/:id', asyncHandler(getQuizById));
router.post('/submit', asyncHandler(submitQuiz));
router.get('/:id/export-pdf', asyncHandler(exportQuizPdfEndpoint));

// Trainer / Admin management
router.put('/:id', requireTrainerOrAdmin, asyncHandler(updateQuiz));
router.delete('/:id', requireTrainerOrAdmin, asyncHandler(deleteQuiz));

export default router;
