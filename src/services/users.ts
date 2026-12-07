import { Prisma, type User } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { PublicUser } from "@/lib/validations/auth";
import type {
  ChangePasswordInput,
  ProfileUpdateInput,
} from "@/lib/validations/auth";

type StoredUser = Pick<User, "id" | "name" | "email" | "passwordHash">;
type ProfileData = Partial<Pick<User, "name" | "email">> & { updatedAt: Date };

export interface UserRepository {
  listAssignable(excludingUserId: string): Promise<PublicUser[]>;
  findById(id: string): Promise<StoredUser | null>;
  findByEmail(email: string): Promise<Pick<User, "id"> | null>;
  updateProfile(id: string, data: ProfileData): Promise<PublicUser>;
  updatePassword(id: string, passwordHash: string, updatedAt: Date): Promise<void>;
}

export interface UserServiceDependencies {
  users: UserRepository;
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, passwordHash: string): Promise<boolean>;
  now(): Date;
}

const prismaUserRepository: UserRepository = {
  listAssignable: (excludingUserId) =>
    prisma.user.findMany({
      where: { id: { not: excludingUserId } },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  findById: (id) => prisma.user.findUnique({ where: { id } }),
  findByEmail: (email) =>
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
  updateProfile: (id, data) =>
    prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, email: true },
    }),
  updatePassword: async (id, passwordHash, updatedAt) => {
    await prisma.user.update({
      where: { id },
      data: { passwordHash, updatedAt },
      select: { id: true },
    });
  },
};

const defaultDependencies: UserServiceDependencies = {
  users: prismaUserRepository,
  hashPassword: (password) => hash(password, 12),
  verifyPassword: (password, passwordHash) => compare(password, passwordHash),
  now: () => new Date(),
};

export function createUserService(dependencies: UserServiceDependencies) {
  return {
    listAssignableUsers(userId: string) {
      return dependencies.users.listAssignable(userId);
    },

    async getProfile(userId: string): Promise<PublicUser> {
      const user = await dependencies.users.findById(userId);
      if (!user) {
        throw new AppError(404, "USER_NOT_FOUND", "No se encontró el usuario.");
      }
      return { id: user.id, name: user.name, email: user.email };
    },

    async updateProfile(
      userId: string,
      input: ProfileUpdateInput,
    ): Promise<PublicUser> {
      const currentUser = await dependencies.users.findById(userId);
      if (!currentUser) {
        throw new AppError(404, "USER_NOT_FOUND", "No se encontró el usuario.");
      }

      if (input.email && input.email !== currentUser.email) {
        const existingUser = await dependencies.users.findByEmail(input.email);
        if (existingUser && existingUser.id !== userId) {
          throw new AppError(409, "EMAIL_IN_USE", "Ya existe una cuenta con ese correo.");
        }
      }

      try {
        return await dependencies.users.updateProfile(userId, {
          ...input,
          updatedAt: dependencies.now(),
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          throw new AppError(409, "EMAIL_IN_USE", "Ya existe una cuenta con ese correo.");
        }
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2025"
        ) {
          throw new AppError(404, "USER_NOT_FOUND", "No se encontró el usuario.");
        }
        throw error;
      }
    },

    async changePassword(
      userId: string,
      input: ChangePasswordInput,
    ): Promise<void> {
      const user = await dependencies.users.findById(userId);
      if (!user) {
        throw new AppError(404, "USER_NOT_FOUND", "No se encontró el usuario.");
      }
      if (!(await dependencies.verifyPassword(input.currentPassword, user.passwordHash))) {
        throw new AppError(401, "INVALID_CURRENT_PASSWORD", "La contraseña actual no es válida.");
      }

      const passwordHash = await dependencies.hashPassword(input.newPassword);
      try {
        await dependencies.users.updatePassword(
          userId,
          passwordHash,
          dependencies.now(),
        );
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2025"
        ) {
          throw new AppError(404, "USER_NOT_FOUND", "No se encontró el usuario.");
        }
        throw error;
      }
    },
  };
}

export const userService = createUserService(defaultDependencies);
