"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  sessionResponseSchema,
  type PublicUser,
} from "@/lib/validations/auth";

type SessionState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; user: PublicUser }
  | { status: "error"; message: string };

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
  return "No se pudo consultar la sesión.";
}

export function SessionActions() {
  const router = useRouter();
  const [session, setSession] = useState<SessionState>({ status: "loading" });

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const payload: unknown = await response.json();
        if (!active) return;

        if (response.status === 401) {
          setSession({ status: "anonymous" });
          return;
        }
        if (!response.ok) {
          setSession({ status: "error", message: getResponseMessage(payload) });
          return;
        }

        const parsed = sessionResponseSchema.safeParse(payload);
        if (!parsed.success) {
          setSession({ status: "error", message: "La respuesta de sesión no es válida." });
          return;
        }
        setSession({ status: "authenticated", user: parsed.data.user });
      } catch {
        if (active) {
          setSession({ status: "error", message: "No se pudo conectar con el servidor." });
        }
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setSession({ status: "error", message: "No se pudo cerrar la sesión." });
        return;
      }
      setSession({ status: "anonymous" });
      router.refresh();
    } catch {
      setSession({ status: "error", message: "No se pudo conectar con el servidor." });
    }
  }

  if (session.status === "loading") {
    return <span className="text-sm text-stone-500">Cargando sesión...</span>;
  }
  if (session.status === "authenticated") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-stone-600">{session.user.name}</span>
        <Link
          className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
          href="/tasks"
        >
          Mis tareas
        </Link>
        <Link
          className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50"
          href="/profile"
        >
          Perfil
        </Link>
        <button
          className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50"
          onClick={logout}
          type="button"
        >
          Cerrar sesión
        </button>
      </div>
    );
  }
  if (session.status === "error") {
    return (
      <p className="text-sm text-red-700" role="alert">
        {session.message}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Link
        className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50"
        href="/login"
      >
        Iniciar sesión
      </Link>
      <Link
        className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900"
        href="/register"
      >
        Crear cuenta
      </Link>
    </div>
  );
}
