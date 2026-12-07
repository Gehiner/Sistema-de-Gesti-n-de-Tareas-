import { SessionActions } from "@/components/session-actions";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-6 py-16 text-stone-900">
      <section className="w-full max-w-2xl rounded-3xl border border-stone-200 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold tracking-wide text-emerald-700">
          PLÁSTICOS SUSTENTABLES
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          Gestión de tareas
        </h1>
        <p className="mt-4 max-w-xl leading-7 text-stone-600">
          Organiza el trabajo del equipo, asigna responsabilidades y da
          seguimiento a cada tarea en un solo lugar.
        </p>
        <div className="mt-8">
          <SessionActions />
        </div>
      </section>
    </main>
  );
}
