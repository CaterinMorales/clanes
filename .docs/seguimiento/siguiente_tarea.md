## Próxima tarea: [16.1] Modelo y CRUD de anuncios oficiales

**Estado:** siguiente en orden numérico del plan — arranca la Etapa 16 (página de inicio: anuncios oficiales y redes sociales del clan). `[15.1]` cerró la Etapa 15 completa.

**Descripción (de `plan_de_trabajo.md`):** nuevo modelo `Announcement` (id, titulo, contenido, autorId → `User` admin que lo publicó, createdAt, updatedAt). Endpoints con guards mixtos (mismo patrón ya usado en `EnemiesController` — lectura abierta a todos los roles, escritura admin-only): `POST /announcements`, `PATCH /announcements/:id`, `DELETE /announcements/:id` (admin-only) y `GET /announcements` (todos los roles, ordenado por `createdAt desc`).

**Verificación esperada:** un admin publica un anuncio y aparece de inmediato en el listado; edita el contenido y se refleja; lo borra y desaparece; un jugador puede ver el listado pero un intento de POST/PATCH/DELETE desde su cuenta es rechazado.

**Prueba unitaria:** `announcements.service.spec.ts` — CRUD básico, guard de autorización rechazando escritura desde rol `jugador` (mismo patrón que `enemies.service.spec.ts`).

### Patrón de referencia exacto (EnemiesModule)

`backend/src/enemies/` es el ejemplo directo a replicar para `announcements`:
- `enemies.controller.ts`: `@Controller('enemies') @UseGuards(JwtAuthGuard, ApprovedGuard)` a nivel de clase (lectura abierta a cualquier rol aprobado); `@Post()`, `@Patch(':id')`, `@Delete(':id')` tienen además `@UseGuards(RolesGuard) @Roles(Role.ADMIN)` (escritura admin-only); `@Get()` sin guards extra.
- `enemies.service.ts`/`enemies.service.spec.ts`: CRUD simple sobre Prisma, sin lógica de negocio compleja — copiar esa estructura para `AnnouncementsService`.
- Falta revisar `enemies.module.ts` para el registro del módulo en `app.module.ts` (mismo patrón de import).

### Notas específicas de `Announcement`

- Nuevo modelo en `backend/prisma/schema.prisma`: `id`, `titulo String`, `contenido String`, `autorId String` (relación a `User`, sin optional — siempre lo crea un admin autenticado), `createdAt`, `updatedAt`. Consultar las skills de Prisma en `backend/.claude/skills/` antes de escribir la migración (regla de `agents.md`) — en este caso es una tabla nueva sin datos previos, migración simple sin necesidad de normalización de datos (a diferencia de `[18.1]`).
- `autorId` se completa server-side a partir del usuario autenticado (`req.user.id`), no viene del body — mismo patrón que `userId` en otros creates (ej. `DonationsService.createRequest`).
- `GET /announcements` ordenado por `createdAt desc` (los más recientes primero) — sin paginación explícita todavía (podría beneficiarse de `DataTable`/`[15.1]` en el futuro si la lista crece mucho, pero no es parte de esta tarea).
- No hay endpoint de frontend todavía — esta tarea es backend-only (el modelo/CRUD). La página de inicio que consume esto es `[16.2]` (depende de esta tarea), así que no hace falta tocar `frontend/` en `[16.1]`.

### Regla de deploy — esta tarea SÍ toca `backend/` (schema.prisma + migración + módulo nuevo)

Antes de pushear, seguir la regla completa de `agents.md`:
1. `docker build --no-cache -t <nombre> -f Dockerfile .` **desde la raíz del repo** (el `Dockerfile` de producción vive en la raíz, no en `backend/`).
2. Levantar el contenedor contra una base de datos real (la de desarrollo local alcanza) y confirmar `200` en `/`, logs limpios, con la ruta `{/api/announcements, GET}` (y las demás) mapeadas.
3. Borrar la imagen/contenedor de prueba al terminar.
4. Después de pushear, confirmar el deploy real en Railway.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Bug de build local de backend:** si `npm run build` "termina bien" (exit 0) pero `backend/dist/` queda vacío o sin `main.js`, es un `tsconfig.build.tsbuildinfo` incremental desactualizado — borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en `[13.1]`, `[14.1]` ni `[18.1]`. Esta tarea SÍ toca `backend/`, así que puede reaparecer al hacer `docker build`; si vuelve, aplicar el fix de siempre: regenerar ambos lockfiles desde un contenedor Linux.
- **Limitación de entorno: no hay navegador headless disponible para verificación visual real** (bloqueo de política de Control de aplicaciones de Windows con Playwright/Chromium, detectado en `[11.3]`). No aplica de lleno a esta tarea (es backend-only), pero queda documentado para cuando `[16.2]`/`[16.3]` sí toquen frontend.
- **Docker Desktop / Postgres local**: `clanes-postgres` corriendo y healthy al cierre de `[15.1]`.
- **Servidores de desarrollo locales**: backend en `node dist/main` (puerto 3000) y frontend en Vite (puerto 5173), ambos respondiendo `200` al cierre de `[15.1]`. Esta tarea toca `backend/` (schema + módulo nuevo), así que va a hacer falta reconstruir y reiniciar `node dist/main` después de la migración.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` (local: `backend/.env`, **sin comillas** si se pasa como variable de entorno a un contenedor Docker a mano; producción: `clan701jwt`).
- **`psql` no está en el PATH de este entorno local:** usar `node -e` + paquete `pg` para verificación ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Después de `[16.1]`, la siguiente tarea en orden numérico del plan es `[16.2]`** (redes sociales del clan + página de inicio, depende de `[16.1]` ya cerrada).
- **Trabajo en curso fuera del plan (configuración de dominio, no es una tarea del plan):** se está migrando la Zona DNS de `clanes.site` de Donweb (no soportaba `CNAME` en el panel) a **Cloudflare** — nameservers ya cambiados en Donweb a `jakub.ns.cloudflare.com`/`nova.ns.cloudflare.com` y ya propagados (confirmado con `nslookup -type=NS clanes.site 1.1.1.1`). Los 4 registros (`CNAME`+`TXT` para `clanes.site` y `www.clanes.site`, ver `.docs/config_dominio.md`) ya están cargados en Cloudflare en modo "DNS only" (nube gris, no proxied). **Falta confirmar** que Cloudflare marque el dominio como "Active" y que Railway muestre ambos dominios con SSL emitido, y después completar los pasos 5-7 de `.docs/config_dominio.md` (variables `FRONTEND_URL`/`GOOGLE_CALLBACK_URL` en Railway + Authorized origins/redirect URIs en Google Cloud Console + verificación de login end-to-end). Si la usuaria retoma esto en la próxima sesión antes que `[16.1]`, seguir desde `.docs/config_dominio.md`.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). `[11.1]`, `[11.2]`, `[11.3]`, `[12.1]`, `[12.2]`, `[12.3]`, `[13.1]`, `[14.1]`, `[15.1]` y `[18.1]` siguen sin commitear al cierre de esta sesión — es un acumulado grande, conviene proponerle a la usuaria commitear/pushear antes de seguir sumando más tareas.
