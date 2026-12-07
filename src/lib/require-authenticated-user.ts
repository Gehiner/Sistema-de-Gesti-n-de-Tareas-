import { authService } from "@/services/auth";
import { getSessionUserId } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export async function requireAuthenticatedUser() {
  const userId = await getSessionUserId();
  if (!userId) {
    throw new AppError(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  }

  const user = await authService.getPublicUserById(userId);
  if (!user) {
    throw new AppError(401, "UNAUTHENTICATED", "La sesión ya no es válida.");
  }
  return user;
}
