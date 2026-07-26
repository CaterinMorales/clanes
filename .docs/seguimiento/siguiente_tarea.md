## Estado: no hay ninguna tarea pendiente en `plan_de_trabajo.md`

**Todas las etapas del plan están completas (0 a 30).** La Etapa 30 (`[30.1]` favicon, `[30.2]` logo — "Favicon y logo con identidad visual pirata") se cerró en esta sesión y era la última con `[ ] Pendiente` en todo el archivo — confirmado con una búsqueda explícita (`grep "\[ \] Pendiente"` sobre `plan_de_trabajo.md`) sin resultados.

### Qué significa esto para la próxima sesión

No hay que "seguir con la siguiente tarea del plan" porque no queda ninguna. Las opciones razonables para la próxima sesión son:

1. **Definir una nueva etapa/tarea** a pedido de la usuaria (patrón ya usado muchas veces en esta sesión: la usuaria pide una funcionalidad o reporta un bug, se agrega como etapa nueva al plan y se ejecuta — ver Etapas 22 a 30, todas nacieron así).
2. **Retomar el trabajo de dominio fuera del plan** (`.docs/config_dominio.md`, ver abajo) si la usuaria lo menciona — migración DNS de `clanes.site` a Cloudflare, sin tocar en ninguna sesión reciente.
3. Revisar si alguno de los "fixes puntuales fuera del orden del plan" (ver lista abajo) necesita convertirse en una tarea formal del plan con su propia prueba unitaria documentada.
4. **Commitear y pushear** — hay un volumen grande de trabajo de esta sesión sin commitear (ver sección de abajo). Es probablemente lo más urgente si la usuaria no tiene una tarea nueva puntual.

**No asumir de memoria que sigue existiendo una tarea `[ ]` pendiente sin volver a leer `plan_de_trabajo.md` primero** — si esta sesión fue la última en tocarlo, está al día, pero si pasó tiempo o hubo otra sesión intermedia sin actualizar este archivo, confirmar releyendo el plan completo antes de asumir que sigue vacío.

### Última tarea cerrada: Etapa 30 — Favicon y logo con identidad visual pirata (`[30.1]` + `[30.2]`)

- **Favicon:** se reemplazó `frontend/public/favicon.svg` (rayo púrpura por defecto de Vite) por una calavera con tibias cruzadas en `--color-accent` (dorado) sobre `--color-bg` (navy) — mismos hex que la paleta de `.docs/desiciones.md`, hardcodeados porque un SVG externo no puede leer CSS Custom Properties de la página.
- **Logo:** nuevo componente `frontend/src/components/Logo/Logo.tsx` — mismo diseño pero como SVG inline en JSX usando `var(--color-accent)`/`var(--color-bg)`, así que se adapta solo a modo claro/oscuro (a diferencia del favicon estático). Integrado en `Sidebar.tsx` junto al texto "Clanes" (desktop y mobile).
- Verificación: suite completa frontend 69/69, `tsc -b --force` y `npm run build` limpios (confirmado que `favicon.svg` nuevo se copia a `dist/`). **No se pudo verificar visualmente con captura de pantalla** (no hay navegador headless en este entorno) — si la usuaria nota algo raro visualmente, revisar `Logo.tsx`/`Sidebar.module.scss` antes de asumir que el bug está en otro lado.
- **Tarea frontend-only** — no aplicó el gate de `docker build`.
- Archivos tocados: `frontend/public/favicon.svg`, `frontend/src/components/Logo/Logo.tsx` (nuevo), `frontend/src/components/Sidebar/Sidebar.tsx`, `Sidebar.module.scss`.
- **Nada de esto está commiteado todavía** — sumado a todo lo pendiente de commit de tareas anteriores en esta sesión (ver abajo).

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional antes de forzar la clase genérica (visto en la Etapa 29 con el botón "Copiar TeamSpeak").
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente en varias etapas (25, 28, 29). Si una pantalla nueva tiene botones que "no cambian de estilo" pese a tener la clase `.btn-*` aplicada, sospechar de un selector compuesto sin scope en su `*.module.scss`.
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo de autogestión, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva se agregara en una etapa posterior de la misma sesión (visto en `[27.1]` y `[28.1]` con `DesignWinClaim`).
- **Si la usuaria pide desplegar a producción (Railway):** la migración de la Etapa 23 (`20260726062701_design_winner_queue_by_ship`) tiene backfill pensado para correr seguro sobre datos reales existentes, pero **no fue probada contra la base de producción real**, solo contra la copia local. La migración de la Etapa 26 (`20260726113213_design_win_claim`) es puramente aditiva, sin ese riesgo. Recomendar correr ambas en un entorno controlado/con backup antes de aplicarlas en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir. Un build de Docker exitoso NO implica que el `dist/` local esté actualizado.
- **`prisma migrate dev --create-only` SÍ funciona en este entorno no interactivo para cambios puramente aditivos** (tabla/columna nueva sin pérdida de datos) — confirmado en la Etapa 26.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto** — si el build de Docker falla en `frontend-build` con errores de TS que no aparecieron en un chequeo rápido, correr `npx tsc -b --force` en `frontend/` antes de reintentar.
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en ningún `docker build --no-cache` reciente.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar siempre con tests de componente + revisión de código, no captura de navegador real.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas, no absolutas estilo `/c/Users/...`.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173, HMR real). **`npm run start:dev` falla en este entorno** — usar siempre build + `node dist/main.js`.
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` de `backend/dist/generated/prisma/client`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en ninguna sesión reciente.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): invalidación de queries faltante tras declarar barco/aprobar jugador; estado de evento con filtro "Ver finalizados"; columna "Restante" en Retornos; botón "Copiar" para TeamSpeak; fix de contraste en ventanas emergentes (modo oscuro); imagen de fondo pirata (2 iteraciones); fix de paginación de `[21.1]` (quedó como tarea formal del plan).
- **Commit/push — probablemente lo más urgente para la próxima sesión:** hay una sesión entera de trabajo sin commitear: Etapas 22 (colas de diseño), 23 (ganar por cuenta), 24 (editar eventos), 25 (rediseño visual: paleta/botones/alertas), 26 (jugador en cola + reclamos), 27 (editar/eliminar diseños), 28 (autogestión de cuentas), 29 (rollout de botones), 30 (favicon/logo), más los fixes puntuales de TeamSpeak, contraste de popups, e imagen de fondo. Verificar con `git status`/`git diff` antes de armar el commit — no asumir el contenido exacto sin chequear primero (para no repetir el error de sesiones anteriores de declarar un "acumulado" sin verificar).
