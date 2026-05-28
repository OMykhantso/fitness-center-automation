import { PrismaClient, BookingStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ where: { role: 'USER' }, take: 50 });
  const classes = await prisma.class.findMany();

  if (users.length === 0 || classes.length === 0) {
    console.log('❌ Not enough users or classes to generate bookings');
    return;
  }

  const bookings = [];
  const statuses: BookingStatus[] = ['PENDING', 'CONFIRMED', 'CANCELLED'];

  // Generate 3-5 bookings per user
  for (const user of users) {
    const bookingCount = Math.floor(Math.random() * 3) + 3;
    for (let i = 0; i < bookingCount; i++) {
      const randomClass = classes[Math.floor(Math.random() * classes.length)];
      const date = new Date();
      date.setDate(date.getDate() + Math.floor(Math.random() * 30));

      const status = statuses[Math.floor(Math.random() * statuses.length)];

      bookings.push({
        userId: user.id,
        classId: randomClass.id,
        date,
        status,
      });
    }
  }

  // Remove duplicates by combining key
  const uniqueBookings = bookings.reduce((acc, booking) => {
    const key = `${booking.userId}-${booking.classId}-${booking.date.toISOString().split('T')[0]}`;
    if (!acc.some(b => `${b.userId}-${b.classId}-${b.date.toISOString().split('T')[0]}` === key)) {
      acc.push(booking);
    }
    return acc;
  }, [] as typeof bookings);

  try {
    await prisma.booking.createMany({ data: uniqueBookings, skipDuplicates: true });
    console.log(`✅ Created ${uniqueBookings.length} bookings`);
  } catch (error) {
    console.log(`⚠️  Some bookings already existed. Processed without duplicates`);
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
