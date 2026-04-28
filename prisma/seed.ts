import { PrismaClient, Difficulty, Category } from '@prisma/client';

const prisma = new PrismaClient();

// ============ UTBK SUBJECTS ============
const utbkSubjects = [
  {
    name: 'Penalaran Umum',
    code: 'PU',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan penalaran, berpikir logis, dan analitis',
    order: 1,
    chapters: [
      { name: 'Penalaran Logis', code: 'PU-LOG', order: 1 },
      { name: 'Penalaran Analitis', code: 'PU-ANA', order: 2 },
      { name: 'Silogisme', code: 'PU-SIL', order: 3 },
      { name: 'Penalaran Induktif & Deduktif', code: 'PU-IND', order: 4 },
    ],
  },
  {
    name: 'Pengetahuan & Pemahaman Umum',
    code: 'PPU',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan memahami teks dan pengetahuan umum',
    order: 2,
    chapters: [
      { name: 'Pemahaman Bacaan', code: 'PPU-BAC', order: 1 },
      { name: 'Padanan Kata & Lawan Kata', code: 'PPU-PAD', order: 2 },
      { name: 'Pengetahuan Kebahasaan', code: 'PPU-KEB', order: 3 },
    ],
  },
  {
    name: 'Pemahaman Bacaan & Menulis',
    code: 'PBM',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan memahami dan menganalisis teks',
    order: 3,
    chapters: [
      { name: 'Ide Pokok & Gagasan Utama', code: 'PBM-IDE', order: 1 },
      { name: 'Simpulan & Inferensi', code: 'PBM-SIM', order: 2 },
      { name: 'Kalimat Efektif', code: 'PBM-EFE', order: 3 },
      { name: 'Ejaan & Tanda Baca', code: 'PBM-EJA', order: 4 },
    ],
  },
  {
    name: 'Pengetahuan Kuantitatif',
    code: 'PK',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan matematika dasar dan kuantitatif',
    order: 4,
    chapters: [
      { name: 'Aritmatika & Bilangan', code: 'PK-ARI', order: 1 },
      { name: 'Aljabar', code: 'PK-ALJ', order: 2 },
      { name: 'Geometri & Pengukuran', code: 'PK-GEO', order: 3 },
      { name: 'Statistika & Peluang', code: 'PK-STA', order: 4 },
    ],
  },
  {
    name: 'Literasi Bahasa Indonesia',
    code: 'LBI',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan literasi dalam Bahasa Indonesia',
    order: 5,
    chapters: [
      { name: 'Pemahaman Isi Teks', code: 'LBI-ISI', order: 1 },
      { name: 'Analisis Argumentasi', code: 'LBI-ARG', order: 2 },
      { name: 'Evaluasi & Refleksi Teks', code: 'LBI-EVA', order: 3 },
    ],
  },
  {
    name: 'Literasi Bahasa Inggris',
    code: 'LBE',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan literasi dalam Bahasa Inggris',
    order: 6,
    chapters: [
      { name: 'Reading Comprehension', code: 'LBE-REA', order: 1 },
      { name: 'Vocabulary in Context', code: 'LBE-VOC', order: 2 },
      { name: 'Inference & Main Idea', code: 'LBE-INF', order: 3 },
    ],
  },
  {
    name: 'Penalaran Matematika',
    code: 'PM',
    category: 'UTBK' as Category,
    description: 'Mengukur kemampuan penalaran dan pemecahan masalah matematika',
    order: 7,
    chapters: [
      { name: 'Bilangan & Operasinya', code: 'PM-BIL', order: 1 },
      { name: 'Aljabar & Fungsi', code: 'PM-ALJ', order: 2 },
      { name: 'Geometri & Trigonometri', code: 'PM-GEO', order: 3 },
      { name: 'Statistika & Probabilitas', code: 'PM-STA', order: 4 },
      { name: 'Barisan & Deret', code: 'PM-BAR', order: 5 },
    ],
  },
];

