import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function seedClasses() {
  const classes = [
    {
      name: "Ранкова Йога",
      description: "Спокійна йога для початківців та всіх рівнів",
      instructor: "Олена Коваль",
      level: "Усі рівні",
      schedule: "Пн,Ср,Пт",
      time: "07:00",
      duration: 60,
      capacity: 20,
      price: 100,
    },
    {
      name: "HIIT Training",
      description: "Інтенсивне тренування з високою інтервальністю",
      instructor: "Дмитро Петренко",
      level: "Середній",
      schedule: "Пн,Ср,Пт",
      time: "09:00",
      duration: 45,
      capacity: 15,
      price: 150,
    },
    {
      name: "Body Pump",
      description: "Тренування з використанням штанг та гантелей",
      instructor: "Марія Сидоренко",
      level: "Усі рівні",
      schedule: "Вт,Чт",
      time: "12:00",
      duration: 60,
      capacity: 20,
      price: 120,
    },
    {
      name: "Бокс для початківців",
      description: "Навчання основам боксу для новачків",
      instructor: "Андрій Кличко",
      level: "Початківці",
      schedule: "Ср,Сб",
      time: "18:00",
      duration: 90,
      capacity: 12,
      price: 200,
    },
    {
      name: "Пілатес",
      description: "Вправи для зміцнення м'язів кору",
      instructor: "Олена Коваль",
      level: "Легко",
      schedule: "Вт,Чт,Сб",
      time: "19:00",
      duration: 55,
      capacity: 18,
      price: 110,
    },
    {
      name: "Зумба",
      description: "Енергійний танцювальний клас",
      instructor: "Софія Грищенко",
      level: "Усі рівні",
      schedule: "Пн,Чт,Сб",
      time: "20:00",
      duration: 60,
      capacity: 25,
      price: 130,
    },
  ];

  for (const cls of classes) {
    const exists = await prisma.class.findFirst({
      where: { name: cls.name },
    });
    if (!exists) {
      await prisma.class.create({ data: cls });
      console.log("✅ Created class:", cls.name);
    }
  }

  const count = await prisma.class.count();
  console.log(`\n✅ Total classes: ${count}`);
  process.exit(0);
}

seedClasses().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});
