"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  assignableUsersResponseSchema,
  taskFiltersSchema,
  taskPrioritySchema,
  taskStatusSchema,
  tasksResponseSchema,
  type TaskPriority,
  type TaskRecord,
  type TaskStatus,
  type TaskView,
} from "@/lib/validations/tasks";
import type { PublicUser } from "@/lib/validations/auth";

type TaskDraft = {
  id?: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  assigneeId: string;
};

type TaskFilterControls = {
  status: "" | TaskStatus;
  priority: "" | TaskPriority;
  assigneeId: string;
  q: string;
};

const emptyFilters: TaskFilterControls = {
  status: "",
  priority: "",
  assigneeId: "",
  q: "",
};

const priorityLabels: Record<TaskPriority, string> = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
};

const statusLabels: Record<TaskStatus, string> = {
  PENDIENTE: "Pendiente",
  EN_PROGRESO: "En progreso",
  COMPLETADA: "Completada",
};

function emptyDraft(): TaskDraft {
  return {
    title: "",
    description: "",
    priority: "MEDIA",
    dueDate: "",
    assigneeId: "",
  };
}

function toLocalDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

async function responseMessage(response: Response) {
  try {
    const payload: unknown = await response.json();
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
  } catch {
    return "El servidor devolvió una respuesta no válida.";
  }
  return "No se pudo completar la operación.";
}

class TaskRequestError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
  }
}

async function fetchTaskData(view: TaskView, filters: TaskFilterControls) {
  const query = new URLSearchParams({ view });
  if (filters.status) query.set("status", filters.status);
  if (filters.priority) query.set("priority", filters.priority);
  if (filters.assigneeId) query.set("assigneeId", filters.assigneeId);
  if (filters.q.trim()) query.set("q", filters.q.trim());

  const [tasksResponse, usersResponse] = await Promise.all([
    fetch(`/api/tasks?${query.toString()}`, { cache: "no-store" }),
    fetch("/api/users", { cache: "no-store" }),
  ]);
  if (tasksResponse.status === 401 || usersResponse.status === 401) {
    throw new TaskRequestError("Inicia sesión para ver tus tareas.", 401);
  }
  if (!tasksResponse.ok) {
    throw new TaskRequestError(await responseMessage(tasksResponse));
  }
  if (!usersResponse.ok) {
    throw new TaskRequestError(await responseMessage(usersResponse));
  }

  const [tasksPayload, usersPayload]: [unknown, unknown] = await Promise.all([
    tasksResponse.json(),
    usersResponse.json(),
  ]);
  const parsedTasks = tasksResponseSchema.safeParse(tasksPayload);
  const parsedUsers = assignableUsersResponseSchema.safeParse(usersPayload);
  if (!parsedTasks.success || !parsedUsers.success) {
    throw new TaskRequestError("El servidor devolvió datos que no tienen el formato esperado.");
  }
  return { tasks: parsedTasks.data.tasks, users: parsedUsers.data.users };
}

