import { Router } from 'express';
import authRoutes from './auth.routes';
import chapterRoutes from './chapter.routes';
import questionRoutes from './question.routes';
import examRoutes from './exam.routes';
import tournamentRoutes from './tournament.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/', chapterRoutes);         // /api/subjects, /api/chapters
router.use('/questions', questionRoutes);
router.use('/exams', examRoutes);
router.use('/tournaments', tournamentRoutes);

export default router;
