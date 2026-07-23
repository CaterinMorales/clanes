## Próxima tarea: [2.1] Modelo `Ship` en Prisma

**Descripción (de `plan_de_trabajo.md`):** modelo `Ship` (id, userId, idCuenta del juego, nombre del barco, nivel de mapa, fullCañones, fullMástiles) relacionado 1:N con `User`.

**Verificación esperada:** `prisma studio` muestra la relación correctamente; un usuario puede tener más de un barco.

**Prueba unitaria:** no aplica (es schema, no lógica) — igual que [1.1].

**Definición de hecho de la Etapa 2** (no se cierra con esta tarea, son 3: 2.1, 2.2, 2.3): el flujo completo alta de barco → aparición en listado de jugadores → edición admin de nivel/checks funciona end-to-end, con tests en verde.

### Contexto de negocio (`funcionalidades.md`, funcionalidades 2/3 y 5)

- Tras el primer login, el jugador declara uno o varios ID de cuenta del juego, con el nombre del barco asociado a cada ID (formulario con filas dinámicas — esto es la tarea [2.2], no esta).
- El listado de jugadores (tarea [2.3]) muestra: nombre del jugador, nombre del barco, ID de barco, nivel de mapa (editable por admin) y checks "full cañones"/"full mástiles" (editables por admin, solo lectura para jugadores).
- Esta tarea [2.1] es solo el modelo de datos que sostiene todo lo anterior.

### Estado actual del proyecto (Etapa 1 recién cerrada, completa)

- **Etapa 1 completa end-to-end**, verificada manualmente con servidor corriendo: login Google → `User` creado en `PENDIENTE` → admin (`caterin.morales5587@gmail.com`, promovido manualmente a `ADMIN`/`APROBADO` vía `psql`) aprueba desde `PATCH /users/:id/approve` → pasa a `APROBADO`. Guards (`JwtAuthGuard`, `ApprovedGuard`, `RolesGuard`) probados con requests reales (401 sin token / con token de usuario inexistente).
- Backend: `UsersModule` (`backend/src/users/`) completo, `UserStatus` ahora tiene 3 valores (`PENDIENTE`/`APROBADO`/`RECHAZADO`).
- Frontend: dejó de ser boilerplate. Ya existe: `react-router-dom`, TanStack Query, TanStack Table, Radix UI instalados y en uso; `src/lib/api.ts` (cliente fetch + manejo de `ApiError`), `src/lib/session.ts` (JWT en `localStorage`), `src/components/DataTable/` (componente genérico sobre TanStack Table, **reutilizar tal cual para el listado de jugadores de [2.3]**, no reimplementar), `src/components/ConfirmDialog/` (Radix Dialog reutilizable, usar para acciones de [2.3] como editar/activar-desactivar), `src/components/RequireAuth/`, páginas `LoginPage`/`AuthCallbackPage`/`PendingUsersPage`. Paleta de colores pirata/naval ya aplicada como CSS Custom Properties (`src/styles/_tokens.scss`).
- **No hay React Hook Form + Zod instalado todavía** — `desiciones.md` los define como stack para "formularios dinámicos (alta de barcos...)", así que probablemente haga falta instalarlos recién en [2.2] (alta de barco), no en esta tarea [2.1] que es solo schema.
- DB local: 1 usuario `ADMIN`/`APROBADO` real (`caterin.morales5587@gmail.com`) y 1 usuario de prueba `PENDIENTE` (`jugador.prueba@example.com`, `id: test-pendiente-1`, creado a mano en sesión anterior para probar el flujo de aprobación — dejarlo o limpiarlo según convenga al probar [2.2]/[2.3]).

### Pendientes/dudas heredadas de la Etapa 1 (no bloquean Etapa 2, pero quedan abiertas)

- **Bootstrap del primer admin:** sigue sin automatizarse (no hay seed script ni variable de entorno). Se resolvió manualmente por `psql`. Si en algún momento se necesita repetir esto (nuevo entorno, producción en Railway), evaluar agregar un seed simple — no es parte del plan actual como ítem propio.
- **Verificación visual en navegador de `PendingUsersPage`:** no se hizo en la sesión anterior por falta de herramienta de browser disponible para el agente. La verificación funcional se hizo a nivel API (curl con JWT real) y build/typecheck, no a nivel UI real. Si el usuario prueba la pantalla manualmente y encuentra algo raro (estilos, Radix, etc.), avisar antes de seguir con Etapa 2.

### Nada bloqueante para arrancar [2.1]

A diferencia de [1.4], esta tarea es puramente de schema — no depende de decisiones de frontend ni de setup adicional. Se puede seguir el mismo patrón que [1.1] (`npx prisma migrate dev --name <nombre>` + `npx prisma generate`, consultando antes las skills de `backend/.agents/skills/prisma-*` según la regla de `agents.md`).
