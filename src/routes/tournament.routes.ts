import { Router } from 'express';
import * as tournamentController from '../controllers/tournament.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createTournamentSchema,
  joinTournamentSchema,
  submitTournamentAnswerSchema,
} from '../validators/tournament.validator';

const router = Router();

// All tournament routes require authentication
router.use(authenticate);

router.post('/', validate(createTournamentSchema), tournamentController.createTournament);
router.post('/join', validate(joinTournamentSchema), tournamentController.joinTournament);
router.get('/:id', tournamentController.getTournamentDetail);
router.post('/:id/start', tournamentController.startTournament);
router.post('/:id/answer', validate(submitTournamentAnswerSchema), tournamentController.submitAnswer);
router.post('/:id/finish', tournamentController.finishTournament);
router.get('/:id/leaderboard', tournamentController.getLeaderboard);

export default router;
