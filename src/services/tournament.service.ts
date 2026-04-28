import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';
import { triggerTournamentEvent } from '../pusher/pusher';
import { calculateIRTScore } from './irt.service';

interface CreateTournamentInput {
  title: string;
  description?: string;
  hostUserId: string;
  chapterIds: string[];
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  questionCount: number;
  timeLimit: number; // seconds
  maxParticipants?: number;
}

/**
 * Generate a unique tournament code (e.g. "TRN-A1B2C3")
 */
function generateCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'TRN-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Create a new tournament
 */
export async function createTournament(input: CreateTournamentInput) {
  const { title, description, hostUserId, chapterIds, difficulty, questionCount, timeLimit, maxParticipants } = input;

  // Get questions from specified chapters
  const whereClause: any = {
    chapterId: { in: chapterIds },
    isActive: true,
  };

  if (difficulty) {
    whereClause.difficulty = difficulty;
  }

  const questions = await prisma.question.findMany({
    where: whereClause,
    select: { id: true },
  });

  if (questions.length === 0) {
    throw new ApiError(400, 'Tidak ada soal yang tersedia untuk turnamen ini.');
  }

  const actualCount = Math.min(questionCount, questions.length);
  const shuffled = questions.sort(() => Math.random() - 0.5).slice(0, actualCount);

  // Generate unique code
  let code = generateCode();
  let attempts = 0;
  while (await prisma.tournament.findUnique({ where: { code } })) {
    code = generateCode();
    attempts++;
    if (attempts > 10) throw new ApiError(500, 'Gagal generate kode turnamen.');
  }

  // Create tournament with questions
  const tournament = await prisma.tournament.create({
    data: {
      title,
      description,
      hostUserId,
      code,
      timeLimit,
      maxParticipants: maxParticipants || 50,
      questions: {
        create: shuffled.map((q, index) => ({
          questionId: q.id,
          order: index + 1,
        })),
      },
      // Auto-add host as participant
      participants: {
        create: {
          userId: hostUserId,
        },
      },
    },
    include: {
      questions: { include: { question: true } },
      participants: { include: { user: { select: { id: true, fullName: true, avatarUrl: true } } } },
      _count: { select: { participants: true, questions: true } },
    },
  });

  return tournament;
}

/**
 * Join a tournament by code
 */
export async function joinTournament(code: string, userId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { code },
    include: {
      _count: { select: { participants: true } },
    },
  });

  if (!tournament) {
    throw new ApiError(404, 'Turnamen tidak ditemukan. Periksa kode yang dimasukkan.');
  }

  if (tournament.status !== 'WAITING') {
    throw new ApiError(400, 'Turnamen sudah dimulai atau sudah selesai.');
  }

  if (tournament._count.participants >= tournament.maxParticipants) {
    throw new ApiError(400, 'Turnamen sudah penuh.');
  }

  // Check if already joined
  const existing = await prisma.tournamentParticipant.findUnique({
    where: { tournamentId_userId: { tournamentId: tournament.id, userId } },
  });

  if (existing) {
    throw new ApiError(409, 'Anda sudah bergabung di turnamen ini.');
  }

  // Add participant
  const participant = await prisma.tournamentParticipant.create({
    data: {
      tournamentId: tournament.id,
      userId,
    },
    include: {
      user: { select: { id: true, fullName: true, avatarUrl: true } },
    },
  });

  // Broadcast to other participants via Pusher
  await triggerTournamentEvent(tournament.id, 'participant-joined', {
    participant: {
      userId: participant.user.id,
      fullName: participant.user.fullName,
      avatarUrl: participant.user.avatarUrl,
    },
    totalParticipants: tournament._count.participants + 1,
  });

  return { tournament, participant };
}

/**
 * Start a tournament (host only)
 */
