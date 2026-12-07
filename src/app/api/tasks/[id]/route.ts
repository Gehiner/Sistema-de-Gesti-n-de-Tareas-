import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api-response";
import { requireAuthenticatedUser } from "@/lib/require-authenticated-user";
import { taskUpdateSchema } from "@/lib/validations/tasks";
import { taskService } from "@/services/tasks";

type TaskRouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: TaskRouteContext) {
  try {
    const user = await requireAuthenticatedUser();
    const { id } = await params;
    const task = await taskService.getForUser(id, user.id);
    return NextResponse.json({ task });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: TaskRouteContext) {
  try {
    const user = await requireAuthenticatedUser();
    const { id } = await params;
    const input = taskUpdateSchema.parse(await request.json());
    const task = await taskService.update(id, input, user.id);
    return NextResponse.json({ task });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: TaskRouteContext) {
  try {
    const user = await requireAuthenticatedUser();
    const { id } = await params;
    await taskService.delete(id, user.id);
    return NextResponse.json({ message: "Tarea eliminada." });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
