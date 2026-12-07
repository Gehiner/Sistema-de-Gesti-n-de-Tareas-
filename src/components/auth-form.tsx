"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { loginSchema, registerSchema } from "@/lib/validations/auth";

type AuthFormProps = {
  mode: "login" | "register";
};

type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

function getResponseMessage(payload: unknown) {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "object" &&
    payload.error !== null &&
    "message" in payload.error &&
    typeof payload.error.message === "string"
  ) {
    return payload.error.message;
  }
  return "No se pudo completar la solicitud.";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError("");

    const formData = new FormData(event.currentTarget);
    const input = isRegister
      ? {
          name: formData.get("name"),
          email: formData.get("email"),
          password: formData.get("password"),
        }
      : {
          email: formData.get("email"),
          password: formData.get("password"),
        };
    const schema = isRegister ? registerSchema : loginSchema;
    const parsed = schema.safeParse(input);

    if (!parsed.success) {
      const nextErrors: FieldErrors = {
      };
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          (field === "name" || field === "email" || field === "password") &&
          !nextErrors[field]
        ) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        setFormError(getResponseMessage(payload));
        return;
      }

      router.replace("/tasks");
      router.refresh();
    } catch {
      setFormError("No se pudo conectar con el servidor. Inténtalo nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-sm">
      <p className="text-sm font-semibold tracking-wide text-emerald-700">
        PLÁSTICOS SUSTENTABLES
      </p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        {isRegister ? "Crear cuenta" : "Iniciar sesión"}
      </h1>
      <p className="mt-2 text-sm leading-6 text-stone-600">
        {isRegister
          ? "Regístrate para organizar y dar seguimiento a tus tareas."
          : "Ingresa con tu cuenta para continuar."}
      </p>

      <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
        {isRegister && (
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="name">
              Nombre
            </label>
            <input
              autoComplete="name"
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
              id="name"
              name="name"
              required
            />
            {fieldErrors.name && <p className="mt-1 text-sm text-red-700">{fieldErrors.name}</p>}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="email">
            Correo electrónico
          </label>
          <input
            autoComplete="email"
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            id="email"
            name="email"
            required
            type="email"
          />
          {fieldErrors.email && <p className="mt-1 text-sm text-red-700">{fieldErrors.email}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="password">
            Contraseña
          </label>
          <input
            autoComplete={isRegister ? "new-password" : "current-password"}
            className="w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
            id="password"
            name="password"
            required
            type="password"
          />
          {isRegister && (
            <p className="mt-1 text-xs text-stone-500">
              Mínimo 8 caracteres, con mayúscula, minúscula y número.
            </p>
          )}
          {fieldErrors.password && (
            <p className="mt-1 text-sm text-red-700">{fieldErrors.password}</p>
          )}
        </div>

        {formError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
            {formError}
          </p>
        )}

        <button
          className="w-full rounded-xl bg-emerald-800 px-4 py-3 font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting
            ? "Procesando..."
            : isRegister
              ? "Crear cuenta"
              : "Iniciar sesión"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        {isRegister ? "¿Ya tienes una cuenta?" : "¿Aún no tienes una cuenta?"}{" "}
        <Link
          className="font-medium text-emerald-800 underline-offset-4 hover:underline"
          href={isRegister ? "/login" : "/register"}
        >
          {isRegister ? "Inicia sesión" : "Regístrate"}
        </Link>
      </p>
    </section>
  );
}
