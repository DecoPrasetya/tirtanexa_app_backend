import { Router } from 'express';
import * as questionController from '../controllers/question.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createQuestionSchema, updateQuestionSchema } from '../validators/question.validator';

const router = Router();

// All question routes require authentication
router.use(authenticate);

// Admin/Teacher only routes
router.post('/', authorize('ADMIN', 'TEACHER'), validate(createQuestionSchema), questionController.createQuestion);
router.put('/:id', authorize('ADMIN', 'TEACHER'), validate(updateQuestionSchema), questionController.updateQuestion);
router.delete('/:id', authorize('ADMIN', 'TEACHER'), questionController.deleteQuestion);

// All authenticated users can view questions
router.get('/', questionController.getQuestions);
router.get('/:id', questionController.getQuestionById);

export default router;
