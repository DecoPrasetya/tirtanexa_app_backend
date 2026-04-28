import { z } from 'zod';

export const createTournamentSchema = z.object({
  title: z.string().min(3, 'Judul minimal 3 karakter').max(200),
  description: z.string().max(500).optional(),
  chapterIds: z.array(z.string().uuid()).min(1, 'Pilih minimal 1 bab'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
  questionCount: z.number().int().min(5).max(100).default(20),
  timeLimit: z.number().int().min(60).max(7200).default(1800), // 1min - 2hr
  maxParticipants: z.number().int().min(2).max(200).default(50),
});

export const joinTournamentSchema = z.object({
  code: z.string().min(1, 'Kode turnamen wajib diisi'),
});

export const submitTournamentAnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid(),
  timeSpent: z.number().int().min(0).optional(),
});