export function TaskBoard({
  currentUserId,
  view = "all",
}: {
  currentUserId: string;
  view?: TaskView;
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [filters, setFilters] = useState<TaskFilterControls>(emptyFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadData(
    selectedView: TaskView = view,
    selectedFilters: TaskFilterControls = filters,
  ) {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const data = await fetchTaskData(selectedView, selectedFilters);
      setTasks(data.tasks);
      setUsers(data.users);
    } catch (error) {
      if (error instanceof TaskRequestError && error.status === 401) {
        router.replace("/login");
        return;
      }
      setErrorMessage(
        error instanceof TaskRequestError
          ? error.message
          : "No se pudo conectar con el servidor.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const data = await fetchTaskData(view, emptyFilters);
        if (active) {
          setTasks(data.tasks);
          setUsers(data.users);
        }
      } catch (error) {
        if (!active) return;
        if (error instanceof TaskRequestError && error.status === 401) {
          router.replace("/login");
        } else {
          setErrorMessage(
            error instanceof TaskRequestError
              ? error.message
              : "No se pudo conectar con el servidor.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadInitialData();
    return () => {
      active = false;
    };
  }, [router, view]);

  function startEditing(task: TaskRecord) {
    setErrorMessage("");
    setDraft({
      id: task.id,
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: toLocalDateTime(task.dueDate),
      assigneeId: task.assigneeId ?? "",
    });
  }

  async function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setIsSaving(true);
    setErrorMessage("");

    try {
      const response = await fetch(
        draft.id ? `/api/tasks/${draft.id}` : "/api/tasks",
        {
          method: draft.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: draft.title,
            description: draft.description,
            priority: draft.priority,
            dueDate: draft.dueDate ? new Date(draft.dueDate).toISOString() : null,
            assigneeId: draft.assigneeId || null,
          }),
        },
      );
      if (!response.ok) {
        setErrorMessage(await responseMessage(response));
        return;
      }
      setDraft(null);
      await loadData();
    } catch {
      setErrorMessage("No se pudo conectar con el servidor.");
    } finally {
      setIsSaving(false);
    }
  }

  async function changeStatus(taskId: string, status: TaskStatus) {
    setErrorMessage("");
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        setErrorMessage(await responseMessage(response));
        return;
      }
      await loadData();
    } catch {
      setErrorMessage("No se pudo conectar con el servidor.");
    }
  }

  async function deleteTask(task: TaskRecord) {
    if (!window.confirm(`¿Eliminar la tarea "${task.title}"?`)) return;
    setErrorMessage("");
    try {
      const response = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!response.ok) {
        setErrorMessage(await responseMessage(response));
        return;
      }
      await loadData();
    } catch {
      setErrorMessage("No se pudo conectar con el servidor.");
    }
  }

  function updateDraft<Key extends keyof TaskDraft>(key: Key, value: TaskDraft[Key]) {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 text-stone-900 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link className="text-sm font-semibold tracking-wide text-emerald-700" href="/">
              PLÁSTICOS SUSTENTABLES
            </Link>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              {view === "completed"
                ? "Tareas completadas"
                : view === "pending"
                  ? "Tareas pendientes"
                  : "Tareas"}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium hover:bg-stone-50"
              href="/profile"
            >
              Perfil
            </Link>
            <button
              className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
              onClick={() => {
                setErrorMessage("");
                setDraft(emptyDraft());
              }}
              type="button"
            >
              Crear tarea
            </button>
          </div>
        </header>

        <nav aria-label="Vistas de tareas" className="mt-6 flex flex-wrap gap-2">
          {[
            { href: "/tasks", label: "Todas", selected: view === "all" },
            { href: "/tasks/pending", label: "Pendientes", selected: view === "pending" },
            { href: "/tasks/completed", label: "Completadas", selected: view === "completed" },
          ].map((item) => (
            <Link
              aria-current={item.selected ? "page" : undefined}
              className={
                item.selected
                  ? "rounded-full bg-emerald-800 px-4 py-2 text-sm font-medium text-white"
                  : "rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
              }
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {errorMessage && (
          <p className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {errorMessage}
          </p>
        )}

        <form
          className="mt-6 grid gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = taskFiltersSchema.safeParse({
              view,
              ...(filters.status ? { status: filters.status } : {}),
              ...(filters.priority ? { priority: filters.priority } : {}),
              ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
              ...(filters.q.trim() ? { q: filters.q.trim() } : {}),
            });
            if (!parsed.success) {
              setErrorMessage("Los filtros seleccionados no son válidos.");
              return;
            }
            void loadData(parsed.data.view, {
              status: parsed.data.status ?? "",
              priority: parsed.data.priority ?? "",
              assigneeId: parsed.data.assigneeId ?? "",
              q: parsed.data.q ?? "",
            });
          }}
        >
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-sm font-medium" htmlFor="task-search">
              Buscar
            </label>
            <input
              className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
              id="task-search"
              maxLength={160}
              onChange={(event) =>
                setFilters((current) => ({ ...current, q: event.target.value }))
              }
              placeholder="Título o descripción"
              type="search"
              value={filters.q}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="filter-status">
              Estado
            </label>
            <select
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5"
              id="filter-status"
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status: event.target.value
                    ? taskStatusSchema.parse(event.target.value)
                    : "",
                }))
              }
              value={filters.status}
            >
              <option value="">Todos los estados</option>
              {taskStatusSchema.options.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="filter-priority">
              Prioridad
            </label>
            <select
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5"
              id="filter-priority"
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  priority: event.target.value
                    ? taskPrioritySchema.parse(event.target.value)
                    : "",
                }))
              }
              value={filters.priority}
            >
              <option value="">Todas las prioridades</option>
              {taskPrioritySchema.options.map((priority) => (
                <option key={priority} value={priority}>
                  {priorityLabels[priority]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="filter-assignee">
              Asignado a
            </label>
            <select
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5"
              id="filter-assignee"
              onChange={(event) =>
                setFilters((current) => ({ ...current, assigneeId: event.target.value }))
              }
              value={filters.assigneeId}
            >
              <option value="">Cualquier asignación</option>
              <option value={currentUserId}>Asignadas a mí</option>
              <option value="UNASSIGNED">Sin asignar</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-5">
            <button
              className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
              type="submit"
            >
              Aplicar filtros
            </button>
            <button
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium hover:bg-stone-50"
              onClick={() => {
                setFilters(emptyFilters);
                void loadData(view, emptyFilters);
              }}
              type="button"
            >
              Limpiar
            </button>
          </div>
        </form>

        {draft && (
          <form
            className="mt-8 grid gap-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-7"
            onSubmit={saveTask}
          >
            <h2 className="text-xl font-semibold sm:col-span-2">
              {draft.id ? "Editar tarea" : "Nueva tarea"}
            </h2>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium" htmlFor="task-title">
                Título
              </label>
              <input
                autoFocus
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                id="task-title"
                maxLength={160}
                onChange={(event) => updateDraft("title", event.target.value)}
                required
                value={draft.title}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium" htmlFor="task-description">
                Descripción
              </label>
              <textarea
                className="min-h-28 w-full rounded-xl border border-stone-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                id="task-description"
                maxLength={5000}
                onChange={(event) => updateDraft("description", event.target.value)}
                value={draft.description}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="task-priority">
                Prioridad
              </label>
              <select
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5"
                id="task-priority"
                onChange={(event) =>
                  updateDraft("priority", taskPrioritySchema.parse(event.target.value))
                }
                value={draft.priority}
              >
                {taskPrioritySchema.options.map((priority) => (
                  <option key={priority} value={priority}>
                    {priorityLabels[priority]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="task-due-date">
                Fecha límite
              </label>
              <input
                className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                id="task-due-date"
                onChange={(event) => updateDraft("dueDate", event.target.value)}
                type="datetime-local"
                value={draft.dueDate}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium" htmlFor="task-assignee">
                Asignar a
              </label>
              <select
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5"
                id="task-assignee"
                onChange={(event) => updateDraft("assigneeId", event.target.value)}
                value={draft.assigneeId}
              >
                <option value="">Sin asignar</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? "Guardando..." : "Guardar tarea"}
              </button>
              <button
                className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-medium hover:bg-stone-50"
                onClick={() => setDraft(null)}
                type="button"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <section aria-label="Lista de tareas" className="mt-8">
          {isLoading ? (
            <p className="py-12 text-center text-stone-500">Cargando tareas...</p>
          ) : tasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
              <p className="font-medium">Todavía no hay tareas para mostrar.</p>
              <p className="mt-2 text-sm text-stone-500">
                Crea una tarea o espera a que alguien te asigne una.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {tasks.map((task) => {
                const isCreator = task.creatorId === currentUserId;
                const canChangeStatus = isCreator || task.assigneeId === currentUserId;
                const status = taskStatusSchema.parse(task.status);
                const priority = taskPrioritySchema.parse(task.priority);
                return (
                  <li
                    className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
                    key={task.id}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-semibold">{task.title}</h2>
                          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                            Prioridad {priorityLabels[priority]}
                          </span>
                        </div>
                        {task.description && (
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-600">
                            {task.description}
                          </p>
                        )}
                        <p className="mt-3 text-xs text-stone-500">
                          Creada por {task.creator.name}
                          {task.assignee ? ` · Asignada a ${task.assignee.name}` : " · Sin asignar"}
                          {task.dueDate
                            ? ` · Límite ${new Date(task.dueDate).toLocaleString()}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {isCreator && (
                          <>
                            <button
                              className="rounded-lg border border-stone-300 px-3 py-2 text-sm hover:bg-stone-50"
                              onClick={() => startEditing(task)}
                              type="button"
                            >
                              Editar
                            </button>
                            <button
                              className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                              onClick={() => void deleteTask(task)}
                              type="button"
                            >
                              Eliminar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <label className="text-sm font-medium" htmlFor={`status-${task.id}`}>
                        Estado
                      </label>
                      <select
                        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm disabled:bg-stone-100 disabled:text-stone-500"
                        disabled={!canChangeStatus}
                        id={`status-${task.id}`}
                        onChange={(event) =>
                          void changeStatus(task.id, taskStatusSchema.parse(event.target.value))
                        }
                        value={status}
                      >
                        {taskStatusSchema.options.map((option) => (
                          <option key={option} value={option}>
                            {statusLabels[option]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
