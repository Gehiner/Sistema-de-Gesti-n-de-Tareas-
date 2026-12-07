import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { getSessionUserId } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { authService } from "@/services/auth";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      throw new AppError(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
    }

    const user = await authService.getPublicUserById(userId);
    if (!user) {
      throw new AppError(401, "UNAUTHENTICATED", "La sesión ya no es válida.");
    }
    return NextResponse.json({ user });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
