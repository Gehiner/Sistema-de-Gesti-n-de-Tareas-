import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";

export function apiErrorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }

  if (error instanceof z.ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Revisa los datos ingresados.",
          details: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      { status: 400 },
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "El cuerpo JSON no es válido." } },
      { status: 400 },
    );
  }

  console.error("Error inesperado en un endpoint:", error);
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Ocurrió un error interno." } },
    { status: 500 },
  );
}
