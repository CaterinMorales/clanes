## [2026-07-23] [1.3] Guards de autenticación y autorización
- `JwtStrategy` (`passport-jwt`): valida el JWT y recarga el `User` actual desde la DB por `id` (no confía en los claims del token para rol/estado, así un usuario aprobado después de emitido el JWT no queda con datos viejos).
- `JwtAuthGuard` (wrapper de `AuthGuard('jwt')`), `RolesGuard` (lee metadata `@Roles(...)` vía `Reflector`; sin decorator, permite el paso) y `ApprovedGuard` (exige `estado === 'APROBADO'`), todos en `backend/src/auth/guards/`.
- Decorator `@Roles(...roles)` en `backend/src/auth/decorators/roles.decorator.ts`.
- Endpoint nuevo `GET /auth/me` (protegido con `JwtAuthGuard`) — necesario para poder verificar el guard end-to-end con una request real, y útil en general para que el frontend consulte su propia sesión.
- Pruebas unitarias: `roles.guard.spec.ts` (3 casos) y `approved.guard.spec.ts` (3 casos), tal como pedía el plan.
- Verificación: `npm run test` (10/10 verde), `npm run build` y `npx eslint` sin errores. Verificación manual real con el servidor corriendo: `GET /auth/me` sin token → `401`; con un JWT válido (mismo secreto de `.env`, firmado para el usuario real creado en [1.2]) → `200` con los datos del usuario (`rol: JUGADOR`, `estado: PENDIENTE`). Los casos de `RolesGuard`/`ApprovedGuard` (403 por rol insuficiente / por no estar aprobado) quedan cubiertos por sus specs unitarios — no hay todavía un endpoint de negocio real que los use (eso llega en [1.4] y etapas posteriores).
- Archivos/módulos principales: `backend/src/auth/guards/`, `backend/src/auth/decorators/roles.decorator.ts`, `backend/src/auth/strategies/jwt.strategy.ts`, `backend/src/auth/auth.module.ts`, `backend/src/auth/auth.controller.ts`.

## [2026-07-23] [1.2] Login con Google (Passport + JWT) — verificación final
- El usuario creó las credenciales OAuth2 reales en Google Cloud Console y las cargó en `backend/.env` (y, por error, también en `.env.example` con datos reales — se le avisó del riesgo de seguridad y quedó pendiente de que él mismo lo corrija/rote el secret si ya llegó a commitear).
- Probó el flujo real en `http://localhost:3000/auth/google` con su cuenta de Google.
- Verificación confirmada por consulta directa a la DB: se creó exactamente 1 `User` con `rol = JUGADOR` (default) y `estado = PENDIENTE` (default), email y nombre tomados del perfil de Google.
- Tarea marcada `[x] Completada`.

## [2026-07-23] [1.2] Login con Google (Passport + JWT) — EN PROGRESO (bloqueado por credenciales reales)
- Se implementó todo lo que no depende de credenciales de Google:
  - `PrismaService`/`PrismaModule` (global) usando el driver adapter `@prisma/adapter-pg` según la skill `prisma-database-setup/references/prisma-client-setup.md`.
  - `AuthModule` con `AuthService` (`validateGoogleUser`: busca por `googleId`, crea con estado `PENDIENTE` si no existe; `login`: firma JWT), `GoogleStrategy` (Passport) y `AuthController` (`GET /auth/google`, `GET /auth/google/callback`).
  - `auth.service.spec.ts`: 3 casos (crea usuario nuevo en `PENDIENTE`, retorna existente sin duplicar, firma JWT) — los 3 en verde.
- **Dos bugs no obvios encontrados y corregidos** (documentados en detalle en `siguiente_tarea.md` para no repetirlos):
  1. El generator `prisma-client` de Prisma 7 emite ESM puro (`import.meta.url`) por defecto, que Jest/ts-jest (CommonJS) no puede parsear → se agregó `moduleFormat = "cjs"` al generator en `schema.prisma`.
  2. Aun en CJS, los archivos generados importan entre sí con extensión `.js` explícita apuntando a archivos `.ts` reales (convención NodeNext) → Jest no lo resuelve sin ayuda; se agregó `moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" }` en la config de Jest (`backend/package.json`).
