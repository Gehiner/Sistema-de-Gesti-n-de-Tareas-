import { Prisma, type User } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import type { LoginInput, RegisterInput } from "@/lib/validations/auth";

type AuthUser = Pick<User, "id" | "name" | "email" | "passwordHash">;
type PublicUser = Omit<AuthUser, "passwordHash">;

export interface AuthRepository {
  findByEmail(email: string): Promise<AuthUser | null>;
  findById(id: string): Promise<AuthUser | null>;
  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
    updatedAt: Date;
  }): Promise<AuthUser>;
}

export interface AuthServiceDependencies {
  users: AuthRepository;
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, passwordHash: string): Promise<boolean>;
  now(): Date;
}

const prismaAuthRepository: AuthRepository = {
  findByEmail: (email) => prisma.user.findUnique({ where: { email } }),
  findById: (id) => prisma.user.findUnique({ where: { id } }),
  create: (data) => prisma.user.create({ data }),
};

const defaultDependencies: AuthServiceDependencies = {
  users: prismaAuthRepository,
  hashPassword: (password) => hash(password, 12),
  verifyPassword: (password, passwordHash) => compare(password, passwordHash),
  now: () => new Date(),
};

function toPublicUser(user: AuthUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export function createAuthService(dependencies: AuthServiceDependencies) {
  return {
    async register(input: RegisterInput): Promise<PublicUser> {
      if (await dependencies.users.findByEmail(input.email)) {
        throw new AppError(409, "EMAIL_IN_USE", "Ya existe una cuenta con ese correo.");
      }

      const timestamp = dependencies.now();
      const passwordHash = await dependencies.hashPassword(input.password);

      try {
        const user = await dependencies.users.create({
          name: input.name,
          email: input.email,
          passwordHash,
          createdAt: timestamp,
          updatedAt: timestamp,
        });
        return toPublicUser(user);
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          throw new AppError(409, "EMAIL_IN_USE", "Ya existe una cuenta con ese correo.");
        }
        throw error;
      }
    },

    async login(input: LoginInput): Promise<PublicUser> {
      const user = await dependencies.users.findByEmail(input.email);
      if (!user || !(await dependencies.verifyPassword(input.password, user.passwordHash))) {
        throw new AppError(401, "INVALID_CREDENTIALS", "El correo o la contraseña no son válidos.");
      }
      return toPublicUser(user);
    },

    async getPublicUserById(id: string): Promise<PublicUser | null> {
      const user = await dependencies.users.findById(id);
      return user ? toPublicUser(user) : null;
    },
  };
}

export const authService = createAuthService(defaultDependencies);
