import { Difficulty } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';

/**
 * Get all subjects with chapter count
 */
export async function getAllSubjects(category?: string) {
  const subjects = await prisma.subject.findMany({
    where: category ? { category: category as any } : undefined,
    include: {
      _count: { select: { chapters: true } },
    },
    orderBy: { order: 'asc' },
  });

  return subjects;
}

/**
 * Get chapters for a subject with question statistics
 */
export async function getChaptersBySubject(subjectId: string) {
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
  });

  if (!subject) {
    throw new ApiError(404, 'Subject tidak ditemukan.');
  }

  const chapters = await prisma.chapter.findMany({
    where: { subjectId },
    include: {
      _count: { select: { questions: true } },
      questions: {
        where: { isActive: true },
        select: { difficulty: true },
      },
    },
    orderBy: { order: 'asc' },
  });

  // Transform to include difficulty breakdown
  const result = chapters.map(chapter => {
    const difficultyCount = {
      EASY: 0,
      MEDIUM: 0,
      HARD: 0,
    };

    chapter.questions.forEach(q => {
      difficultyCount[q.difficulty]++;
    });

    const { questions, ...chapterData } = chapter;

    return {
      ...chapterData,
      questionStats: {
        total: chapter._count.questions,
        ...difficultyCount,
      },
    };
  });

  return { subject, chapters: result };
}

/**
 * Get chapter details
 */
export async function getChapterDetail(chapterId: string) {
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: {
      subject: true,
      _count: { select: { questions: true } },
      questions: {
        where: { isActive: true },
        select: { difficulty: true },
      },
    },
  });

  if (!chapter) {
    throw new ApiError(404, 'Chapter tidak ditemukan.');
  }

  const difficultyCount: Record<Difficulty, number> = {
    EASY: 0,
    MEDIUM: 0,
    HARD: 0,
  };

  chapter.questions.forEach(q => {
    difficultyCount[q.difficulty]++;
  });

  const { questions, ...chapterData } = chapter;

  return {
    ...chapterData,
    questionStats: {
      total: chapter._count.questions,
      ...difficultyCount,
    },
  };
}