- Se agregó carga de variables de entorno vía `dotenv/config` en `main.ts` (antes no se cargaban en runtime, solo Prisma CLI las leía) y placeholders (`GOOGLE_CLIENT_ID/SECRET`, `GOOGLE_CALLBACK_URL`, `JWT_SECRET`) en `.env`/`.env.example`.
- Verificación parcial ok: `npm run test` (4/4 verde), `npm run build` sin errores, `npm run start:dev` bootea sin errores y mapea las rutas `/auth/google` y `/auth/google/callback`.
- **Verificación pendiente (bloqueada):** el checklist de la tarea pide loguearse con una cuenta de Google real y confirmar la creación en DB — no se puede hacer sin credenciales OAuth2 reales (el usuario confirmó que aún no las creó). Por eso queda `[~]` En progreso, no `[x]`.
- Archivos/módulos principales: `backend/src/prisma/`, `backend/src/auth/`, `backend/src/app.module.ts`, `backend/src/main.ts`, `backend/prisma/schema.prisma` (generator), `backend/package.json` (jest config + deps), `backend/.env`, `backend/.env.example`.

## [2026-07-23] [1.1] Modelo `User` en Prisma
- Se agregó el modelo `User` a `backend/prisma/schema.prisma`: `id` (`cuid`), `email` (único), `nombre`, `googleId` (único), `rol` (enum `Role`: `ADMIN`/`JUGADOR`, default `JUGADOR`), `estado` (enum `UserStatus`: `PENDIENTE`/`APROBADO`, default `PENDIENTE`), `createdAt`/`updatedAt`.
- Se consultaron las skills `backend/.agents/skills/prisma-cli` y `prisma-database-setup` antes de migrar (regla de `agents.md`); dato relevante: en Prisma 7.x `migrate dev` ya no genera el client automáticamente, requiere `prisma generate` explícito como paso aparte.
- Se corrió `npx prisma migrate dev --name init_user` contra el Postgres local (Docker Compose) y luego `npx prisma generate`.
- Verificación: `psql \d "User"` confirma las 8 columnas esperadas con los tipos, defaults e índices únicos (`email`, `googleId`) correctos; no se usó Prisma Studio interactivo pero se comprobó vía la misma fuente de datos que consulta (Postgres). `npm run test` y `npm run build` siguen en verde.
- Archivos/módulos principales: `backend/prisma/schema.prisma`, `backend/prisma/migrations/20260723154838_init_user/`.

## [2026-07-23] [0.4] Proyecto Railway + plugin Postgres
- Se instaló Railway CLI (`npm install -g @railway/cli`), login del usuario (`railway login`), y se creó el proyecto `clanes` en su workspace personal.
- Se agregó el addon de PostgreSQL (`Postgres`). **Incidente:** un primer intento de `railway add --database postgres` quedó colgado sin confirmación visible y en realidad sí se ejecutó; al reintentarlo se creó un segundo addon duplicado (`Postgres-7-GF`). Se confirmó con el usuario y se borró el duplicado, dejando solo `Postgres`.
- Se creó el servicio `backend` conectado al repo `CaterinMorales/clanes` (rama `main`) para autodeploy. Se configuró `DATABASE_URL` como referencia a la variable del addon (`${{Postgres.DATABASE_URL}}`).
- Se seteó manualmente en el dashboard de Railway (paso que la CLI no expone) el **Root Directory** del servicio `backend` = `backend` (monorepo).
- **Diagnóstico largo de fallos de build/runtime** (3 iteraciones):
  1. Railway usaba Node 18 por defecto (Nest 11/Prisma 7 requieren ≥20/22/24) → se agregó `engines.node` en `backend/package.json`.
  2. `npm ci` fallaba con "Missing: @emnapi/core, @emnapi/runtime from lock file" → causa real: `package-lock.json` se había generado en Windows y le faltaban dependencias opcionales que solo se resuelven en Linux. Se regeneró el lockfile desde un contenedor `node:22-slim` (Linux) para incluir ambas plataformas.
  3. El contenedor arrancaba y crasheaba con `Cannot find module '/app/dist/main'` pese a que `nest build` corría sin errores → causa real: `prisma.config.ts` en la raíz de `backend/` (junto a `src/`) hacía que TypeScript infiriera `rootDir` como la raíz del proyecto en vez de `src/`, generando `dist/src/main.js` en lugar de `dist/main.js`. Se excluyó `prisma.config.ts` y `generated/` del build en `tsconfig.build.json`.
- Se reemplazó el builder por defecto (Nixpacks, cuyo comportamiento de copia entre fases build/deploy no se pudo explicar de forma confiable) por un **Dockerfile propio multi-stage** en `backend/Dockerfile` (+ `backend/.dockerignore`), con imagen `node:22-slim`, instalación de `openssl` (requerido por el engine de Prisma, con warning explícito del propio Prisma), y `railway.json` con `builder: DOCKERFILE`.
- Verificación: `docker build` + `docker run` local exitoso end-to-end antes de subir; tras el push, deploy en Railway con estado `SUCCESS` y la URL pública `https://backend-production-f7069.up.railway.app/` responde `HTTP 200` con `Hello World!`.
- Archivos/módulos principales: `backend/Dockerfile`, `backend/.dockerignore`, `backend/railway.json`, `backend/tsconfig.build.json`, `backend/package.json` (engines), `backend/package-lock.json` (regenerado).
- **Etapa 0 completa**: las 4 tareas (0.1 a 0.4) quedan en `[x]`.

