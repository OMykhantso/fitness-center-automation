import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'crypto';

const prisma = new PrismaClient();

async function generateQRCodes() {
  console.log('🔄 Generating QR codes for existing users...');

  try {
    // Знайти користувачів без QR-коду
    // @ts-ignore - qrCode field exists after migration
    const usersWithoutQR = await prisma.user.findMany({
      where: {
        OR: [
          // @ts-ignore - qrCode field exists after migration
          { qrCode: null as any },
          // @ts-ignore - qrCode field exists after migration
          { qrCode: '' },
        ],
      },
    });

    console.log(`Found ${usersWithoutQR.length} users without QR codes`);

    if (usersWithoutQR.length === 0) {
      console.log('✅ All users already have QR codes');
      return;
    }

    let updated = 0;
    for (const user of usersWithoutQR) {
      // Генерувати унікальний QR-код
      const qrCode = `QR_${user.id}_${randomBytes(4).toString('hex').toUpperCase()}`;
      
      try {
        // @ts-ignore - qrCode field exists after migration
        await prisma.user.update({
          where: { id: user.id },
          // @ts-ignore - qrCode field exists after migration
          data: { qrCode },
        });
        console.log(`✅ Generated QR code for ${user.name}: ${qrCode}`);
        updated++;
      } catch (error) {
        console.error(`❌ Failed to update user ${user.name}:`, error);
      }
    }

    console.log(`\n✅ Successfully generated ${updated} QR codes`);
  } catch (error) {
    console.error('❌ Error generating QR codes:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Запустити скрипт
generateQRCodes()
  .then(() => {
    console.log('\n✨ QR code generation completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ QR code generation failed:', error);
    process.exit(1);
  });
