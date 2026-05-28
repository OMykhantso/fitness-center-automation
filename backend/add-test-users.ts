import { PrismaClient } from '@prisma/client';
import { hashPassword } from './src/utils/password';

const prisma = new PrismaClient();

const testUsers = [
  { email: 'john@example.com', name: 'John Doe', role: 'USER' as const },
  { email: 'jane@example.com', name: 'Jane Smith', role: 'USER' as const },
  { email: 'mike@example.com', name: 'Mike Johnson', role: 'TRAINER' as const },
  { email: 'sarah@example.com', name: 'Sarah Williams', role: 'USER' as const },
  { email: 'david@example.com', name: 'David Brown', role: 'USER' as const },
  { email: 'emily@example.com', name: 'Emily Davis', role: 'USER' as const },
  { email: 'alex@example.com', name: 'Alex Martinez', role: 'TRAINER' as const },
];

(async () => {
  console.log('Adding test users...\n');
  
  for (const user of testUsers) {
    try {
      await prisma.user.create({
        data: {
          email: user.email,
          name: user.name,
          password: await hashPassword('password123'),
          role: user.role,
          membershipType: 'PREMIUM'
        }
      });
      console.log('✅ Додано:', user.email);
    } catch (e: any) {
      console.log('⚠️ Вже існує:', user.email);
    }
  }
  
  const count = await prisma.user.count();
  console.log('\n📊 Всього користувачів:', count);
  await prisma.$disconnect();
})();
