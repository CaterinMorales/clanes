## Próxima tarea: [0.3] Configuración de Jest en backend y frontend

**Descripción (de `plan_de_trabajo.md`):** verificar/configurar Jest (ya viene con NestJS) para `backend/`, y agregar Vitest o Jest + Testing Library en `frontend/`.

**Verificación esperada:** un test dummy (`1+1=2`) corre con `npm run test` en ambos paquetes.

**Prueba unitaria:** el test dummy en sí, como smoke test de la configuración.

### Estado actual del proyecto (tras [0.1] y [0.2])

- `backend/`: NestJS con ESLint + Prettier, y Jest **ya viene preconfigurado por el CLI de Nest** (`package.json` tiene `test`, `test:watch`, `test:cov`, `test:e2e`; hay specs de ejemplo en `src/app.controller.spec.ts` y `test/app.e2e-spec.ts`). Falta solo *verificar* que corren en verde, no configurar desde cero.
- `frontend/`: Vite + React + TS con ESLint + Prettier. **No tiene ningún test runner instalado todavía** — hay que agregar Vitest (recomendado por integrar nativamente con Vite, más rápido que Jest en este stack) + Testing Library desde cero.
- **Base de datos local:** Postgres corriendo vía Docker Compose (`docker-compose.yml` en la raíz, servicio `clanes-postgres`, DB/usuario/password `clanes`/`clanes`/`clanes_dev`, puerto 5432). Prisma instalado y conectado en `backend/` (`prisma/schema.prisma` sin modelos todavía — eso empieza en la Etapa 1 con el modelo `User`). `backend/.env` tiene el `DATABASE_URL` real; `backend/.env.example` es la referencia versionada.
- Para levantar la DB en una sesión nueva: `docker compose up -d` desde la raíz del proyecto (`c:\Users\Windows\Documents\clanes`).
- El grafo de conocimiento (`codebase-memory-mcp`) tiene una **UI de visualización en vivo** disponible aparte del binario que usa Claude Code: `C:\Users\Windows\AppData\Local\codebase-memory-mcp-ui\codebase-memory-mcp.exe --ui=true --port=9749`, se deja corriendo en una terminal aparte y se accede en `http://127.0.0.1:9749`. No es parte del plan de trabajo del producto, es una herramienta de apoyo para el propio desarrollo.
- Se agregó a `agents.md` una regla nueva: para cualquier tarea de Prisma, consultar primero `backend/.agents/skills/` (skills de referencia oficiales generadas por `prisma init`, con `SKILL.md` + `references/` por subtema).

### Decisiones relevantes de `desiciones.md` para [0.3]

- No hay una decisión explícita sobre qué usar en frontend entre Jest y Vitest — el ítem del plan las deja como alternativas equivalentes ("Vitest o Jest"). Dado que el frontend ya usa Vite, **Vitest es la elección natural** (comparte config/transform con Vite, sin necesitar Babel/ts-jest aparte); se recomienda usarlo salvo que el usuario prefiera Jest explícitamente.
- El backend usa Jest por ser lo que trae NestJS por defecto (no hay decisión en contra documentada).

### Pendientes/dudas a resolver antes de continuar

- Confirmar con el usuario si frontend usa **Vitest** (recomendado) o **Jest** antes de instalar, ya que no está zanjado en `desiciones.md`.
- Ninguna otra dependencia bloqueante: Postgres y Prisma ya están operativos si alguna prueba futura necesitara la DB (no debería ser el caso para esta tarea, que es solo smoke test de test runners).
