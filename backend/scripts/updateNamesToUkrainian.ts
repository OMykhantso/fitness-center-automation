import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    // Оновити test users на українські імена
    const updates = [
      { email: 'john@example.com', name: 'Йоан Петренко', phone: '+380631111111' },
      { email: 'jane@example.com', name: 'Жанна Коваль', phone: '+380632222222' },
      { email: 'mike@example.com', name: 'Михайло Бойко', phone: '+380633333333' },
      { email: 'sarah@example.com', name: 'Сара Мороз', phone: '+380634444444' },
      { email: 'david@example.com', name: 'Давид Гречко', phone: '+380635555555' },
      { email: 'emily@example.com', name: 'Емілія Павлюк', phone: '+380636666666' },
      { email: 'alex@example.com', name: 'Олександр Савченко', phone: '+380637777777' },
      { email: 'rachel@example.com', name: 'Рахіль Ткачук', phone: '+380638888888' },
      { email: 'tom@example.com', name: 'Томас Лисак', phone: '+380639999999' },
      { email: 'lisa@example.com', name: 'Ліза Мельник', phone: '+380951234567' },
    ];

    for (const update of updates) {
      await prisma.user.update({
        where: { email: update.email },
        data: { name: update.name, phone: update.phone },
      });
      console.log(`✅ Updated: ${update.name}`);
    }

    // Оновити main users
    await prisma.user.update({
      where: { email: 'admin@fitcenter.ua' },
      data: { name: 'Адміністратор', phone: '+380961234567' },
    });
    console.log('✅ Updated: Адміністратор');

    await prisma.user.update({
      where: { email: 'user@fitcenter.ua' },
      data: { name: 'Іван Сидоренко', phone: '+380962345678' },
    });
    console.log('✅ Updated: Іван Сидоренко');

    console.log('\n🎉 Всі користувачі оновлені на українські імена!');
  } catch (error) {
    console.error('❌ Помилка:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
