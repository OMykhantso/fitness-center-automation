import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const hashedPassword = await bcrypt.hash('password123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@fitcenter.ua' },
    update: {},
    create: {
      email: 'admin@fitcenter.ua',
      password: hashedPassword,
      name: 'Адміністратор',
      phone: '+380961234567',
      role: 'ADMIN',
    },
  });

  console.log('✅ Admin user created:', admin.email);

  // Create regular user
  const user = await prisma.user.upsert({
    where: { email: 'user@fitcenter.ua' },
    update: {},
    create: {
      email: 'user@fitcenter.ua',
      password: hashedPassword,
      name: 'Іван Сидоренко',
      phone: '+380962345678',
      role: 'USER',
    },
  });

  console.log('✅ Regular user created:', user.email);

  // Create test users with Ukrainian names
  const testUsers = [
    { email: 'john@example.com', name: 'Йоан Петренко', phone: '+380631111111', role: 'USER' },
    { email: 'jane@example.com', name: 'Жанна Коваль', phone: '+380632222222', role: 'USER' },
    { email: 'mike@example.com', name: 'Михайло Бойко', phone: '+380633333333', role: 'TRAINER' },
    { email: 'sarah@example.com', name: 'Сара Мороз', phone: '+380634444444', role: 'USER' },
    { email: 'david@example.com', name: 'Давид Гречко', phone: '+380635555555', role: 'USER' },
    { email: 'emily@example.com', name: 'Емілія Павлюк', phone: '+380636666666', role: 'USER' },
    { email: 'alex@example.com', name: 'Олександр Савченко', phone: '+380637777777', role: 'TRAINER' },
    { email: 'rachel@example.com', name: 'Рахіль Ткачук', phone: '+380638888888', role: 'USER' },
    { email: 'tom@example.com', name: 'Томас Лисак', phone: '+380639999999', role: 'USER' },
    { email: 'lisa@example.com', name: 'Ліза Мельник', phone: '+380951234567', role: 'TRAINER' },
  ];

  for (const testUser of testUsers) {
    await prisma.user.upsert({
      where: { email: testUser.email },
      update: {
        phone: testUser.phone,
      },
      create: {
        email: testUser.email,
        password: hashedPassword,
        name: testUser.name,
        phone: testUser.phone,
        role: testUser.role as any,
      },
    });
  }

  console.log(`✅ Created ${testUsers.length} test users`);

  // Create classes
  const classes = [
    {
      name: 'Йога',
      description: 'Класи йоги для всіх рівнів',
      instructor: 'Марія Лісова',
      schedule: 'Пн, Ср, Пт 07:00',
      capacity: 20,
      enrolled: 18,
      level: 'Початківець',
      duration: 60,
    },
    {
      name: 'Кросфіт',
      description: 'Інтенсивні функціональні тренування',
      instructor: 'Іван Петренко',
      schedule: 'Вт, Чт, Сб 18:00',
      capacity: 15,
      enrolled: 15,
      level: 'Просунутий',
      duration: 60,
    },
    {
      name: 'Пілатес',
      description: 'М\'які але ефективні вправи',
      instructor: 'Ольга Сидоренко',
      schedule: 'Пн, Ср 19:00',
      capacity: 16,
      enrolled: 12,
      level: 'Початківець',
      duration: 55,
    },
    {
      name: 'Стретчинг',
      description: 'Розтяжка та гнучкість',
      instructor: 'Наталія Коваль',
      schedule: 'Вт, Чт 19:30',
      capacity: 18,
      enrolled: 10,
      level: 'Початківець',
      duration: 45,
    },
    {
      name: 'Зумба',
      description: 'Танцювальне кардіо',
      instructor: 'Тетяна Мороз',
      schedule: 'Вт, Чт 18:00',
      capacity: 25,
      enrolled: 22,
      level: 'Початківець',
      duration: 60,
    },
    {
      name: 'Силові',
      description: 'Тренування на силу',
      instructor: 'Олексій Бойко',
      schedule: 'Пн, Ср, Пт 18:00',
      capacity: 12,
      enrolled: 11,
      level: 'Середній',
      duration: 75,
    },
    {
      name: 'Аеробіка',
      description: 'Кардіо тренування',
      instructor: 'Ірина Павлюк',
      schedule: 'Пн, Ср, Пт 17:00',
      capacity: 20,
      enrolled: 14,
      level: 'Середній',
      duration: 50,
    },
    {
      name: 'Боксинг',
      description: 'Тренування боксерської техніки',
      instructor: 'Михайло Гречко',
      schedule: 'Пн, Ср, Пт 20:00',
      capacity: 10,
      enrolled: 9,
      level: 'Просунутий',
      duration: 90,
    },
    {
      name: 'Медитація',
      description: 'Розслаблюючі медитаційні сеанси',
      instructor: 'Юлія Савченко',
      schedule: 'Сб, Нд 17:00',
      capacity: 15,
      enrolled: 8,
      level: 'Початківець',
      duration: 60,
    },
  ];

  // Перевірити чи вже є класи
  const existingClasses = await prisma.class.count();
  
  if (existingClasses === 0) {
    for (const classData of classes) {
      await prisma.class.create({
        data: classData,
      });
    }
    console.log(`✅ Created ${classes.length} classes`);
  } else {
    console.log(`ℹ️  Classes already exist (${existingClasses})`);
  }

  console.log('🎉 Seeding completed!');
  console.log('📧 All users password: password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
