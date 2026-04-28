import { z } from 'zod';

export const startPracticeSchema = z.object({
  chapterId: z.string().uuid('Chapter ID tidak valid'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  questionCount: z.number().int().min(1).max(100).default(10),
});

export const startTryoutSchema = z.object({
  subjectIds: z.array(z.string().uuid()).optional(),
});

export const submitAnswerSchema = z.object({
  questionId: z.string().uuid('Question ID tidak valid'),
  selectedOptionId: z.string().uuid('Option ID tidak valid'),
  timeSpent: z.number().int().min(0).optional(),
});
