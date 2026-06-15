import { PrismaClient, Category } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ============ UTBK SUBJECTS ============
const utbkSubjects = [
  { name: 'Penalaran Umum', code: 'PU', category: 'UTBK' as Category, description: 'Mengukur kemampuan penalaran, berpikir logis, dan analitis', order: 1 },
  { name: 'Pengetahuan & Pemahaman Umum', code: 'PPU', category: 'UTBK' as Category, description: 'Mengukur kemampuan memahami teks dan pengetahuan umum', order: 2 },
  { name: 'Pemahaman Bacaan & Menulis', code: 'PBM', category: 'UTBK' as Category, description: 'Mengukur kemampuan memahami dan menganalisis teks', order: 3 },
  { name: 'Pengetahuan Kuantitatif', code: 'PK', category: 'UTBK' as Category, description: 'Mengukur kemampuan matematika dasar dan kuantitatif', order: 4 },
  { name: 'Literasi Bahasa Indonesia', code: 'LBI', category: 'UTBK' as Category, description: 'Mengukur kemampuan literasi dalam Bahasa Indonesia', order: 5 },
  { name: 'Literasi Bahasa Inggris', code: 'LBE', category: 'UTBK' as Category, description: 'Mengukur kemampuan literasi dalam Bahasa Inggris', order: 6 },
  { name: 'Penalaran Matematika', code: 'PM', category: 'UTBK' as Category, description: 'Mengukur kemampuan penalaran dan pemecahan masalah matematika', order: 7 },
];

// ============ ADMIN ACCOUNTS ============
const adminAccounts = [
  { fullName: 'Deco',   email: 'deco@tirtanexa.id',   password: 'Deco@Admin2025' },
  { fullName: 'Tegar',  email: 'tegar@tirtanexa.id',  password: 'Tegar@Admin2025' },
  { fullName: 'Ubaid',  email: 'ubaid@tirtanexa.id',  password: 'Ubaid@Admin2025' },
  { fullName: 'Fauzan', email: 'fauzan@tirtanexa.id', password: 'Fauzan@Admin2025' },
];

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
  await prisma.user.deleteMany();

  // ---- Subjects ----
  console.log('\n📚 Creating subjects...');
  for (const subjectData of utbkSubjects) {
    const subject = await prisma.subject.create({ data: subjectData });
    console.log(`   ✅ ${subject.name} (${subject.code})`);
  }

  // ---- Admin accounts ----
  console.log('\n👤 Creating admin accounts...');
  for (const admin of adminAccounts) {
    const hashed = await bcrypt.hash(admin.password, 10);
    const user = await prisma.user.create({
      data: {
        email: admin.email,
        fullName: admin.fullName,
        password: hashed,
        role: 'ADMIN',
      },
    });
    console.log(`   ✅ ${user.fullName} (${user.email})  —  password: ${admin.password}`);
  }

  console.log(`\n✅ Seeding complete!`);
  console.log(`   📚 ${utbkSubjects.length} subjects`);
  console.log(`   📖 0 chapters (tambahkan bab melalui halaman admin)`);
  console.log(`   ❓ 0 questions (tambahkan soal melalui halaman admin)`);
  console.log(`   👤 ${adminAccounts.length} admin accounts`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
