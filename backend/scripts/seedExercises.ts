import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function seedExercises() {
  const exercises = [
    { name: "Жим лежачи", muscleGroup: "Грудь", difficulty: "Середній", equipment: "Штанга" },
    { name: "Присідання", muscleGroup: "Ноги", difficulty: "Складно", equipment: "Штанга" },
    { name: "Станова тяга", muscleGroup: "Спина", difficulty: "Складно", equipment: "Штанга" },
    { name: "Підтягування", muscleGroup: "Спина", difficulty: "Складно", equipment: "Брус" },
    { name: "Скручування", muscleGroup: "Прес", difficulty: "Легко", equipment: "Ні" },
    { name: "Планка", muscleGroup: "Прес", difficulty: "Середній", equipment: "Ні" },
    { name: "Жим плечей", muscleGroup: "Плечі", difficulty: "Середній", equipment: "Гантелі" },
    { name: "Переважка штанги", muscleGroup: "Плечі", difficulty: "Складно", equipment: "Штанга" },
    { name: "Згинання рук", muscleGroup: "Руки", difficulty: "Легко", equipment: "Гантелі" },
    { name: "Розгинання рук", muscleGroup: "Руки", difficulty: "Легко", equipment: "Гантелі" },
    { name: "Прокачка грудей", muscleGroup: "Грудь", difficulty: "Легко", equipment: "Гантелі" },
    { name: "Розведення ніг", muscleGroup: "Ноги", difficulty: "Середній", equipment: "Тренажер" },
    { name: "Згинання ніг", muscleGroup: "Ноги", difficulty: "Середній", equipment: "Тренажер" },
    { name: "Тяга до грудей", muscleGroup: "Спина", difficulty: "Середній", equipment: "Тренажер" },
    { name: "Жим ногами", muscleGroup: "Ноги", difficulty: "Середній", equipment: "Тренажер" },
  ];

  for (const ex of exercises) {
    const exists = await prisma.exercise.findFirst({
      where: { name: ex.name },
    });
    if (!exists) {
      await prisma.exercise.create({ data: ex });
      console.log("✅ Created:", ex.name);
    }
  }
  
  const count = await prisma.exercise.count();
  console.log(`\n✅ Total exercises: ${count}`);
  process.exit(0);
}

seedExercises().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});
