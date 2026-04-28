import { Request, Response, NextFunction } from 'express';
import * as tournamentService from '../services/tournament.service';
import { successResponse } from '../utils/apiResponse';

export async function createTournament(req: Request, res: Response, next: NextFunction) {
  try {
    const tournament = await tournamentService.createTournament({
      hostUserId: req.user!.id,
      ...req.body,
    });
    successResponse(res, tournament, 'Turnamen berhasil dibuat.', 201);
  } catch (error) {
    next(error);
  }
}

export async function joinTournament(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await tournamentService.joinTournament(req.body.code, req.user!.id);
    successResponse(res, result, 'Berhasil bergabung ke turnamen.');
  } catch (error) {
    next(error);
  }
}

export async function getTournamentDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const tournament = await tournamentService.getTournamentDetail(req.params.id as string);
    successResponse(res, tournament);
  } catch (error) {
    next(error);
  }
}

export async function startTournament(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await tournamentService.startTournament(req.params.id as string, req.user!.id);
    successResponse(res, result, 'Turnamen dimulai!');
  } catch (error) {
    next(error);
  }
}

export async function submitAnswer(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await tournamentService.submitTournamentAnswer(
      req.params.id as string,
      req.user!.id,
      req.body.questionId,
      req.body.selectedOptionId,
      req.body.timeSpent
    );
    successResponse(res, result, 'Jawaban tersimpan.');
  } catch (error) {
    next(error);
  }
}

export async function finishTournament(req: Request, res: Response, next: NextFunction) {
  try {
    const results = await tournamentService.finishTournament(req.params.id as string);
    successResponse(res, results, 'Turnamen selesai. Leaderboard final tersedia.');
  } catch (error) {
    next(error);
  }
}

export async function getLeaderboard(req: Request, res: Response, next: NextFunction) {
  try {
    const leaderboard = await tournamentService.getLeaderboard(req.params.id as string);
    successResponse(res, leaderboard);
  } catch (error) {
    next(error);
  }
}
