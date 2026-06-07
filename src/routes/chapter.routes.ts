import { Router } from 'express';
import * as chapterController from '../controllers/chapter.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.get('/subjects', authenticate, chapterController.getSubjects);
router.get('/subjects/:id/chapters', authenticate, chapterController.getChaptersBySubject);
router.get('/chapters/:id', authenticate, chapterController.getChapterDetail);

// Admin only
router.post('/subjects/:id/chapters', authenticate, authorize('ADMIN'), chapterController.createChapter);
router.delete('/chapters/:id', authenticate, authorize('ADMIN'), chapterController.deleteChapter);

export default router;
