## Estado: hay tareas pendientes en `plan_de_trabajo.md` — próxima: `[30.1]`

La Etapa 29 (`[29.1]` — "Completar el rollout del sistema de botones/alertas a las pantallas restantes") se cerró en esta sesión. Quedan 2 tareas pendientes, ambas de la Etapa 30: `[30.1]` y `[30.2]` — confirmado con `grep "\[ \] Pendiente" plan_de_trabajo.md`. Al cerrar `[30.2]` **no queda ninguna tarea pendiente en todo el plan**.

**Antes de arrancar, releer `plan_de_trabajo.md` — sección "Etapa 30"** — esto es solo un índice de estado, el detalle técnico completo está en el plan.

### Próxima tarea a ejecutar: `[30.1]` Favicon con temática pirata

Primera tarea de la Etapa 30 ("Favicon y logo con identidad visual pirata"), **frontend-only, sin backend** — no aplica el gate de Docker. Diseñar un favicon SVG simple (sin depender de un ícono de terceros) con motivo pirata coherente con la paleta ya definida (`--color-accent` dorado sobre `--color-bg` navy — ver `.docs/desiciones.md`), reemplazando el favicon por defecto de Vite. Revisar primero `frontend/index.html` (el `<link rel="icon">` actual) y `frontend/public/` (dónde vive el asset actual) antes de crear el archivo nuevo.

Después sigue `[30.2]` (logo en el Sidebar, mismo estilo/paleta que el favicon). Con eso se cierra la Etapa 30 y **todo el plan queda sin tareas pendientes** — la próxima sesión debería confirmarlo con el mismo `grep` antes de asumir que hay algo para hacer.

### Resumen de lo que queda (`[ ] Pendiente`)

- **Etapa 30** — Favicon (`[30.1]`) y logo en el Sidebar (`[30.2]`) con la identidad visual pirata ya definida (paleta, imagen de fondo del login/AppLayout).

### Última tarea cerrada: Etapa 29 — Rollout completo de `.btn-*` a las pantallas restantes (`[29.1]`)

- **Qué se hizo:** se lanzó un agente Explore (solo lectura) para relevar cada botón sin clase y cada selector CSS `.contenedor button { ... }` sin scope (que pisa las clases `.btn-*` por especificidad) en `FinesPage`, `DonationsPage` (4 archivos), `DonationRulesPage`, `EnemiesPage`, `PendingUsersPage`, `MyDonationsPage`. Se migraron los botones de submit a `.btn-primary` y los triggers de `ConfirmDialog` a `.btn-primary`(Aprobar)/`.btn-danger`(Rechazar/Eliminar), corrigiendo 2 selectores sin scope encontrados (`.reviewActions button`, `.actions button`).
- **Alcance ampliado más allá de la lista explícita:** un grep final de `styles.submitButton` residual encontró y migró también `HomePage.tsx` (Publicar anuncio/Eliminar anuncio) y el formulario completo de `DeclareShipsPage.tsx` (Agregar barco/Confirmar/Quitar), con la misma corrección de selectores sin scope. El botón "Copiar TeamSpeak" de `HomePage.tsx` se dejó sin tocar a propósito (tiene un estilo bespoke coherente con los links sociales adyacentes, migrarlo a `.btn-ghost` habría roto esa paridad visual) — **criterio para futuras tareas similares: no todo botón sin clase debe migrarse automáticamente, revisar si ya tiene un tratamiento visual intencional distinto antes de forzar la clase genérica**.
- Verificación: suite completa frontend 69/69 sin ajustar ningún test existente, `tsc -b --force` y `npm run build` limpios (CSS del bundle bajó de 30.62 KB a 28.70 KB al eliminar reglas duplicadas).
- **Tarea frontend-only** — no aplicó el gate de `docker build`.
- Archivos tocados: ver detalle completo en `tareas_realizadas.md` (9 pantallas + sus `*.module.scss`).
- **Nada de esto está commiteado todavía** — sumado a todo lo pendiente de commit de tareas anteriores en esta sesión.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional (ej. el botón "Copiar TeamSpeak" de `HomePage.tsx`, que combina con los links de `.socialList`) antes de forzar la clase genérica y romper una paridad visual ya buscada.
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente, visto en la Etapa 25, la Etapa 28 (`DeclareShipsPage.module.scss`) y ahora en la Etapa 29 (`DonationsPage.module.scss`, `PendingUsersPage.module.scss`). Si aparece una pantalla nueva con botones que "no cambian de estilo" pese a tener la clase `.btn-*` aplicada, sospechar primero de un selector compuesto sin scope en el `*.module.scss` de esa pantalla.
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo de autogestión, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva (`DesignWinClaim`) se agregara en una etapa posterior de la misma sesión (visto en `[27.1]` y `[28.1]`).
- **Si la usuaria pide desplegar a producción (Railway):** la migración de la Etapa 23 (`20260726062701_design_winner_queue_by_ship`) tiene backfill pensado para correr seguro sobre datos reales existentes, pero **no fue probada contra la base de producción real**, solo contra la copia local. La migración de la Etapa 26 es puramente aditiva, sin ese riesgo. Recomendar correr ambas en un entorno controlado/con backup antes de aplicarlas en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir. Un build de Docker exitoso NO implica que el `dist/` local esté actualizado.
- **`prisma migrate dev --create-only` SÍ funciona en este entorno no interactivo para cambios puramente aditivos** — confirmado en la Etapa 26.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto** — si el build de Docker falla en `frontend-build` con errores de TS que no aparecieron en un chequeo rápido, correr `npx tsc -b --force` en `frontend/` antes de reintentar.
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en ningún `docker build --no-cache` reciente.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar siempre con tests de componente + revisión de código, no captura de navegador real. **Relevante para `[30.1]`/`[30.2]`: no se podrá verificar visualmente el favicon/logo con captura de pantalla, solo por código/build.**
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas, no absolutas estilo `/c/Users/...`.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173, HMR real). **`npm run start:dev` falla en este entorno** — usar siempre build + `node dist/main.js`.
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` de `backend/dist/generated/prisma/client`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en ninguna sesión reciente.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): invalidación de queries faltante tras declarar barco/aprobar jugador; estado de evento con filtro "Ver finalizados"; columna "Restante" en Retornos; botón "Copiar" para TeamSpeak; fix de contraste en ventanas emergentes (modo oscuro); imagen de fondo pirata (2 iteraciones); fix de paginación de `[21.1]` (quedó como tarea formal del plan).
- **Commit/push:** hay cambios de las Etapas 22 a 29, del fix de TeamSpeak, del fix de contraste, y de la imagen de fondo sin commitear al cierre de esta sesión. Verificar con `git status`/`git diff` antes de asumir el estado.
