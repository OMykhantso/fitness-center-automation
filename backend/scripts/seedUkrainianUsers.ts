import { PrismaClient, Role, MembershipType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const firstNames = [
  'Іван', 'Петро', 'Сергій', 'Володимир', 'Василь', 'Михайло', 'Олег', 'Юрій', 'Дмитро', 'Костянтин',
  'Максим', 'Павло', 'Валентин', 'Геннадій', 'Анатолій', 'Борис', 'Виктор', 'Давид', 'Єфим', 'Жоржій',
  'Марія', 'Олена', 'Ольга', 'Наталія', 'Світлана', 'Ірина', 'Тетяна', 'Анна', 'Юлія', 'Крістина',
  'Яніна', 'Валентина', 'Людмила', 'Вікторія', 'Галина', 'Дарина', 'Євгенія', 'Зінаїда', 'Ізабела', 'Катерина',
];

const lastNames = [
  'Петренко', 'Коваль', 'Сидоренко', 'Бойко', 'Гречко', 'Павлюк', 'Савченко', 'Кличко', 'Морозов', 'Волков',
  'Сніжок', 'Крутий', 'Ткачук', 'Паращенко', 'Новаков', 'Васильєв', 'Миколаєнко', 'Давиденко', 'Іванов', 'Козак',
  'Лисак', 'Мельник', 'Огурцов', 'Панчук', 'Радченко', 'Сірий', 'Тарасенко', 'Удовенко', 'Філіпенко', 'Харченко',
  'Царенко', 'Чорний', 'Шевченко', 'Щербак', 'Юрченко', 'Ящик', 'Абрамов', 'Бандера', 'Вакарчук', 'Гнідий',
];

const membershipTypes: MembershipType[] = ['BASIC', 'PREMIUM', 'VIP'];

function generateRandomUser(index: number) {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const name = `${firstName} ${lastName}`;
  const email = `user${index}@fitcenter.ua`;
  const phone = `+380${Math.floor(Math.random() * 900000000 + 100000000)}`;
  const membership = membershipTypes[Math.floor(Math.random() * membershipTypes.length)];

  return { name, email, phone, membership };
}

async function main() {
  const targetCount = 100;
  const existingCount = await prisma.user.count({ where: { role: 'USER' } });
  const toCreate = Math.max(0, targetCount - existingCount);

  if (toCreate === 0) {
    console.log(`✅ Already have ${existingCount} users, target is ${targetCount}`);
    return;
  }

  const defaultPassword = await bcrypt.hash('User123!', 10);
  const users = [];

  for (let i = 0; i < toCreate; i++) {
    const index = existingCount + i + 1;
    const { name, email, phone, membership } = generateRandomUser(index);

    // Check if email already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`⚠️  Email ${email} already exists, skipping`);
      continue;
    }

    users.push({
      email,
      name,
      password: defaultPassword,
      phone,
      role: 'USER' as Role,
      membershipType: membership,
    });
  }

  if (users.length === 0) {
    console.log('No new users to create');
    return;
  }

  await prisma.user.createMany({ data: users });
  console.log(`✅ Created ${users.length} new users`);
  console.log(`   Total users now: ${existingCount + users.length}`);
  console.log(`   Default password: User123!`);
}

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
