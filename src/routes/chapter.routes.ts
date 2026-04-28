import { Router } from 'express';
import * as chapterController from '../controllers/chapter.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/subjects', authenticate, chapterController.getSubjects);
router.get('/subjects/:id/chapters', authenticate, chapterController.getChaptersBySubject);
router.get('/chapters/:id', authenticate, chapterController.getChapterDetail);

export default router;
