## Próxima tarea: [19.4] Admin puede activar/desactivar la cuenta (`User`) asociada a un barco

**Estado:** siguiente en orden numérico del plan — **última tarea de la Etapa 19**. `[19.1]`, `[19.2]` y `[19.3]` quedaron completadas y verificadas de punta a punta en sesiones recientes. Al cerrar esta tarea, la Etapa 19 queda completa.

**Descripción (de `plan_de_trabajo.md`):** hoy `UserStatus` (`PENDIENTE`/`APROBADO`/`RECHAZADO`, `[1.1]`) no tiene un estado para desactivar temporalmente a un usuario ya aprobado sin borrar su cuenta ni su historial (barcos, donaciones, etc.). Agregar el valor `DESACTIVADO` al enum `UserStatus` y un endpoint admin-only `PATCH /users/:id/toggle-active` (o `/deactivate` + `/activate`, según convenga con el patrón ya usado en `/users/:id/approve`/`/reject` de `[1.4]`) que cambia el estado entre `APROBADO` y `DESACTIVADO`. Extender `ApprovedGuard` (`[1.3]`) para que también bloquee a usuarios `DESACTIVADO` igual que a `PENDIENTE`. En `PlayersPage`, agregar un control (toggle/botón) por fila, visible solo para admin, para activar/desactivar la cuenta asociada al barco de esa fila.

**Verificación esperada:** como admin, desactivar la cuenta de un jugador hace que este pierda acceso al resto de la API en su próxima request (401/403 según el guard); reactivarla le restaura el acceso sin necesidad de volver a aprobar su ingreso desde cero; un jugador no puede ejecutar esta acción.

**Prueba unitaria:** `users.service.spec.ts` — cambia el estado entre `APROBADO`/`DESACTIVADO` correctamente; `approved.guard.spec.ts` — un usuario `DESACTIVADO` es rechazado igual que uno `PENDIENTE`; solo admin puede ejecutar la acción.

### ⚠️ Esta tarea SÍ toca `schema.prisma` (agregar valor a un enum) — requiere migración

A diferencia de `[19.1]`/`[19.2]`/`[19.3]` (que no tocaron schema), acá hay que agregar `DESACTIVADO` a `enum UserStatus` en `backend/prisma/schema.prisma` y correr `npx prisma migrate dev --name add_user_status_desactivado` (o nombre similar) — consultar la skill `prisma-cli` antes, como de costumbre. Agregar un valor a un enum existente es una migración simple (no requiere normalización de datos existentes, a diferencia de `[18.1]`).

### Qué falta para `[19.4]` — nada empezado todavía

- `schema.prisma`: agregar `DESACTIVADO` a `enum UserStatus`. Migración + `npx prisma generate`.
- `backend/src/auth/guards/approved.guard.ts` (`[1.3]`) — hoy probablemente rechaza todo lo que no sea `estado === 'APROBADO'`; confirmar el criterio exacto leyendo el guard antes de asumir, y agregar el caso `DESACTIVADO` si hace falta explícitamente (podría ya funcionar solo con "no es APROBADO → rechazado", a confirmar).
- `backend/src/users/users.service.ts`/`users.controller.ts` (`[1.4]`) — nuevo método/endpoint para cambiar entre `APROBADO`/`DESACTIVADO`. Decidir nombre de ruta y verbo (el plan sugiere `PATCH /users/:id/toggle-active` o separar en `/deactivate`+`/activate` — revisar el patrón ya usado por `/approve`/`/reject` antes de decidir, probablemente conviene mantener simetría con esos dos verbos separados en vez de un toggle único).
- Frontend: `features/users/api.ts` — nueva función para el endpoint. `PlayersPage.tsx` — nuevo control por fila (botón o switch), visible solo para `isAdmin`, mostrando el estado actual del jugador dueño del barco (activo/desactivado) — **cuidado:** `PlayerRow`/`GET /players` hoy expone `userId` pero no el `estado` del usuario — puede hacer falta agregar `estado` a la respuesta de `ShipsService.findPlayers()` para que el frontend sepa qué mostrar/qué botón ofrecer por fila.
- Esta tarea **toca `backend/`** (schema + migración + servicio/endpoint nuevo) — aplica el gate completo de `agents.md` antes de pushear.

### Estado real de `[19.1]`/`[19.2]`/`[19.3]` (ya completadas)

- **`[19.1]`:** `nombre` de barco editable por admin vía `PATCH /ships/:id`.
- **`[19.2]`:** `ShipsService.validateIdCuenta()` (privado, reusable) rechaza `idCuenta` no numérico o de más de 15 dígitos, tanto en alta como edición.
- **`[19.3]`:** `idCuenta` editable por admin vía el mismo `PATCH /ships/:id`, reusando `validateIdCuenta()` y con chequeo explícito de unicidad (mensaje claro en vez del error crudo de Prisma). Verificado con `docker build` real sobre barcos reales: edición válida → 200, duplicado → 400 con mensaje claro, jugador → 403.
- Suite completa backend 179/179, frontend 37/37 al cierre de esta sesión.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver. No afecta a `[19.4]` (no sube imágenes).
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir. Como `[19.4]` sí toca `schema.prisma`, es casi seguro que haga falta este fix al reconstruir/levantar el server local después de la migración.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en el `docker build --no-cache` de `[19.3]`.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar con tests de componente + revisión de código.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito (`-p <host>:<container>`) y usar `--add-host=host.docker.internal:host-gateway` + `host.docker.internal` en `DATABASE_URL`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas explícitamente con `-e VAR=valor` si hace falta que combinen con un JWT firmado a mano.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas al directorio actual, no rutas absolutas estilo `/c/Users/...`.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión.
- **Servidores de desarrollo locales:** quedaron corriendo para prueba manual de la usuaria — backend con `node dist/main.js` (puerto 3000, PID en `/tmp/backend-run.pid`) y frontend con Vite (puerto 5173, PID en `/tmp/frontend-dev.pid`). **`npm run start:dev` (modo watch de Nest) falla en este entorno** con `Cannot find module 'dist/main'` — usar siempre build + `node dist/main.js`. Si se edita código de backend, hay que parar el proceso, reconstruir y reiniciar a mano — no hay hot-reload. El frontend sí tiene HMR real vía Vite. `backend/dist` quedó reconstruido y al día (incluye la edición de `idCuenta` de `[19.3]`).
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real (sin comillas) del entorno que se esté probando.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` generado desde `backend/dist/generated/prisma/client` (no `src/generated`) para queries ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados, registros cargados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en esta sesión.
- **Fixes puntuales fuera del orden del plan, hechos en sesiones recientes** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): invalidación de queries faltante tras declarar barco/aprobar jugador (afectaba las listas de "pendientes de ganar diseños"); selector de zona horaria real al crear eventos (antes forzaba UTC, rompía el contador en producción); estado de evento (Próximamente/En curso/Finalizado) con filtro "Ver finalizados"; columna "Restante" en la tabla de Retornos.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`). El working tree acumula un volumen muy grande sin commitear desde hace varias sesiones (`[16.2]` en adelante, más de 10 cambios de principio a fin, y ahora `[19.3]`). Se le preguntó a la usuaria varias veces y eligió seguir sumando trabajo — conviene plantearlo de nuevo antes de seguir con `[19.4]`, sobre todo porque esa tarea toca `schema.prisma` (migración nueva) y sería mejor arrancarla sobre un working tree ya respaldado.
