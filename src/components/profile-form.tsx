"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  changePasswordSchema,
  profileUpdateSchema,
  publicUserSchema,
  type PublicUser,
} from "@/lib/validations/auth";

function getErrorMessage(payload: unknown) {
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

async function readPayload(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error("El servidor devolvió una respuesta no válida.");
  }
}

export function ProfileForm({ initialUser }: { initialUser: PublicUser }) {
  const [user, setUser] = useState(initialUser);
  const [name, setName] = useState(initialUser.name);
  const [email, setEmail] = useState(initialUser.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    const parsed = profileUpdateSchema.safeParse({ name, email });
    if (!parsed.success) {
      setProfileError(parsed.error.issues[0]?.message ?? "Los datos del perfil no son válidos.");
      return;
    }

    setSavingProfile(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await readPayload(response);
      if (!response.ok) {
        setProfileError(getErrorMessage(payload));
        return;
      }

      const updatedUser =
        typeof payload === "object" && payload !== null && "user" in payload
          ? publicUserSchema.safeParse(payload.user)
          : null;
      if (!updatedUser || !updatedUser.success) {
        setProfileError("El servidor devolvió un perfil con formato no válido.");
        return;
      }
      setUser(updatedUser.data);
      setName(updatedUser.data.name);
      setEmail(updatedUser.data.email);
      setProfileMessage("El perfil se actualizó correctamente.");
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : "No se pudo conectar con el servidor.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (newPassword !== confirmPassword) {
      setPasswordError("La confirmación no coincide con la nueva contraseña.");
      return;
    }

    const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
    if (!parsed.success) {
      setPasswordError(
        parsed.error.issues[0]?.message ?? "Los datos de contraseña no son válidos.",
      );
      return;
    }

    setSavingPassword(true);
    try {
      const response = await fetch("/api/profile/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const payload = await readPayload(response);
      if (!response.ok) {
        setPasswordError(getErrorMessage(payload));
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage("La contraseña se actualizó correctamente.");
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "No se pudo conectar con el servidor.",
      );
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 text-stone-900 sm:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link className="text-sm font-semibold tracking-wide text-emerald-700" href="/">
              PLÁSTICOS SUSTENTABLES
            </Link>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Mi perfil</h1>
          </div>
          <Link
            className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-stone-50"
            href="/tasks"
          >
            Volver a tareas
          </Link>
        </header>

        <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold">Datos personales</h2>
          <p className="mt-2 text-sm text-stone-600">Sesión iniciada como {user.email}</p>
          <form className="mt-6 space-y-5" onSubmit={saveProfile}>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="profile-name">
                Nombre
              </label>
              <input
                autoComplete="name"
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                id="profile-name"
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="profile-email">
                Correo electrónico
              </label>
              <input
                autoComplete="email"
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                id="profile-email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </div>
            {profileError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {profileError}
              </p>
            )}
            {profileMessage && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
                {profileMessage}
              </p>
            )}
            <button
              className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
              disabled={savingProfile}
              type="submit"
            >
              {savingProfile ? "Guardando..." : "Guardar perfil"}
            </button>
          </form>
        </section>

        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold">Cambiar contraseña</h2>
          <form className="mt-6 space-y-5" onSubmit={changePassword}>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="current-password">
                Contraseña actual
              </label>
              <input
                autoComplete="current-password"
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                id="current-password"
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                type="password"
                value={currentPassword}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="new-password">
                Nueva contraseña
              </label>
              <input
                autoComplete="new-password"
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                id="new-password"
                onChange={(event) => setNewPassword(event.target.value)}
                required
                type="password"
                value={newPassword}
              />
              <p className="mt-1 text-xs text-stone-500">
                Mínimo 8 caracteres, con mayúscula, minúscula y número.
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="confirm-password">
                Confirmar nueva contraseña
              </label>
              <input
                autoComplete="new-password"
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                id="confirm-password"
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                type="password"
                value={confirmPassword}
              />
            </div>
            {passwordError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {passwordError}
              </p>
            )}
            {passwordMessage && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
                {passwordMessage}
              </p>
            )}
            <button
              className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
              disabled={savingPassword}
              type="submit"
            >
              {savingPassword ? "Actualizando..." : "Actualizar contraseña"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
