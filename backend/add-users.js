const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('./src/utils/password');

const prisma = new PrismaClient();

const testUsers = [
  { email: 'john@example.com', name: 'John Doe', role: 'USER' },
  { email: 'jane@example.com', name: 'Jane Smith', role: 'USER' },
  { email: 'mike@example.com', name: 'Mike Johnson', role: 'TRAINER' },
  { email: 'sarah@example.com', name: 'Sarah Williams', role: 'USER' },
  { email: 'david@example.com', name: 'David Brown', role: 'USER' },
  { email: 'emily@example.com', name: 'Emily Davis', role: 'USER' },
  { email: 'alex@example.com', name: 'Alex Martinez', role: 'TRAINER' },
];

(async () => {
  console.log('Adding test users...\n');
  
  for (const user of testUsers) {
    try {
      await prisma.user.create({
        data: {
          email: user.email,
          name: user.name,
          password: hashPassword('password123'),
          role: user.role,
          membershipType: 'PREMIUM'
        }
      });
      console.log('✅ Додано:', user.email);
    } catch (e) {
      console.log('⚠️ Вже існує:', user.email);
    }
  }
  
  const count = await prisma.user.count();
  console.log('\n📊 Всього користувачів:', count);
  await prisma.$disconnect();
})();
