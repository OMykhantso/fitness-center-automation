import { PrismaClient, AttendanceStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const bookings = await prisma.booking.findMany({ 
    where: { status: 'CONFIRMED' }, 
    take: 100 
  });

  if (bookings.length === 0) {
    console.log('❌ No confirmed bookings found');
    return;
  }

  const attendances = [];
  const statuses: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'LATE'];

  for (const booking of bookings) {
    const status = Math.random() > 0.2 ? 'PRESENT' : Math.random() > 0.5 ? 'LATE' : 'ABSENT';
    const checkInTime = status !== 'ABSENT' ? new Date(booking.date.getTime() + Math.random() * 30 * 60000) : null;

    attendances.push({
      userId: booking.userId,
      classId: booking.classId,
      date: booking.date,
      status: status as AttendanceStatus,
      checkInTime,
    });
  }

  try {
    await prisma.attendance.createMany({ data: attendances, skipDuplicates: true });
    console.log(`✅ Created ${attendances.length} attendance records`);
  } catch (error) {
    console.log(`⚠️  Some attendance records already existed`);
  }
}

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
