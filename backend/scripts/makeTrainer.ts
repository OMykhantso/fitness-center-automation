import { PrismaClient, Role } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const [, , email, name, password] = process.argv;

  if (!email || !name || !password) {
    console.log(`
Usage: npx ts-node scripts/makeTrainer.ts <email> <name> <password>

Example:
  npx ts-node scripts/makeTrainer.ts trainer@email.com "John Trainer" password123

This script creates a new trainer user or updates an existing user to TRAINER role.
    `);
    process.exit(1);
  }

  try {
    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (existing.role === Role.TRAINER) {
        console.log(`✅ User ${email} is already a trainer`);
      } else {
        // Update role to TRAINER
        await prisma.user.update({
          where: { email },
          data: { role: Role.TRAINER },
        });
        console.log(`✅ Updated ${email} role to TRAINER`);
      }
    } else {
      // Create new trainer user
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: Role.TRAINER,
          membershipType: "VIP",
        },
      });
      console.log(`✅ Trainer created successfully!`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Name: ${user.name}`);
      console.log(`   ID: ${user.id}`);
    }

    process.exit(0);
  } catch (err) {
    console.error("❌ Error:", err);
    process.exit(1);
  }
}

main();
