import { z } from 'zod';

export const createQuestionSchema = z.object({
  chapterId: z.string().uuid('Chapter ID tidak valid'),
  content: z.string().min(10, 'Konten soal minimal 10 karakter'),
  explanation: z.string().optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  paramA: z.number().min(0.1).max(3.0).optional(),
  paramB: z.number().min(-4).max(4).optional(),
  paramC: z.number().min(0).max(0.5).optional(),
  imageUrl: z.string().url().optional(),
  options: z.array(z.object({
    label: z.string().min(1),
    content: z.string().min(1),
    isCorrect: z.boolean(),
    imageUrl: z.string().url().optional(),
  })).min(2, 'Minimal 2 opsi jawaban').max(5, 'Maksimal 5 opsi jawaban'),
});

export const updateQuestionSchema = z.object({
  content: z.string().min(10).optional(),
  explanation: z.string().optional(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  paramA: z.number().min(0.1).max(3.0).optional(),
  paramB: z.number().min(-4).max(4).optional(),
  paramC: z.number().min(0).max(0.5).optional(),
  imageUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
});