export async function startTournament(tournamentId: string, hostUserId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      questions: {
        include: {
          question: {
            include: {
              options: {
                orderBy: { order: 'asc' },
                select: { id: true, label: true, content: true, imageUrl: true, order: true },
              },
            },
          },
        },
        orderBy: { order: 'asc' },
      },
      participants: {
        include: { user: { select: { id: true, fullName: true } } },
      },
    },
  });

  if (!tournament) {
    throw new ApiError(404, 'Turnamen tidak ditemukan.');
  }

  if (tournament.hostUserId !== hostUserId) {
    throw new ApiError(403, 'Hanya host yang dapat memulai turnamen.');
  }

  if (tournament.status !== 'WAITING') {
    throw new ApiError(400, 'Turnamen sudah dimulai.');
  }

  // Update status
  const now = new Date();
  const endAt = new Date(now.getTime() + tournament.timeLimit * 1000);

  await prisma.tournament.update({
    where: { id: tournamentId },
    data: {
      status: 'IN_PROGRESS',
      startAt: now,
      endAt,
    },
  });

  // Create exam sessions for all participants
  for (const participant of tournament.participants) {
    const examSession = await prisma.examSession.create({
      data: {
        userId: participant.userId,
        type: 'TOURNAMENT',
        title: `Turnamen: ${tournament.title}`,
        totalQuestions: tournament.questions.length,
        timeLimit: tournament.timeLimit,
      },
    });

    // Create answer slots
    await prisma.examAnswer.createMany({
      data: tournament.questions.map(tq => ({
        examSessionId: examSession.id,
        questionId: tq.questionId,
      })),
    });
  }

  // Prepare questions for broadcast (hide correct answers)
  const questions = tournament.questions.map(tq => ({
    id: tq.question.id,
    order: tq.order,
    content: tq.question.content,
    imageUrl: tq.question.imageUrl,
    options: tq.question.options,
  }));

  // Broadcast start event via Pusher
  await triggerTournamentEvent(tournamentId, 'tournament-started', {
    tournamentId,
    startAt: now.toISOString(),
    endAt: endAt.toISOString(),
    timeLimit: tournament.timeLimit,
    questions,
  });

  return { startAt: now, endAt, questionCount: questions.length };
}

/**
 * Submit tournament answer + broadcast score update
 */
export async function submitTournamentAnswer(
  tournamentId: string,
  userId: string,
  questionId: string,
  selectedOptionId: string,
  timeSpent?: number
) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });

  if (!tournament || tournament.status !== 'IN_PROGRESS') {
    throw new ApiError(400, 'Turnamen tidak sedang berlangsung.');
  }

  // Find the user's exam session for this tournament
  const examSession = await prisma.examSession.findFirst({
    where: {
      userId,
      type: 'TOURNAMENT',
      title: `Turnamen: ${tournament.title}`,
      status: 'IN_PROGRESS',
    },
  });

  if (!examSession) {
    throw new ApiError(404, 'Sesi ujian turnamen tidak ditemukan.');
  }

  // Verify option
  const option = await prisma.questionOption.findUnique({
    where: { id: selectedOptionId },
  });

  if (!option || option.questionId !== questionId) {
    throw new ApiError(400, 'Opsi jawaban tidak valid.');
  }

  // Update answer
  await prisma.examAnswer.update({
    where: {
      examSessionId_questionId: {
        examSessionId: examSession.id,
        questionId,
      },
    },
    data: {
      selectedOptionId,
      isCorrect: option.isCorrect,
      answeredAt: new Date(),
      timeSpent,
    },
  });

  // Calculate current score
  const answers = await prisma.examAnswer.findMany({
    where: { examSessionId: examSession.id },
  });

  const answered = answers.filter(a => a.selectedOptionId !== null).length;
  const correct = answers.filter(a => a.isCorrect === true).length;

  // Update participant score
  await prisma.tournamentParticipant.update({
    where: { tournamentId_userId: { tournamentId, userId } },
    data: { score: correct },
  });

  // Broadcast score update
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { fullName: true },
  });

  await triggerTournamentEvent(tournamentId, 'score-updated', {
    userId,
    fullName: user?.fullName,
    answered,
    correct,
    total: tournament.timeLimit,
  });

  return { isCorrect: option.isCorrect, answered, correct };
}

