import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/lib/require-authenticated-user";
import { changePasswordSchema } from "@/lib/validations/auth";
import { userService } from "@/services/users";

export async function PATCH(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const input = changePasswordSchema.parse(await request.json());
    await userService.changePassword(user.id, input);
    return NextResponse.json({ message: "La contraseña se actualizó correctamente." });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
