import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/lib/require-authenticated-user";
import { taskCreateSchema, taskFiltersSchema } from "@/lib/validations/tasks";
import { taskService } from "@/services/tasks";

export async function GET(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const url = new URL(request.url);
    const filters = taskFiltersSchema.parse({
      view: url.searchParams.get("view") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      priority: url.searchParams.get("priority") ?? undefined,
      assigneeId: url.searchParams.get("assigneeId") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
    });
    const tasks = await taskService.listForUser(user.id, filters);
    return NextResponse.json({ tasks });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedUser();
    const input = taskCreateSchema.parse(await request.json());
    const task = await taskService.create(input, user.id);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
