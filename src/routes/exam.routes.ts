import { Router } from 'express';
import * as examController from '../controllers/exam.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { startPracticeSchema, startTryoutSchema, submitAnswerSchema } from '../validators/exam.validator';

const router = Router();

// All exam routes require authentication
router.use(authenticate);

router.post('/practice', validate(startPracticeSchema), examController.startPractice);
router.post('/tryout', validate(startTryoutSchema), examController.startTryout);
router.get('/history', examController.getHistory);
router.get('/:id', examController.getExamDetail);
router.post('/:id/answer', validate(submitAnswerSchema), examController.submitAnswer);
router.post('/:id/finish', examController.finishExam);

export default router;
