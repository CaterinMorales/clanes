## [2026-07-23] [0.1] Estructura del monorepo
- Se generó `backend/` con Nest CLI (`@nestjs/cli new`, ESLint + Prettier incluidos por defecto) y se instalaron dependencias.
- Se generó `frontend/` con `npm create vite@latest -- --template react-ts`; se reemplazó `oxlint` (linter por defecto del template) por ESLint (`eslint.config.js`) + Prettier (`.prettierrc`) para cumplir la descripción de la tarea, y se agregaron scripts `lint`/`format` en `package.json`.
- Se agregó `.gitignore` en `backend/` (no lo genera `nest new --skip-git`) y uno mínimo en la raíz del repo.
- Verificación: `npm run start:dev` en `backend/` levanta Nest en `http://localhost:3000` sin errores; `npm run dev` en `frontend/` levanta Vite en `http://localhost:5173`; `npx eslint .` en `frontend/` corre sin errores.
- Archivos/módulos principales: `backend/` (proyecto NestJS completo), `frontend/` (proyecto Vite+React+TS completo), `.gitignore` (raíz y backend).
