import * as chapterService from './src/services/chapter.service';
import { prisma } from './src/config/database';

async function main() {
  const subject = await prisma.subject.findFirst();
  if (subject) {
    const chapters = await chapterService.getChaptersBySubject(subject.id);
    console.log("Returned chapters:", JSON.stringify(chapters, null, 2));
  }
}
main().finally(() => prisma.$disconnect());
