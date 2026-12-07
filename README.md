# Sistema de Gestión de Tareas — Plásticos Sustentables

Aplicación web para organizar, asignar y dar seguimiento a tareas de un equipo.

## Requisitos

- Node.js 20.9 o posterior
- npm

La aplicación utiliza Next.js App Router, TypeScript estricto, Tailwind CSS, Prisma y SQLite. SQLite guarda la base de datos en un archivo local; no hace falta instalar un servidor de base de datos.

## Instalación y configuración

```powershell
npm install
Copy-Item .env.example .env
```

Edita `.env` y reemplaza `JWT_SECRET` por una cadena aleatoria de al menos 32 caracteres. `DATABASE_URL` apunta por defecto a `prisma/dev.db`; la ruta es relativa a `prisma/schema.prisma`.

Variables disponibles:

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | URL SQLite usada por Prisma, por ejemplo `file:./dev.db`. |
| `JWT_SECRET` | Secreto de firma de las sesiones JWT; usa un valor privado y aleatorio. |

## Base de datos y datos de ejemplo

Aplica las migraciones y carga el seed:

```powershell
npm run db:migrate
npm run db:seed
```

El seed es repetible: crea o actualiza tres cuentas y cuatro tareas con prioridades, asignaciones, fechas y estados distintos.

| Usuario | Correo | Contraseña inicial |
| --- | --- | --- |
| Ana Perez | `ana@plasticosustentables.test` | `AnaPlastico2026` |
| Luis Gomez | `luis@plasticosustentables.test` | `LuisPlastico2026` |
| Sofia Rojas | `sofia@plasticosustentables.test` | `SofiaPlastico2026` |

Estas credenciales son exclusivamente para desarrollo local. El seed restablece las contraseñas indicadas cuando se vuelve a ejecutar; no uses estos datos en producción.

Para una base aislada, `.env.test` apunta a `prisma/test.db`. Los siguientes comandos cargan ese archivo solo para la operación indicada:

```powershell
npm run db:migrate:test
npm run db:seed:test
```

La app y Prisma reciben la URL desde `DATABASE_URL`; no se configura ningún framework de pruebas.

## Ejecutar

```powershell
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Regístrate o inicia sesión; las tareas y el perfil requieren una sesión.

## Funcionalidad

- Registro, inicio y cierre de sesión con contraseñas bcrypt y cookies JWT httpOnly.
- Creación, edición, asignación, cambio de estado y eliminación de tareas.
- El creador puede editar o eliminar sus tareas. El usuario asignado solo puede cambiar el estado.
- Listado visible para el creador y el usuario asignado; filtros por texto, estado, prioridad y asignación.
- Vistas separadas para tareas pendientes/en progreso y completadas.
- Edición de nombre y correo, y cambio de contraseña solicitando la actual.

## API principal

| Método | Ruta | Uso |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Crear cuenta |
| `POST` | `/api/auth/login` | Iniciar sesión |
| `POST` | `/api/auth/logout` | Cerrar sesión |
| `GET` | `/api/auth/session` | Consultar sesión actual |
| `GET`, `POST` | `/api/tasks` | Listar y crear tareas |
| `GET`, `PATCH`, `DELETE` | `/api/tasks/:id` | Consultar, actualizar o eliminar una tarea |
| `GET` | `/api/users` | Obtener usuarios disponibles para asignación |
| `GET`, `PATCH` | `/api/profile` | Consultar o actualizar el perfil |
| `PATCH` | `/api/profile/password` | Cambiar contraseña |

`GET /api/tasks` acepta `view` (`all`, `pending`, `completed`), `status`, `priority`, `assigneeId` y `q`. Los filtros se pueden combinar.

## Comandos útiles

| Comando | Acción |
| --- | --- |
| `npm run db:generate` | Genera el cliente Prisma |
| `npm run db:migrate` | Aplica migraciones en desarrollo |
| `npm run db:migrate:test` | Aplica migraciones en la base aislada de `.env.test` |
| `npm run db:seed` | Carga o actualiza los datos de ejemplo |
| `npm run db:seed:test` | Carga el seed en la base aislada |
| `npm run db:studio` | Abre Prisma Studio |
| `npm run lint` | Ejecuta ESLint |
| `npm run typecheck` | Comprueba los tipos TypeScript |
| `npm run build` | Genera el build de producción |
| `npm start` | Sirve el build de producción |