/**
 * Finish tournament and calculate final rankings
 */
export async function finishTournament(tournamentId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      participants: {
        include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
      },
      questions: {
        include: { question: true },
      },
    },
  });

  if (!tournament) {
    throw new ApiError(404, 'Turnamen tidak ditemukan.');
  }

  // Calculate IRT scores for each participant
  const results: any[] = [];

  for (const participant of tournament.participants) {
    // Find their exam session
    const examSession = await prisma.examSession.findFirst({
      where: {
        userId: participant.userId,
        type: 'TOURNAMENT',
        title: `Turnamen: ${tournament.title}`,
      },
      include: { answers: true },
    });

    if (examSession) {
      const responses = examSession.answers
        .filter(a => a.selectedOptionId !== null)
        .map(a => ({
          questionId: a.questionId,
          isCorrect: a.isCorrect === true,
        }));

      const items = tournament.questions.map(tq => ({
        id: tq.questionId,
        paramA: tq.question.paramA,
        paramB: tq.question.paramB,
        paramC: tq.question.paramC,
      }));

      const irtResult = calculateIRTScore(responses, items);

      // Update exam session
      await prisma.examSession.update({
        where: { id: examSession.id },
        data: {
          status: 'COMPLETED',
          correctAnswers: irtResult.details.correctAnswers,
          rawScore: irtResult.details.rawPercentage,
          irtTheta: irtResult.theta,
          irtScore: irtResult.scaledScore,
          finishedAt: new Date(),
        },
      });

      results.push({
        userId: participant.userId,
        fullName: participant.user.fullName,
        avatarUrl: participant.user.avatarUrl,
        irtScore: irtResult.scaledScore,
        theta: irtResult.theta,
        correct: irtResult.details.correctAnswers,
        total: irtResult.details.totalQuestions,
      });
    }
  }

  // Sort by IRT score and assign ranks
  results.sort((a, b) => b.irtScore - a.irtScore);

  for (let i = 0; i < results.length; i++) {
    results[i].rank = i + 1;

    await prisma.tournamentParticipant.update({
      where: {
        tournamentId_userId: { tournamentId, userId: results[i].userId },
      },
      data: {
        score: results[i].irtScore,
        rank: i + 1,
        completedAt: new Date(),
      },
    });
  }

  // Update tournament status
  await prisma.tournament.update({
    where: { id: tournamentId },
    data: {
      status: 'FINISHED',
      endAt: new Date(),
    },
  });

  // Broadcast final results
  await triggerTournamentEvent(tournamentId, 'tournament-finished', {
    leaderboard: results,
  });

  return results;
}

/**
 * Get tournament details
 */
export async function getTournamentDetail(tournamentId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      participants: {
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true } },
        },
        orderBy: { score: 'desc' },
      },
      _count: { select: { questions: true, participants: true } },
    },
  });

  if (!tournament) {
    throw new ApiError(404, 'Turnamen tidak ditemukan.');
  }

  return tournament;
}

/**
 * Get tournament leaderboard
 */
export async function getLeaderboard(tournamentId: string) {
  const participants = await prisma.tournamentParticipant.findMany({
    where: { tournamentId },
    include: {
      user: { select: { id: true, fullName: true, avatarUrl: true } },
    },
    orderBy: { score: 'desc' },
  });

  return participants.map((p, index) => ({
    rank: p.rank || index + 1,
    userId: p.userId,
    fullName: p.user.fullName,
    avatarUrl: p.user.avatarUrl,
    score: p.score,
    completedAt: p.completedAt,
  }));
}
