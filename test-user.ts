import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const userId = 'b5bc3902-4d19-4fe7-855c-4ad1e6102c4a';
  
  const updatedUser = await prisma.$transaction(async (tx) => {
    const spData: any = {
      school: 'SMAN 1 Jakarta',
      city: 'Jakarta',
      grade: '12'
    };
    
    let studentProfileUpdate = await tx.studentProfile.upsert({
      where: { userId },
      create: { userId, ...spData },
      update: spData,
      select: {
        id: true,
        phone: true,
        school: true,
        city: true,
        grade: true,
        birthDate: true,
      },
    });

    return studentProfileUpdate;
  });
  
  console.log("Updated:", JSON.stringify(updatedUser, null, 2));
}

main().finally(() => prisma.$disconnect());
