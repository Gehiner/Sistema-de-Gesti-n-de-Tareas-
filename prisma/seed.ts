import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const userSeeds = [
  {
    name: "Ana Perez",
    email: "ana@plasticosustentables.test",
    password: "AnaPlastico2026",
  },
  {
    name: "Luis Gomez",
    email: "luis@plasticosustentables.test",
    password: "LuisPlastico2026",
  },
  {
    name: "Sofia Rojas",
    email: "sofia@plasticosustentables.test",
    password: "SofiaPlastico2026",
  },
] as const;

function dateInDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

async function main() {
  const timestamp = new Date();
  const users = await Promise.all(
    userSeeds.map(async ({ name, email, password }) => {
      const passwordHash = await hash(password, 12);
      return prisma.user.upsert({
        where: { email },
        create: { name, email, passwordHash },
        update: { name, passwordHash, updatedAt: timestamp },
      });
    }),
  );
  const [ana, luis, sofia] = users;

  const taskSeeds = [
    {
      id: "seed-task-auditar-proveedores",
      title: "Auditar proveedores de material reciclado",
      description: "Validar certificaciones y trazabilidad del lote recibido.",
      priority: "ALTA",
      status: "EN_PROGRESO",
      dueDate: dateInDays(2),
      creatorId: ana.id,
      assigneeId: luis.id,
    },
    {
      id: "seed-task-actualizar-inventario",
      title: "Actualizar inventario de resinas",
      description: "Registrar existencias de resina recuperada en almacén.",
      priority: "MEDIA",
      status: "PENDIENTE",
      dueDate: dateInDays(5),
      creatorId: ana.id,
      assigneeId: sofia.id,
    },
    {
      id: "seed-task-revisar-energia",
      title: "Revisar consumo energético de planta",
      description: "Comparar el consumo mensual con el objetivo de sostenibilidad.",
      priority: "BAJA",
      status: "COMPLETADA",
      dueDate: dateInDays(-2),
      creatorId: luis.id,
      assigneeId: ana.id,
    },
    {
      id: "seed-task-informe-reciclaje",
      title: "Preparar informe de reciclaje trimestral",
      description: "Consolidar kilos recuperados y material reutilizado.",
      priority: "ALTA",
      status: "PENDIENTE",
      dueDate: dateInDays(8),
      creatorId: sofia.id,
      assigneeId: null,
    },
  ];

  for (const task of taskSeeds) {
    await prisma.task.upsert({
      where: { id: task.id },
      create: { ...task, createdAt: timestamp, updatedAt: timestamp },
      update: {
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
        dueDate: task.dueDate,
        creatorId: task.creatorId,
        assigneeId: task.assigneeId,
        updatedAt: timestamp,
      },
    });
  }

  console.log(`Seed listo: ${users.length} usuarios y ${taskSeeds.length} tareas.`);
}

main()
  .catch((error: unknown) => {
    console.error("No se pudo completar el seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
