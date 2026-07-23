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
