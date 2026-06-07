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

  return result;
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

/**
 * Create a new chapter for a subject (Admin only)
 */
export async function createChapter(subjectId: string, data: { name: string; code: string; description?: string }) {
  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) throw new ApiError(404, 'Subject tidak ditemukan.');

  const existing = await prisma.chapter.findFirst({ where: { code: data.code } });
  if (existing) throw new ApiError(400, `Kode bab '${data.code}' sudah digunakan.`);

  const lastChapter = await prisma.chapter.findFirst({
    where: { subjectId },
    orderBy: { order: 'desc' },
  });

  const order = (lastChapter?.order ?? 0) + 1;

  const chapter = await prisma.chapter.create({
    data: {
      name: data.name,
      code: data.code,
      description: data.description,
      subjectId,
      order,
    },
  });

  return chapter;
}

/**
 * Delete a chapter (Admin only)
 */
export async function deleteChapter(chapterId: string) {
  const chapter = await prisma.chapter.findUnique({ where: { id: chapterId } });
  if (!chapter) throw new ApiError(404, 'Bab tidak ditemukan.');

  // Delete related questions first
  const questions = await prisma.question.findMany({ where: { chapterId } });
  for (const q of questions) {
    await prisma.questionOption.deleteMany({ where: { questionId: q.id } });
    await prisma.examAnswer.deleteMany({ where: { questionId: q.id } });
  }
  await prisma.question.deleteMany({ where: { chapterId } });
  await prisma.chapter.delete({ where: { id: chapterId } });

  return { message: 'Bab berhasil dihapus.' };
}
