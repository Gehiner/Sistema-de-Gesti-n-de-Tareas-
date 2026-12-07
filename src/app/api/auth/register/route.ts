import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { assertAuthConfiguration, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validations/auth";
import { authService } from "@/services/auth";

export async function POST(request: Request) {
  try {
    assertAuthConfiguration();
    const input = registerSchema.parse(await request.json());
    const user = await authService.register(input);
    const response = NextResponse.json({ user }, { status: 201 });
    await setSessionCookie(response, user.id);
    return response;
  } catch (error) {
    return apiErrorResponse(error);
  }
}
