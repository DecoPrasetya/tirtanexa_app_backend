import { Difficulty } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';
import { getDefaultIRTParams } from './irt.service';

interface CreateQuestionInput {
  chapterId: string;
  content: string;
  explanation?: string;
  difficulty: Difficulty;
  paramA?: number;
  paramB?: number;
  paramC?: number;
  imageUrl?: string;
  options: {
    label: string;
    content: string;
    isCorrect: boolean;
    imageUrl?: string;
  }[];
}

interface UpdateQuestionInput {
  content?: string;
  explanation?: string;
  difficulty?: Difficulty;
  paramA?: number;
  paramB?: number;
  paramC?: number;
  imageUrl?: string;
  isActive?: boolean;
}

interface QuestionFilter {
  chapterId?: string;
  difficulty?: Difficulty;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

/**
 * Create a new question with options
 */
export async function createQuestion(input: CreateQuestionInput) {
  // Verify chapter exists
  const chapter = await prisma.chapter.findUnique({
    where: { id: input.chapterId },
  });

  if (!chapter) {
    throw new ApiError(404, 'Chapter tidak ditemukan.');
  }

  // Validate at least one correct option
  const hasCorrect = input.options.some(o => o.isCorrect);
  if (!hasCorrect) {
    throw new ApiError(400, 'Minimal harus ada satu opsi jawaban yang benar.');
  }

  // Apply default IRT params if not provided
  const defaultParams = getDefaultIRTParams(input.difficulty);

  const question = await prisma.question.create({
    data: {
      chapterId: input.chapterId,
      content: input.content,
      explanation: input.explanation,
      difficulty: input.difficulty,
      paramA: input.paramA ?? defaultParams.paramA,
      paramB: input.paramB ?? defaultParams.paramB,
      paramC: input.paramC ?? defaultParams.paramC,
      imageUrl: input.imageUrl,
      options: {
        create: input.options.map((opt, index) => ({
          label: opt.label,
          content: opt.content,
          isCorrect: opt.isCorrect,
          imageUrl: opt.imageUrl,
          order: index,
        })),
      },
    },
    include: {
      options: { orderBy: { order: 'asc' } },
    },
  });

  return question;
}

/**
 * Update a question
 */
export async function updateQuestion(questionId: string, input: UpdateQuestionInput) {
  const question = await prisma.question.update({
    where: { id: questionId },
    data: input,
    include: {
      options: { orderBy: { order: 'asc' } },
    },
  });

  return question;
}

/**
 * Delete a question (soft delete by setting isActive = false)
 */
export async function deleteQuestion(questionId: string) {
  await prisma.question.update({
    where: { id: questionId },
    data: { isActive: false },
  });
}

/**
 * Get questions with filters and pagination
 */
export async function getQuestions(filter: QuestionFilter) {
  const { chapterId, difficulty, isActive = true, page = 1, limit = 20 } = filter;
  const skip = (page - 1) * limit;

  const where = {
    ...(chapterId && { chapterId }),
    ...(difficulty && { difficulty }),
    isActive,
  };

  const [questions, total] = await Promise.all([
    prisma.question.findMany({
      where,
      include: {
        options: { orderBy: { order: 'asc' } },
        chapter: {
          include: { subject: true },
        },
      },
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.question.count({ where }),
  ]);

  return { questions, total, page, limit };
}

/**
 * Get a single question by ID
 */
export async function getQuestionById(questionId: string) {
  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      options: { orderBy: { order: 'asc' } },
      chapter: {
        include: { subject: true },
      },
    },
  });

  if (!question) {
    throw new ApiError(404, 'Soal tidak ditemukan.');
  }

  return question;
}
