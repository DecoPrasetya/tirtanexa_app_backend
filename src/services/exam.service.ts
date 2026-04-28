import { Difficulty, ExamType } from '@prisma/client';
import { prisma } from '../config/database';
import { ApiError } from '../utils/apiResponse';
import { calculateIRTScore } from './irt.service';

interface StartPracticeInput {
  userId: string;
  chapterId: string;
  difficulty?: Difficulty;
  questionCount: number;
}

interface StartTryoutInput {
  userId: string;
  subjectIds?: string[]; // optional: specific subjects, or all UTBK
}

interface SubmitAnswerInput {
  examSessionId: string;
  questionId: string;
  selectedOptionId: string;
  userId: string;
  timeSpent?: number;
}

/**
 * Start a practice exam (per chapter)
 */
export async function startPractice(input: StartPracticeInput) {
  const { userId, chapterId, difficulty, questionCount } = input;

  // Verify chapter
  const chapter = await prisma.chapter.findUnique({
    where: { id: chapterId },
    include: { subject: true },
  });

  if (!chapter) {
    throw new ApiError(404, 'Chapter tidak ditemukan.');
  }

  // Get random questions from the chapter
  const whereClause: any = {
    chapterId,
    isActive: true,
  };

  if (difficulty) {
    whereClause.difficulty = difficulty;
  }

  // Count available questions
  const availableCount = await prisma.question.count({ where: whereClause });

  if (availableCount === 0) {
    throw new ApiError(400, 'Tidak ada soal yang tersedia untuk filter ini.');
  }

  const actualCount = Math.min(questionCount, availableCount);

  // Get random questions using raw query for true randomness
  const questions = await prisma.question.findMany({
    where: whereClause,
    include: {
      options: {
        orderBy: { order: 'asc' },
        select: { id: true, label: true, content: true, imageUrl: true, order: true },
      },
    },
    take: actualCount,
    orderBy: { createdAt: 'asc' },
    // Note: For true random, use raw SQL with ORDER BY RANDOM()
    // This is a simple approach; we shuffle in application layer
  });

  // Shuffle questions
  const shuffled = questions.sort(() => Math.random() - 0.5);

  // Build title
  const diffLabel = difficulty ? ` - ${difficulty}` : '';
  const title = `Latihan: ${chapter.subject.name} - ${chapter.name}${diffLabel}`;

  // Create exam session
  const examSession = await prisma.examSession.create({
    data: {
      userId,
      type: ExamType.PRACTICE,
      title,
      totalQuestions: actualCount,
      timeLimit: actualCount * 120, // 2 minutes per question
    },
  });

  // Create exam answer slots (empty, to be filled)
  await prisma.examAnswer.createMany({
    data: shuffled.map(q => ({
      examSessionId: examSession.id,
      questionId: q.id,
    })),
  });

  return {
    session: examSession,
    questions: shuffled.map(q => ({
      id: q.id,
      content: q.content,
      imageUrl: q.imageUrl,
      difficulty: q.difficulty,
      options: q.options,
    })),
  };
}

/**
 * Start a full UTBK tryout
 */
export async function startTryout(input: StartTryoutInput) {
  const { userId, subjectIds } = input;

  // Get UTBK subjects
  const subjects = await prisma.subject.findMany({
    where: {
      category: 'UTBK',
      ...(subjectIds?.length ? { id: { in: subjectIds } } : {}),
    },
    include: {
      chapters: {
        include: {
          questions: {
            where: { isActive: true },
            include: {
              options: {
                orderBy: { order: 'asc' },
                select: { id: true, label: true, content: true, imageUrl: true, order: true },
              },
            },
          },
        },
      },
    },
    orderBy: { order: 'asc' },
  });

  if (subjects.length === 0) {
    throw new ApiError(400, 'Tidak ada subject UTBK yang tersedia.');
  }

  // Collect questions from each subject proportionally
  const allQuestions: any[] = [];

  for (const subject of subjects) {
    const subjectQuestions: any[] = [];
    for (const chapter of subject.chapters) {
      subjectQuestions.push(...chapter.questions);
    }

    // Take up to 20 questions per subject, shuffled
    const shuffled = subjectQuestions.sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 20);
    allQuestions.push(...selected);
  }

  if (allQuestions.length === 0) {
    throw new ApiError(400, 'Tidak ada soal UTBK yang tersedia.');
  }

  // Shuffle all
  const finalQuestions = allQuestions.sort(() => Math.random() - 0.5);

  // Create exam session
  const examSession = await prisma.examSession.create({
    data: {
      userId,
      type: ExamType.TRYOUT,
      title: `Tryout UTBK - ${new Date().toLocaleDateString('id-ID')}`,
      totalQuestions: finalQuestions.length,
      timeLimit: finalQuestions.length * 90, // 1.5 min per question
    },
  });

  // Create answer slots
  await prisma.examAnswer.createMany({
    data: finalQuestions.map(q => ({
      examSessionId: examSession.id,
      questionId: q.id,
    })),
  });

  return {
    session: examSession,
    questions: finalQuestions.map(q => ({
      id: q.id,
      content: q.content,
      imageUrl: q.imageUrl,
      difficulty: q.difficulty,
      options: q.options,
    })),
  };
}