## [2026-07-23] [0.3] Configuración de Jest en backend y frontend
- Backend: Jest ya venía preconfigurado por el CLI de Nest, no requirió cambios; se corrió `npm run test` para confirmar que el spec existente (`app.controller.spec.ts`) pasa en verde.
- Frontend: se instaló Vitest (elegido sobre Jest por integrar nativo con Vite, sin necesidad de Babel/ts-jest) + `@vitest/ui`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`. Se configuró `test` en `vite.config.ts` (entorno `jsdom`, `globals: true`, `setupFiles`), se agregó `frontend/src/test/setup.ts` (import de `@testing-library/jest-dom/vitest`) y un test dummy `frontend/src/test/setup.spec.ts` (`1+1=2`). Se agregaron scripts `test` (`vitest run`) y `test:watch` (`vitest`), y se sumó `"vitest/globals"` a `tsconfig.app.json`.
- Verificación: `npm run test` corre en verde en ambos paquetes (`backend`: 1 suite/1 test; `frontend`: 1 archivo/1 test); `npx eslint .` en frontend sigue sin errores tras agregar los archivos de test.
- Archivos/módulos principales: `frontend/vite.config.ts`, `frontend/src/test/setup.ts`, `frontend/src/test/setup.spec.ts`, `frontend/package.json`, `frontend/tsconfig.app.json`.

## [2026-07-23] [0.2] Conexión a base de datos con Prisma
- Se agregó `docker-compose.yml` en la raíz con un servicio `postgres:16-alpine` (DB/usuario/password: `clanes`/`clanes`/`clanes_dev`, puerto 5432, volumen nombrado) — decisión de usar Docker Compose confirmada con el usuario (tenía Docker Desktop disponible).
- Se instaló Prisma (`prisma` + `@prisma/client`) en `backend/` y se corrió `npx prisma init --datasource-provider postgresql`, que generó `prisma/schema.prisma` (solo `datasource`/`generator`, sin modelos, tal como pide la tarea) y `prisma.config.ts`.
- `npx prisma init` (Prisma CLI 7.x) también generó carpetas de skills de referencia para agentes de IA (`backend/.agents/skills/`, `.claude/skills/` y `.windsurf/` vacías, `skills-lock.json`). A pedido del usuario se conservaron y se documentó su uso en `agents.md` (consultar `backend/.agents/skills/prisma-*` antes de cualquier tarea relacionada con Prisma).
- Se configuró `backend/.env` con `DATABASE_URL` apuntando al Postgres local, y se agregó `backend/.env.example` como referencia versionada (el `.env` real queda ignorado por git).
- Verificación: `npx prisma migrate dev --name init` corre sin errores ("Already in sync") y crea la tabla `_prisma_migrations` en la DB `clanes` (confirmado con `psql \dt` dentro del contenedor); `npx prisma studio` levanta y responde `HTTP 200` en `http://localhost:5555`.
- Archivos/módulos principales: `docker-compose.yml`, `backend/prisma/schema.prisma`, `backend/prisma.config.ts`, `backend/.env`, `backend/.env.example`, `.docs/agents.md` (nueva regla sobre skills de Prisma).

## [2026-07-23] [0.1] Estructura del monorepo
- Se generó `backend/` con Nest CLI (`@nestjs/cli new`, ESLint + Prettier incluidos por defecto) y se instalaron dependencias.
- Se generó `frontend/` con `npm create vite@latest -- --template react-ts`; se reemplazó `oxlint` (linter por defecto del template) por ESLint (`eslint.config.js`) + Prettier (`.prettierrc`) para cumplir la descripción de la tarea, y se agregaron scripts `lint`/`format` en `package.json`.
- Se agregó `.gitignore` en `backend/` (no lo genera `nest new --skip-git`) y uno mínimo en la raíz del repo.
- Verificación: `npm run start:dev` en `backend/` levanta Nest en `http://localhost:3000` sin errores; `npm run dev` en `frontend/` levanta Vite en `http://localhost:5173`; `npx eslint .` en `frontend/` corre sin errores.
- Archivos/módulos principales: `backend/` (proyecto NestJS completo), `frontend/` (proyecto Vite+React+TS completo), `.gitignore` (raíz y backend).
