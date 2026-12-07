import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/lib/require-authenticated-user";
import { userService } from "@/services/users";

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const users = await userService.listAssignableUsers(user.id);
    return NextResponse.json({ users });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
