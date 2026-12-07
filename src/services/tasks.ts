import { Prisma, type Task } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type {
  TaskCreateInput,
  TaskFilters,
  TaskRecord,
  TaskUpdateInput,
} from "@/lib/validations/tasks";
import { taskResponseSchema } from "@/lib/validations/tasks";

const taskInclude = {
  creator: { select: { id: true, name: true, email: true } },
  assignee: { select: { id: true, name: true, email: true } },
} satisfies Prisma.TaskInclude;

type StoredTask = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

type TaskCreateData = Pick<
  Task,
  | "title"
  | "description"
  | "priority"
  | "status"
  | "dueDate"
  | "creatorId"
  | "assigneeId"
  | "createdAt"
  | "updatedAt"
>;

type TaskUpdateData = Partial<
  Pick<Task, "title" | "description" | "priority" | "status" | "dueDate" | "assigneeId">
> & { updatedAt: Date };

export interface TaskRepository {
  listVisible(userId: string, filters: TaskFilters): Promise<StoredTask[]>;
  findById(id: string): Promise<StoredTask | null>;
  create(data: TaskCreateData): Promise<StoredTask>;
  update(id: string, data: TaskUpdateData): Promise<StoredTask>;
  delete(id: string): Promise<void>;
  userExists(id: string): Promise<boolean>;
}

export interface TaskServiceDependencies {
  tasks: TaskRepository;
  now(): Date;
}

const prismaTaskRepository: TaskRepository = {
  listVisible: (userId, filters) => {
    const conditions: Prisma.TaskWhereInput[] = [
      { OR: [{ creatorId: userId }, { assigneeId: userId }] },
    ];
    if (filters.view === "pending") {
      conditions.push({ status: { in: ["PENDIENTE", "EN_PROGRESO"] } });
    } else if (filters.view === "completed") {
      conditions.push({ status: "COMPLETADA" });
    }
    if (filters.status) conditions.push({ status: filters.status });
    if (filters.priority) conditions.push({ priority: filters.priority });
    if (filters.assigneeId === "UNASSIGNED") {
      conditions.push({ assigneeId: null });
    } else if (filters.assigneeId) {
      conditions.push({ assigneeId: filters.assigneeId });
    }
    if (filters.q) {
      conditions.push({
        OR: [
          { title: { contains: filters.q } },
          { description: { contains: filters.q } },
        ],
      });
    }

    return prisma.task.findMany({
      where: { AND: conditions },
      include: taskInclude,
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    });
  },
  findById: (id) => prisma.task.findUnique({ where: { id }, include: taskInclude }),
  create: (data) => prisma.task.create({ data, include: taskInclude }),
  update: (id, data) => prisma.task.update({ where: { id }, data, include: taskInclude }),
  delete: async (id) => {
    await prisma.task.delete({ where: { id } });
  },
  userExists: async (id) =>
    (await prisma.user.findUnique({ where: { id }, select: { id: true } })) !== null,
};

function toTaskRecord(task: StoredTask): TaskRecord {
  return taskResponseSchema.parse({
    ...task,
    dueDate: task.dueDate?.toISOString() ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  });
}

function toDate(value: string | null | undefined) {
  return value == null ? null : new Date(value);
}

export function createTaskService(dependencies: TaskServiceDependencies) {
  async function ensureAssignee(creatorId: string, assigneeId: string | null | undefined) {
    if (!assigneeId) return;
    if (assigneeId === creatorId) {
      throw new AppError(400, "INVALID_ASSIGNEE", "La tarea debe asignarse a otro usuario.");
    }
    if (!(await dependencies.tasks.userExists(assigneeId))) {
      throw new AppError(404, "ASSIGNEE_NOT_FOUND", "No se encontró el usuario asignado.");
    }
  }

  async function findVisibleTask(taskId: string, userId: string) {
    const task = await dependencies.tasks.findById(taskId);
    if (!task || (task.creatorId !== userId && task.assigneeId !== userId)) {
      throw new AppError(404, "TASK_NOT_FOUND", "No se encontró la tarea.");
    }
    return task;
  }

  return {
    async listForUser(
      userId: string,
      filters: TaskFilters,
    ): Promise<TaskRecord[]> {
      return (await dependencies.tasks.listVisible(userId, filters)).map(toTaskRecord);
    },

    async getForUser(taskId: string, userId: string): Promise<TaskRecord> {
      return toTaskRecord(await findVisibleTask(taskId, userId));
    },

    async create(input: TaskCreateInput, creatorId: string): Promise<TaskRecord> {
      await ensureAssignee(creatorId, input.assigneeId);
      const timestamp = dependencies.now();
      try {
        return toTaskRecord(
          await dependencies.tasks.create({
            title: input.title,
            description: input.description,
            priority: input.priority,
            status: "PENDIENTE",
            dueDate: toDate(input.dueDate),
            creatorId,
            assigneeId: input.assigneeId ?? null,
            createdAt: timestamp,
            updatedAt: timestamp,
          }),
        );
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2003"
        ) {
          throw new AppError(404, "ASSIGNEE_NOT_FOUND", "No se encontró el usuario asignado.");
        }
        throw error;
      }
    },

    async update(
      taskId: string,
      input: TaskUpdateInput,
      userId: string,
    ): Promise<TaskRecord> {
      const task = await findVisibleTask(taskId, userId);
      const isCreator = task.creatorId === userId;

      if (!isCreator) {
        if (task.assigneeId !== userId) {
          throw new AppError(404, "TASK_NOT_FOUND", "No se encontró la tarea.");
        }
        if (Object.keys(input).some((key) => key !== "status")) {
          throw new AppError(403, "TASK_EDIT_FORBIDDEN", "Solo puedes cambiar el estado de esta tarea.");
        }
      }

      if (isCreator && Object.hasOwn(input, "assigneeId")) {
        await ensureAssignee(userId, input.assigneeId);
      }

      const data: TaskUpdateData = { updatedAt: dependencies.now() };
      if (input.title !== undefined) data.title = input.title;
      if (input.description !== undefined) data.description = input.description;
      if (input.priority !== undefined) data.priority = input.priority;
      if (input.status !== undefined) data.status = input.status;
      if (Object.hasOwn(input, "dueDate")) data.dueDate = toDate(input.dueDate);
      if (isCreator && Object.hasOwn(input, "assigneeId")) {
        data.assigneeId = input.assigneeId ?? null;
      }

      try {
        return toTaskRecord(await dependencies.tasks.update(taskId, data));
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2003"
        ) {
          throw new AppError(404, "ASSIGNEE_NOT_FOUND", "No se encontró el usuario asignado.");
        }
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2025"
        ) {
          throw new AppError(404, "TASK_NOT_FOUND", "No se encontró la tarea.");
        }
        throw error;
      }
    },

    async delete(taskId: string, userId: string): Promise<void> {
      const task = await findVisibleTask(taskId, userId);
      if (task.creatorId !== userId) {
        throw new AppError(403, "TASK_DELETE_FORBIDDEN", "Solo quien creó la tarea puede eliminarla.");
      }
      try {
        await dependencies.tasks.delete(taskId);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2025"
        ) {
          throw new AppError(404, "TASK_NOT_FOUND", "No se encontró la tarea.");
        }
        throw error;
      }
    },
  };
}

export const taskService = createTaskService({
  tasks: prismaTaskRepository,
  now: () => new Date(),
});