// ============ DUMMY QUESTIONS GENERATOR ============
interface DummyQuestion {
  content: string;
  explanation: string;
  difficulty: Difficulty;
  options: { label: string; content: string; isCorrect: boolean }[];
}

function generateDummyQuestions(chapterCode: string): DummyQuestion[] {
  const questionSets: Record<string, DummyQuestion[]> = {
    'PM-BIL': [
      {
        content: 'Jika x = 2 + √3, maka nilai x² - 4x + 1 adalah...',
        explanation: 'x = 2 + √3, maka x - 2 = √3. (x-2)² = 3, x² - 4x + 4 = 3, x² - 4x + 1 = 0.',
        difficulty: 'MEDIUM',
        options: [
          { label: 'A', content: '0', isCorrect: true },
          { label: 'B', content: '1', isCorrect: false },
          { label: 'C', content: '2', isCorrect: false },
          { label: 'D', content: '3', isCorrect: false },
          { label: 'E', content: '-1', isCorrect: false },
        ],
      },
      {
        content: 'Nilai dari 2⁵ × 4² ÷ 8³ adalah...',
        explanation: '2⁵ × 4² ÷ 8³ = 2⁵ × 2⁴ ÷ 2⁹ = 2⁹ ÷ 2⁹ = 2⁰ = 1',
        difficulty: 'EASY',
        options: [
          { label: 'A', content: '1', isCorrect: true },
          { label: 'B', content: '2', isCorrect: false },
          { label: 'C', content: '4', isCorrect: false },
          { label: 'D', content: '8', isCorrect: false },
          { label: 'E', content: '16', isCorrect: false },
        ],
      },
      {
        content: 'Jika log₂(x) + log₂(x-2) = 3, maka nilai x adalah...',
        explanation: 'log₂(x(x-2)) = 3 → x(x-2) = 8 → x²-2x-8 = 0 → (x-4)(x+2) = 0. Karena x > 2, maka x = 4.',
        difficulty: 'HARD',
        options: [
          { label: 'A', content: '2', isCorrect: false },
          { label: 'B', content: '3', isCorrect: false },
          { label: 'C', content: '4', isCorrect: true },
          { label: 'D', content: '5', isCorrect: false },
          { label: 'E', content: '6', isCorrect: false },
        ],
      },
    ],
    'PM-ALJ': [
      {
        content: 'Jika f(x) = 2x + 3 dan g(x) = x² - 1, maka (f ∘ g)(2) = ...',
        explanation: 'g(2) = 4 - 1 = 3. f(g(2)) = f(3) = 2(3) + 3 = 9.',
        difficulty: 'MEDIUM',
        options: [
          { label: 'A', content: '7', isCorrect: false },
          { label: 'B', content: '9', isCorrect: true },
          { label: 'C', content: '11', isCorrect: false },
          { label: 'D', content: '13', isCorrect: false },
          { label: 'E', content: '15', isCorrect: false },
        ],
      },
      {
        content: 'Himpunan penyelesaian dari |2x - 3| < 5 adalah...',
        explanation: '-5 < 2x - 3 < 5 → -2 < 2x < 8 → -1 < x < 4.',
        difficulty: 'EASY',
        options: [
          { label: 'A', content: '-1 < x < 4', isCorrect: true },
          { label: 'B', content: '-4 < x < 1', isCorrect: false },
          { label: 'C', content: '0 < x < 4', isCorrect: false },
          { label: 'D', content: '-1 < x < 3', isCorrect: false },
          { label: 'E', content: '-2 < x < 5', isCorrect: false },
        ],
      },
      {
        content: 'Akar-akar persamaan x² - 5x + 6 = 0 adalah p dan q. Nilai p² + q² = ...',
        explanation: 'p + q = 5, pq = 6. p² + q² = (p+q)² - 2pq = 25 - 12 = 13.',
        difficulty: 'MEDIUM',
        options: [
          { label: 'A', content: '11', isCorrect: false },
          { label: 'B', content: '13', isCorrect: true },
          { label: 'C', content: '15', isCorrect: false },
          { label: 'D', content: '17', isCorrect: false },
          { label: 'E', content: '19', isCorrect: false },
        ],
      },
    ],
    'PU-LOG': [
      {
        content: 'Semua dokter adalah sarjana. Sebagian sarjana adalah peneliti. Kesimpulan yang PASTI benar adalah...',
        explanation: 'Dari premis: Semua dokter ⊂ sarjana, sebagian sarjana ∩ peneliti. Tidak bisa disimpulkan semua/sebagian dokter adalah peneliti.',
        difficulty: 'MEDIUM',
        options: [
          { label: 'A', content: 'Semua dokter adalah peneliti', isCorrect: false },
          { label: 'B', content: 'Sebagian peneliti adalah dokter', isCorrect: false },
          { label: 'C', content: 'Semua peneliti adalah sarjana', isCorrect: false },
          { label: 'D', content: 'Sebagian sarjana bukan peneliti', isCorrect: true },
          { label: 'E', content: 'Tidak ada dokter yang bukan sarjana', isCorrect: false },
        ],
      },
      {
        content: 'Jika hujan turun, maka jalanan basah. Jalanan tidak basah. Kesimpulannya adalah...',
        explanation: 'Modus Tollens: P → Q, ¬Q, maka ¬P. Hujan tidak turun.',
        difficulty: 'EASY',
        options: [
          { label: 'A', content: 'Hujan turun', isCorrect: false },
          { label: 'B', content: 'Hujan tidak turun', isCorrect: true },
          { label: 'C', content: 'Jalanan basah', isCorrect: false },
          { label: 'D', content: 'Mungkin hujan turun', isCorrect: false },
          { label: 'E', content: 'Tidak dapat disimpulkan', isCorrect: false },
        ],
      },
    ],
    'LBE-REA': [
      {
        content: 'Read the passage: "The discovery of penicillin by Alexander Fleming in 1928 was largely accidental. Fleming noticed that a mold had contaminated one of his bacterial cultures and was killing the bacteria around it." What can be inferred from this passage?',
        explanation: 'The passage states the discovery was "largely accidental" and describes Fleming noticing contamination, implying serendipity played a key role.',
        difficulty: 'MEDIUM',
        options: [
          { label: 'A', content: 'Fleming was looking for an antibiotic', isCorrect: false },
          { label: 'B', content: 'The discovery was a result of chance observation', isCorrect: true },
          { label: 'C', content: 'Mold always kills bacteria', isCorrect: false },
          { label: 'D', content: 'Fleming immediately understood the significance', isCorrect: false },
          { label: 'E', content: 'Penicillin was discovered in a hospital', isCorrect: false },
        ],
      },
      {
        content: '"The company\'s profits have been declining steadily over the past five quarters." The word "steadily" in this context most nearly means...',
        explanation: 'Steadily means consistently, at a constant rate without interruption.',
        difficulty: 'EASY',
        options: [
          { label: 'A', content: 'Rapidly', isCorrect: false },
          { label: 'B', content: 'Occasionally', isCorrect: false },
          { label: 'C', content: 'Consistently', isCorrect: true },
          { label: 'D', content: 'Suddenly', isCorrect: false },
          { label: 'E', content: 'Marginally', isCorrect: false },
        ],
      },
    ],
  };

  // Return specific questions if available, or generate generic ones
  if (questionSets[chapterCode]) {
    return questionSets[chapterCode];
  }

  // Generic fallback questions
  return [
    {
      content: `[${chapterCode}] Contoh soal 1: Manakah pernyataan berikut yang paling tepat?`,
      explanation: 'Pembahasan: Jawaban yang benar adalah opsi A berdasarkan konsep dasar materi ini.',
      difficulty: 'EASY' as Difficulty,
      options: [
        { label: 'A', content: 'Pernyataan pertama yang benar', isCorrect: true },
        { label: 'B', content: 'Pernyataan kedua', isCorrect: false },
        { label: 'C', content: 'Pernyataan ketiga', isCorrect: false },
        { label: 'D', content: 'Pernyataan keempat', isCorrect: false },
        { label: 'E', content: 'Pernyataan kelima', isCorrect: false },
      ],
    },
    {
      content: `[${chapterCode}] Contoh soal 2: Tentukan jawaban yang paling tepat dari pernyataan berikut.`,
      explanation: 'Pembahasan: Jawaban yang benar adalah opsi C.',
      difficulty: 'MEDIUM' as Difficulty,
      options: [
        { label: 'A', content: 'Opsi A', isCorrect: false },
        { label: 'B', content: 'Opsi B', isCorrect: false },
        { label: 'C', content: 'Opsi C (benar)', isCorrect: true },
        { label: 'D', content: 'Opsi D', isCorrect: false },
        { label: 'E', content: 'Opsi E', isCorrect: false },
      ],
    },
    {
      content: `[${chapterCode}] Contoh soal 3: Analisis pernyataan berikut dan pilih jawaban terbaik.`,
      explanation: 'Pembahasan: Jawaban yang benar adalah opsi B.',
      difficulty: 'HARD' as Difficulty,
      options: [
        { label: 'A', content: 'Opsi A', isCorrect: false },
        { label: 'B', content: 'Opsi B (benar)', isCorrect: true },
        { label: 'C', content: 'Opsi C', isCorrect: false },
        { label: 'D', content: 'Opsi D', isCorrect: false },
        { label: 'E', content: 'Opsi E', isCorrect: false },
      ],
    },
  ];
}

