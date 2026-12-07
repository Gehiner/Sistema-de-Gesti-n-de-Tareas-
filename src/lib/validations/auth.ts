import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres.").max(80),
  email: z.string().trim().email("Ingresa un correo válido.").max(254).transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .regex(/[A-Z]/, "La contraseña debe incluir una mayúscula.")
    .regex(/[a-z]/, "La contraseña debe incluir una minúscula.")
    .regex(/[0-9]/, "La contraseña debe incluir un número."),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo válido.").max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1, "Ingresa tu contraseña."),
});

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, "El nombre debe tener al menos 2 caracteres.").max(80).optional(),
    email: z
      .string()
      .trim()
      .email("Ingresa un correo válido.")
      .max(254)
      .transform((value) => value.toLowerCase())
      .optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Debes enviar al menos un campo para actualizar.",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual."),
    newPassword: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres.")
      .regex(/[A-Z]/, "La contraseña debe incluir una mayúscula.")
      .regex(/[a-z]/, "La contraseña debe incluir una minúscula.")
      .regex(/[0-9]/, "La contraseña debe incluir un número."),
  })
  .strict()
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: "La nueva contraseña debe ser distinta de la actual.",
    path: ["newPassword"],
  });

export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
});

export const sessionResponseSchema = z.object({
  user: publicUserSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type PublicUser = z.infer<typeof publicUserSchema>;
