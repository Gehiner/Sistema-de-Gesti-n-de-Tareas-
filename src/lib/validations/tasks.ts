import { z } from "zod";
import { publicUserSchema } from "@/lib/validations/auth";

export const taskPrioritySchema = z.enum(["BAJA", "MEDIA", "ALTA"]);
export const taskStatusSchema = z.enum([
  "PENDIENTE",
  "EN_PROGRESO",
  "COMPLETADA",
]);
export const taskViewSchema = z.enum(["all", "pending", "completed"]);

const taskTitleSchema = z
  .string()
  .trim()
  .min(1, "El título es obligatorio.")
  .max(160, "El título no puede superar 160 caracteres.");

const taskDescriptionSchema = z
  .string()
  .trim()
  .max(5000, "La descripción no puede superar 5000 caracteres.");

const dueDateSchema = z.string().datetime({ offset: true });
const assigneeIdSchema = z.string().min(1);

export const taskCreateSchema = z
  .object({
    title: taskTitleSchema,
    description: taskDescriptionSchema.default(""),
    priority: taskPrioritySchema.default("MEDIA"),
    dueDate: dueDateSchema.nullable().optional(),
    assigneeId: assigneeIdSchema.nullable().optional(),
  })
  .strict();

export const taskUpdateSchema = z
  .object({
    title: taskTitleSchema.optional(),
    description: taskDescriptionSchema.optional(),
    priority: taskPrioritySchema.optional(),
    status: taskStatusSchema.optional(),
    dueDate: dueDateSchema.nullable().optional(),
    assigneeId: assigneeIdSchema.nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Debes enviar al menos un campo para actualizar.",
  });

export const taskResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  priority: taskPrioritySchema,
  status: taskStatusSchema,
  dueDate: z.iso.datetime().nullable(),
  creatorId: z.string(),
  assigneeId: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  creator: publicUserSchema,
  assignee: publicUserSchema.nullable(),
});

export const tasksResponseSchema = z.object({
  tasks: z.array(taskResponseSchema),
});

export const taskFiltersSchema = z
  .object({
    view: taskViewSchema.default("all"),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeId: z.union([z.literal("UNASSIGNED"), z.string().min(1)]).optional(),
    q: z.string().trim().max(160).optional(),
  })
  .strict();

export const assignableUsersResponseSchema = z.object({
  users: z.array(publicUserSchema),
});

export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type TaskPriority = z.infer<typeof taskPrioritySchema>;
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskRecord = z.infer<typeof taskResponseSchema>;
export type TaskFilters = z.infer<typeof taskFiltersSchema>;
export type TaskView = z.infer<typeof taskViewSchema>;
