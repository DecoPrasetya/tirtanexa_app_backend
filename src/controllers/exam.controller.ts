import { Request, Response, NextFunction } from 'express';
import * as examService from '../services/exam.service';
import { successResponse, paginatedResponse } from '../utils/apiResponse';

export async function startPractice(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await examService.startPractice({
      userId: req.user!.id,
      ...req.body,
    });
    successResponse(res, result, 'Latihan dimulai.', 201);
  } catch (error) {
    next(error);
  }
}

export async function startTryout(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await examService.startTryout({
      userId: req.user!.id,
      ...req.body,
    });
    successResponse(res, result, 'Tryout UTBK dimulai.', 201);
  } catch (error) {
    next(error);
  }
}

export async function getExamDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await examService.getExamDetail(req.params.id as string, req.user!.id);
    successResponse(res, result);
  } catch (error) {
    next(error);
  }
}

export async function submitAnswer(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await examService.submitAnswer({
      examSessionId: req.params.id as string,
      userId: req.user!.id,
      ...req.body,
    });
    successResponse(res, result, 'Jawaban tersimpan.');
  } catch (error) {
    next(error);
  }
}

export async function finishExam(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await examService.finishExam(req.params.id as string, req.user!.id);
    successResponse(res, result, 'Ujian selesai. Skor IRT berhasil dihitung.');
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const { sessions, total } = await examService.getExamHistory(req.user!.id, page, limit);
    paginatedResponse(res, sessions, total, page, limit);
  } catch (error) {
    next(error);
  }
}
