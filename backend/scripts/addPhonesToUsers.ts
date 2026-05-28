import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    // Знайти всіх користувачів без телефонів
    const usersWithoutPhone = await prisma.user.findMany({
      where: {
        phone: null,
      },
    });

    if (usersWithoutPhone.length === 0) {
      console.log('✅ Всі користувачі вже мають телефони');
      return;
    }

    let updated = 0;

    // Оновити кожного користувача
    for (const user of usersWithoutPhone) {
      const phone = `+380${Math.floor(Math.random() * 900000000 + 100000000)}`;
      await prisma.user.update({
        where: { id: user.id },
        data: { phone },
      });
      updated++;
    }

    console.log(`✅ Оновлено ${updated} користувачів з телефонами`);
  } catch (error) {
    console.error('❌ Помилка при оновленні:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
