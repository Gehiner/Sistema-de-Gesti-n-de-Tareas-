import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/lib/require-authenticated-user";
import { profileUpdateSchema } from "@/lib/validations/auth";
import { userService } from "@/services/users";

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const profile = await userService.getProfile(user.id);
    return NextResponse.json({ user: profile });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const input = profileUpdateSchema.parse(await request.json());
    const profile = await userService.updateProfile(user.id, input);
    return NextResponse.json({ user: profile });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
