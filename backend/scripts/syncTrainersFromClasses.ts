import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9а-яіїєґ]+/gi, '.')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\.+/g, '.');

async function main() {
  const classes: any[] = await prisma.class.findMany({
    select: { id: true, name: true, instructor: true } as any,
    orderBy: { createdAt: 'asc' },
  });

  const instructorNames = [...new Set(classes.map((item) => String(item.instructor || '').trim()).filter(Boolean))];
  const defaultPassword = process.env.TRAINER_DEFAULT_PASSWORD || 'Trainer123!';
  const hashedPassword = await bcrypt.hash(defaultPassword, 10);

  let created = 0;
  let linked = 0;

  for (const instructorName of instructorNames) {
    let trainer = await prisma.user.findFirst({
      where: {
        role: Role.TRAINER,
        name: { equals: instructorName, mode: 'insensitive' },
      },
    });

    if (!trainer) {
      const baseEmail = `${slugify(instructorName)}@trainer.fitcenter.local`;
      let email = baseEmail;
      let counter = 2;

      while (await prisma.user.findUnique({ where: { email } })) {
        email = `${slugify(instructorName)}${counter}@trainer.fitcenter.local`;
        counter += 1;
      }

      trainer = await prisma.user.create({
        data: {
          email,
          name: instructorName,
          password: hashedPassword,
          role: Role.TRAINER,
          membershipType: 'VIP',
        },
      });
      created += 1;
      console.log(`✅ Created trainer: ${trainer.name} <${trainer.email}>`);
    } else if (trainer.role !== Role.TRAINER) {
      trainer = await prisma.user.update({
        where: { id: trainer.id },
        data: { role: Role.TRAINER },
      });
      console.log(`✅ Updated role to TRAINER: ${trainer.name} <${trainer.email}>`);
    }

    const matchedClasses = classes.filter((item) => String(item.instructor || '').trim().toLowerCase() === instructorName.toLowerCase());
    for (const classItem of matchedClasses) {
      await prisma.class.update({
        where: { id: classItem.id },
        data: { trainerId: trainer.id, instructor: instructorName } as any,
      });
      linked += 1;
    }
  }

  console.log(`\nDone. Created trainers: ${created}, linked classes: ${linked}`);
  console.log(`Default trainer password: ${defaultPassword}`);
}

main()
  .catch((error) => {
    console.error('Sync trainers failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
