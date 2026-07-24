## Próxima tarea: [11.1] Campo "full cubiertas" (oro/perlas) en barcos, edición admin-only

**Contexto importante antes de arrancar:** el MVP (v1.0, Etapas 0 a 10) está **completo y desplegado en producción**, verificado de punta a punta contra `https://backend-production-f7069.up.railway.app` (login con Google real, subida de evidencia a Cloudinary real, migraciones aplicándose solas en cada deploy). Esta es la primera tarea de la **Versión 1.1** (mejoras post-MVP), agregada al plan por pedido explícito de la usuaria — ver `## Versión 1.1 — Mejoras post-MVP` en `plan_de_trabajo.md` (Etapas 11 a 16) para el panorama completo de lo que sigue después de esta tarea.

**Descripción (de `plan_de_trabajo.md`):** agregar dos columnas booleanas al modelo `Ship` — `fullCubiertasOro` y `fullCubiertasPerlas` (mismo patrón que `fullCanones`/`fullMastiles`, default `false`). Extender `PATCH /ships/:id` (ya admin-only) para aceptarlas. En `PlayersPage`, agregar las dos columnas nuevas con el mismo patrón de edición condicional por rol ya usado en full cañones/mástiles. Reafirmar con un test explícito que un jugador no puede editar ningún campo de barco vía `PATCH /ships/:id`.

**Verificación esperada:** como admin, tildar "full cubiertas oro"/"full cubiertas perlas" en un barco se refleja al instante en la tabla; como jugador, esos mismos campos aparecen de solo lectura sin controles editables, y un intento directo de `PATCH /ships/:id` con esos campos devuelve 403.

**Prueba unitaria:** `ships.service.spec.ts` — actualiza `fullCubiertasOro`/`fullCubiertasPerlas` correctamente; caso explícito de jugador recibiendo 403 al intentar el PATCH.

### Estado actual del backend

- El guard admin-only en `PATCH /ships/:id` **ya existe** desde `[2.3]` (`RolesGuard`+`@Roles(Role.ADMIN)` en `ships.controller.ts`) — no hace falta tocar guards, solo agregar los 2 campos nuevos al `UpdateShipInput`/`ShipsService.updateShip()` y al `data` del `prisma.ship.update()`.
- Modelo `Ship` en `backend/prisma/schema.prisma` ya tiene `fullCanones`/`fullMastiles` como referencia exacta de patrón a copiar (mismo tipo `Boolean @default(false)`).
- Correr `npx prisma migrate dev --name add_full_cubiertas_ship` + `npx prisma generate` explícito (Prisma 7.x no lo corre solo, patrón repetido toda la sesión anterior).
- `ShipsService.findPlayers()` (usado por `GET /players`) también necesita devolver los 2 campos nuevos, igual que ya devuelve `fullCanones`/`fullMastiles` — revisar que no quede afuera del mapeo de retorno.

### Estado actual del frontend

- `PlayersPage.tsx` ya tiene el patrón exacto a replicar para las columnas nuevas: `accessorKey: 'fullCanones'`/`'fullMastiles'`, cada una con `cell: ({ row }) => isAdmin ? <input type="checkbox" ...> : row.original.fullCanones ? 'Sí' : 'No'`. Copiar el mismo patrón para `fullCubiertasOro`/`fullCubiertasPerlas`, llamando a `updateMutation.mutate({ id, data: { fullCubiertasOro: ... } })`.
- `types/player.ts` (`PlayerRow`) necesita los 2 campos nuevos.
- `features/players/api.ts` (`UpdateShipInput`) necesita los 2 campos nuevos opcionales.
- **Recordatorio del pedido de privacidad ya resuelto en `[10.4]`**: `PlayerRow` ya NO tiene campo `jugador` (se quitó en el commit `a49bdf3`) — la tabla de jugadores se identifica por `nombreBarco`, no por nombre real. No reintroducir el nombre del jugador en ningún lugar nuevo.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Regla de versionado ya establecida en `agents.md`**: las etapas de v1.1 conviven en el mismo `plan_de_trabajo.md` con las ya cerradas de v1.0 — normal, no hay que separarlas hasta que la usuaria confirme el cierre de v1.1 (ver sección "Versionado del proyecto" en `.docs/agents.md`).
- **Regla de `agents.md` (deploy):** esta tarea toca `backend/` (schema + service) — antes de pushear, reconstruir la imagen de producción localmente (`docker build --no-cache -t <temp> .` desde la raíz del repo, ya que el `Dockerfile` vive ahí desde `[10.3]`) y confirmar arranque real contra DB antes de dar la tarea por terminada. Después de pushear, confirmar también el deploy real en Railway (`railway status` hasta `Online` + `curl` a la URL pública) — la app ya está en producción y cualquier deploy roto ahora afecta a un servicio real, no solo a un ejercicio de verificación.
- **`psql` no está en el PATH de este entorno local:** usar el script `node -e` + paquete `pg` ya usado toda la sesión para verificación ad-hoc contra la DB local; para la DB de producción, usar `DATABASE_PUBLIC_URL` (el proxy externo de Railway Postgres, obtenido vía `railway variables --service Postgres --kv`) — `DATABASE_URL` normal usa el hostname interno `postgres.railway.internal`, no alcanzable desde fuera de la red de Railway.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` correspondiente al entorno (local: ver `backend/.env`; producción: `clan701jwt`, confirmar que sigue siendo el mismo antes de asumirlo).
- **Procesos `nest start --watch` duplicados / caché incremental stale:** sigue siendo un riesgo recurrente. Antes de levantar el backend local: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que la usuaria haya levantado ella misma.**
- **Datos de prueba en producción:** si se necesita verificar algo contra la DB real de producción, siempre limpiar el dato de prueba al terminar (ya se hizo repetidas veces en `[10.4]`) — nunca dejar registros de prueba mezclados con datos reales.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). Al cierre de esta sesión, todo lo de `[10.4]` (el checklist de deploy, incluidas las variables de Railway y el bootstrap del admin) ya quedó aplicado directamente en producción — pero los cambios de código/documentación de esta última tarea (marcar `[10.4]` completa en `plan_de_trabajo.md`, la entrada nueva en `tareas_realizadas.md`, y este mismo archivo) siguen sin commitear.