/**
 * Submit an answer for a question in an exam
 */
export async function submitAnswer(input: SubmitAnswerInput) {
  const { examSessionId, questionId, selectedOptionId, userId, timeSpent } = input;

  // Verify exam session belongs to user and is in progress
  const session = await prisma.examSession.findUnique({
    where: { id: examSessionId },
  });

  if (!session) {
    throw new ApiError(404, 'Sesi ujian tidak ditemukan.');
  }

  if (session.userId !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke sesi ujian ini.');
  }

  if (session.status !== 'IN_PROGRESS') {
    throw new ApiError(400, 'Sesi ujian sudah selesai.');
  }

  // Verify the option and check if correct
  const option = await prisma.questionOption.findUnique({
    where: { id: selectedOptionId },
  });

  if (!option || option.questionId !== questionId) {
    throw new ApiError(400, 'Opsi jawaban tidak valid.');
  }

  // Update the answer
  const answer = await prisma.examAnswer.update({
    where: {
      examSessionId_questionId: {
        examSessionId,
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

  return {
    isCorrect: option.isCorrect,
    answerId: answer.id,
  };
}

/**
 * Finish an exam and calculate IRT score
 */
export async function finishExam(examSessionId: string, userId: string) {
  // Get exam session with answers and question params
  const session = await prisma.examSession.findUnique({
    where: { id: examSessionId },
    include: {
      answers: {
        include: {
          question: true,
        },
      },
    },
  });

  if (!session) {
    throw new ApiError(404, 'Sesi ujian tidak ditemukan.');
  }

  if (session.userId !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke sesi ujian ini.');
  }

  if (session.status === 'COMPLETED') {
    throw new ApiError(400, 'Sesi ujian sudah diselesaikan sebelumnya.');
  }

  // Prepare data for IRT calculation
  const responses = session.answers
    .filter(a => a.selectedOptionId !== null)
    .map(a => ({
      questionId: a.questionId,
      isCorrect: a.isCorrect === true,
    }));

  const items = session.answers.map(a => ({
    id: a.questionId,
    paramA: a.question.paramA,
    paramB: a.question.paramB,
    paramC: a.question.paramC,
  }));

  // Calculate IRT score
  const irtResult = calculateIRTScore(responses, items);

  // Update exam session
  const correctCount = responses.filter(r => r.isCorrect).length;

  const updatedSession = await prisma.examSession.update({
    where: { id: examSessionId },
    data: {
      status: 'COMPLETED',
      correctAnswers: correctCount,
      rawScore: irtResult.details.rawPercentage,
      irtTheta: irtResult.theta,
      irtScore: irtResult.scaledScore,
      finishedAt: new Date(),
    },
  });

  return {
    session: updatedSession,
    scoring: irtResult,
  };
}

/**
 * Get exam details with questions and answers
 */
export async function getExamDetail(examSessionId: string, userId: string) {
  const session = await prisma.examSession.findUnique({
    where: { id: examSessionId },
    include: {
      answers: {
        include: {
          question: {
            include: {
              options: { orderBy: { order: 'asc' } },
            },
          },
        },
      },
    },
  });

  if (!session) {
    throw new ApiError(404, 'Sesi ujian tidak ditemukan.');
  }

  if (session.userId !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke sesi ujian ini.');
  }

  // If exam is in progress, hide correct answers
  const isCompleted = session.status === 'COMPLETED';

  const questions = session.answers.map(answer => ({
    questionId: answer.questionId,
    content: answer.question.content,
    imageUrl: answer.question.imageUrl,
    difficulty: answer.question.difficulty,
    selectedOptionId: answer.selectedOptionId,
    isCorrect: isCompleted ? answer.isCorrect : undefined,
    explanation: isCompleted ? answer.question.explanation : undefined,
    options: answer.question.options.map(opt => ({
      id: opt.id,
      label: opt.label,
      content: opt.content,
      imageUrl: opt.imageUrl,
      isCorrect: isCompleted ? opt.isCorrect : undefined,
    })),
  }));

  return {
    session: {
      id: session.id,
      type: session.type,
      title: session.title,
      status: session.status,
      totalQuestions: session.totalQuestions,
      correctAnswers: isCompleted ? session.correctAnswers : undefined,
      irtScore: isCompleted ? session.irtScore : undefined,
      irtTheta: isCompleted ? session.irtTheta : undefined,
      rawScore: isCompleted ? session.rawScore : undefined,
      timeLimit: session.timeLimit,
      startedAt: session.startedAt,
      finishedAt: session.finishedAt,
    },
    questions,
  };
}

/**
 * Get exam history for a user
 */
export async function getExamHistory(userId: string, page: number = 1, limit: number = 10) {
  const skip = (page - 1) * limit;

  const [sessions, total] = await Promise.all([
    prisma.examSession.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        type: true,
        title: true,
        status: true,
        totalQuestions: true,
        correctAnswers: true,
        irtScore: true,
        rawScore: true,
        startedAt: true,
        finishedAt: true,
      },
    }),
    prisma.examSession.count({ where: { userId } }),
  ]);

  return { sessions, total, page, limit };
}
