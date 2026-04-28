import { Request, Response, NextFunction } from 'express';
import * as questionService from '../services/question.service';
import { successResponse, paginatedResponse } from '../utils/apiResponse';
import { Difficulty } from '@prisma/client';

export async function createQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const question = await questionService.createQuestion(req.body);
    successResponse(res, question, 'Soal berhasil dibuat.', 201);
  } catch (error) {
    next(error);
  }
}

export async function updateQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const question = await questionService.updateQuestion(req.params.id as string, req.body);
    successResponse(res, question, 'Soal berhasil diperbarui.');
  } catch (error) {
    next(error);
  }
}

export async function deleteQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    await questionService.deleteQuestion(req.params.id as string);
    successResponse(res, null, 'Soal berhasil dihapus.');
  } catch (error) {
    next(error);
  }
}

export async function getQuestions(req: Request, res: Response, next: NextFunction) {
  try {
    const filter = {
      chapterId: req.query.chapterId as string | undefined,
      difficulty: req.query.difficulty as Difficulty | undefined,
      isActive: req.query.isActive === 'false' ? false : true,
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 20,
    };

    const { questions, total, page, limit } = await questionService.getQuestions(filter);
    paginatedResponse(res, questions, total, page, limit);
  } catch (error) {
    next(error);
  }
}

export async function getQuestionById(req: Request, res: Response, next: NextFunction) {
  try {
    const question = await questionService.getQuestionById(req.params.id as string);
    successResponse(res, question);
  } catch (error) {
    next(error);
  }
}
