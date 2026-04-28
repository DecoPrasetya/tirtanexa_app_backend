import { Request, Response, NextFunction } from 'express';
import * as chapterService from '../services/chapter.service';
import { successResponse } from '../utils/apiResponse';

export async function getSubjects(req: Request, res: Response, next: NextFunction) {
  try {
    const category = req.query.category as string | undefined;
    const subjects = await chapterService.getAllSubjects(category);
    successResponse(res, subjects);
  } catch (error) {
    next(error);
  }
}

export async function getChaptersBySubject(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await chapterService.getChaptersBySubject(req.params.id as string);
    successResponse(res, result);
  } catch (error) {
    next(error);
  }
}

export async function getChapterDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const chapter = await chapterService.getChapterDetail(req.params.id as string);
    successResponse(res, chapter);
  } catch (error) {
    next(error);
  }
}