// ============ IRT PARAM DEFAULTS ============
function getIRTParams(difficulty: Difficulty) {
  switch (difficulty) {
    case 'EASY':
      return { paramA: 1.0, paramB: -1.5, paramC: 0.2 };
    case 'MEDIUM':
      return { paramA: 1.2, paramB: 0.0, paramC: 0.2 };
    case 'HARD':
      return { paramA: 1.5, paramB: 1.5, paramC: 0.2 };
  }
}

// ============ MAIN SEED FUNCTION ============
async function main() {
  console.log('🌱 Seeding database...\n');

  // Clean existing data
  console.log('🧹 Cleaning existing data...');
  await prisma.examAnswer.deleteMany();
  await prisma.examSession.deleteMany();
  await prisma.tournamentQuestion.deleteMany();
  await prisma.tournamentParticipant.deleteMany();
  await prisma.tournament.deleteMany();
  await prisma.questionOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.chapter.deleteMany();
  await prisma.subject.deleteMany();

  let totalQuestions = 0;

  for (const subjectData of utbkSubjects) {
    const { chapters, ...subjectFields } = subjectData;

    // Create subject
    const subject = await prisma.subject.create({
      data: subjectFields,
    });
    console.log(`📚 Created subject: ${subject.name} (${subject.code})`);

    // Create chapters & questions
    for (const chapterData of chapters) {
      const chapter = await prisma.chapter.create({
        data: {
          ...chapterData,
          subjectId: subject.id,
        },
      });

      // Generate and insert questions
      const dummyQuestions = generateDummyQuestions(chapterData.code);

      for (const q of dummyQuestions) {
        const irtParams = getIRTParams(q.difficulty);

        await prisma.question.create({
          data: {
            chapterId: chapter.id,
            content: q.content,
            explanation: q.explanation,
            difficulty: q.difficulty,
            ...irtParams,
            options: {
              create: q.options.map((opt, idx) => ({
                label: opt.label,
                content: opt.content,
                isCorrect: opt.isCorrect,
                order: idx,
              })),
            },
          },
        });
        totalQuestions++;
      }

      console.log(`  📖 Chapter: ${chapter.name} — ${dummyQuestions.length} soal`);
    }
  }

  console.log(`\n✅ Seeding complete!`);
  console.log(`   📚 ${utbkSubjects.length} subjects`);
  console.log(`   📖 ${utbkSubjects.reduce((sum, s) => sum + s.chapters.length, 0)} chapters`);
  console.log(`   ❓ ${totalQuestions} questions`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
