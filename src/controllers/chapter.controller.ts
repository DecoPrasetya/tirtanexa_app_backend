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

export async function createChapter(req: Request, res: Response, next: NextFunction) {
  try {
    const subjectId = req.params.id as string;
    const { name, code, description } = req.body;
    const chapter = await chapterService.createChapter(subjectId, { name, code, description });
    successResponse(res, chapter, 'Bab berhasil dibuat.', 201);
  } catch (error) {
    next(error);
  }
}

export async function deleteChapter(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await chapterService.deleteChapter(req.params.id as string);
    successResponse(res, result);
  } catch (error) {
    next(error);
  }
}
