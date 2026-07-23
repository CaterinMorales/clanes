## Próxima tarea: [1.1] Modelo `User` en Prisma

**Descripción (de `plan_de_trabajo.md`):** definir el modelo `User` (id, email, nombre, googleId, rol `admin`/`jugador`, estado `pendiente`/`aprobado`, timestamps) y migrar.

**Verificación esperada:** `npx prisma studio` muestra la tabla `User` con las columnas esperadas.

**Prueba unitaria:** no aplica (es schema, no lógica).

**Con esta tarea arranca la Etapa 1 — Autenticación y roles** (funcionalidades 1 y 4 de `funcionalidades.md`).

### Estado actual del proyecto — **Etapa 0 completa (0.1 a 0.4)**

- `backend/`: NestJS + ESLint + Prettier + Jest, todo funcionando localmente (`npm run start:dev` en `http://localhost:3000`, `npm run test` en verde). Prisma instalado y conectado (`prisma/schema.prisma` sigue sin modelos — el modelo `User` es literalmente esta próxima tarea).
- `frontend/`: Vite + React + TS + ESLint + Prettier + Vitest + Testing Library, todo funcionando (`npm run dev` en `http://localhost:5173`, `npm run test` en verde).
- **Base de datos local:** Postgres vía Docker Compose (`docker-compose.yml` en la raíz, `docker compose up -d`, DB/usuario/password `clanes`/`clanes`/`clanes_dev`, puerto 5432).
- **Railway (producción):** proyecto `clanes` creado, con 2 servicios:
  - `Postgres`: addon de PostgreSQL, activo.
  - `backend`: desplegado y respondiendo. URL pública: `https://backend-production-f7069.up.railway.app/` (responde `Hello World!`, HTTP 200). Root Directory = `backend`. Build vía **Dockerfile propio** (`backend/Dockerfile`, `backend/.dockerignore`, `backend/railway.json` con `builder: DOCKERFILE`) — no vía Nixpacks (se abandonó por comportamiento poco confiable en la copia de artefactos entre fases build/deploy).
  - `DATABASE_URL` del servicio `backend` en Railway apunta al addon vía referencia `${{Postgres.DATABASE_URL}}` (se actualiza sola si el addon rota credenciales).
  - El deploy es automático: cualquier push a `main` en `CaterinMorales/clanes` dispara un rebuild en Railway.
- **Cuidado al tocar `backend/tsconfig.build.json` o agregar archivos `.ts` en la raíz de `backend/`** (fuera de `src/`): ya causó un bug real por el que TypeScript infería mal el `rootDir` y rompía el path del build (`dist/src/main.js` en vez de `dist/main.js`). Cualquier archivo `.ts` nuevo en la raíz de `backend/` (no dentro de `src/`) debe agregarse al `exclude` de `tsconfig.build.json` salvo que deba formar parte del bundle de producción.
- El grafo de conocimiento (`codebase-memory-mcp`) tiene una UI de visualización en vivo aparte del binario que usa Claude Code: `C:\Users\Windows\AppData\Local\codebase-memory-mcp-ui\codebase-memory-mcp.exe --ui=true --port=9749`, se levanta a mano en una terminal y se accede en `http://127.0.0.1:9749`.
- Para tareas de Prisma, consultar primero `backend/.agents/skills/` (regla en `agents.md`).

### Decisiones relevantes de `desiciones.md` para [1.1] y el resto de la Etapa 1

- **Autenticación exclusiva vía Google** (Passport + Google OAuth2 + JWT, sin usuario/contraseña propio) — el modelo `User` debe reflejar esto: `googleId`, no campo de password.
- Roles: `admin` / `jugador` (mencionado en objetivos.md y funcionalidades.md, formalizado como enum/campo en este modelo).
- Estado de aprobación: `pendiente` / `aprobado` — filtro de ingreso al clan (funcionalidad 4), un admin aprueba antes de que el jugador vea el resto de la app.
- Prisma + PostgreSQL ya están operativos (local y Railway), así que esta tarea es puramente de modelado + migración, sin bloqueos de infraestructura.

### Pendientes/dudas a resolver antes de continuar

- Ninguna dependencia bloqueante. La Etapa 1 completa (1.1 a 1.4) trae el login con Google real (Passport), que sí va a requerir credenciales de Google Cloud (Client ID/Secret) más adelante en [1.2] — no hace falta todavía para [1.1], que es solo el modelo de datos.
