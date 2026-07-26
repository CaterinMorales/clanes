## Estado: no hay ninguna tarea pendiente en `plan_de_trabajo.md`

**Todas las etapas del plan están completas** (0 a 25). La Etapa 25 (`[25.1]` tokens+botones, `[25.2]` componente `Alert`+migración — "Rediseño visual") se cerró en esta sesión y era la última con `[ ] Pendiente` en todo el archivo — confirmado con una búsqueda explícita (`grep "\[ \] Pendiente"` sobre `plan_de_trabajo.md`) sin resultados.

### Qué significa esto para la próxima sesión

No hay que "seguir con la siguiente tarea del plan" porque no queda ninguna. Las opciones razonables para la próxima sesión son:

1. **Definir una nueva etapa/tarea** a pedido de la usuaria (patrón ya usado varias veces: la usuaria pide una funcionalidad o reporta un bug, se agrega como etapa nueva al plan y se ejecuta).
2. **Retomar el trabajo de dominio fuera del plan** (`.docs/config_dominio.md`, ver abajo) si la usuaria lo menciona.
3. Revisar si alguno de los "fixes puntuales fuera del orden del plan" (ver lista abajo) necesita convertirse en una tarea formal del plan con su propia prueba unitaria documentada.
4. **Continuar el rediseño visual** si la usuaria lo pide: la Etapa 25 cubrió tokens/botones/alertas en pantallas representativas, pero quedan pantallas que no se tocaron (ver detalle abajo) y no se introdujo iconografía pirata ni se rediseñaron tarjetas/tablas/layout general — quedó fuera de alcance salvo pedido explícito.

**No asumir de memoria que sigue existiendo una tarea `[ ]` pendiente sin volver a leer `plan_de_trabajo.md` primero.**

### Última tarea cerrada: imagen de fondo pirata en Login y AppLayout (fix puntual, no es una etapa formal)

- La usuaria proveyó `frontend/src/assets/public/fondo_inicio.png` (9.5 MB, sin comprimir) para decorar el login y el fondo general de la plataforma.
- **Se optimizó antes de usarla:** convertida a WebP redimensionado (1920px máx, calidad 75) con `sharp` instalado/desinstalado temporalmente para esta única tarea — resultado 313 KB (~30x más liviano). El PNG original y cualquier intermedio se descartaron; el único asset final es `frontend/src/assets/public/fondo_inicio_701.webp`.
- Aplicada como `background` en `LoginPage.module.scss` (overlay más transparente, `--overlay-hero`, para que se note la imagen) y en `AppLayout.module.scss` (overlay mucho más opaco, `--overlay-app`, para que sea una textura sutil detrás de pantallas densas sin afectar legibilidad), con tokens nuevos por tema en `_tokens.scss`.
- Verificado con `npm run build` (asset hasheado/deduplicado correctamente, 313 KB en `dist/assets`) y con el dev server (SCSS compila con la ruta resuelta). **No se pudo verificar visualmente con captura de pantalla** (no hay navegador headless en este entorno) — si la usuaria nota algo raro visualmente (posición, tamaño, contraste del overlay), revisar primero `LoginPage.module.scss`/`AppLayout.module.scss` antes de asumir que el bug está en otro lado.
- Suite completa frontend 58/58 (un fallo transitorio de workers de Vitest por el churn de instalar/desinstalar `sharp`, se resolvió al reintentar — no relacionado con el código).
- Archivos tocados: `frontend/src/assets/public/fondo_inicio_701.webp` (nuevo), `_tokens.scss`, `LoginPage.module.scss`, `AppLayout.module.scss`.
- **No commiteado** — igual que el resto de los cambios de esta sesión. Ojo: la imagen original de 9.5 MB que trajo la usuaria **ya no existe** en el working tree (se reemplazó por el WebP optimizado) — si en algún momento se pierde el WebP sin querer, no hay forma de regenerarlo sin que la usuaria vuelva a proveer el PNG original.

### Tarea cerrada previa: fix de contraste en ventanas emergentes en modo oscuro (fix puntual, no es una etapa formal)

- **Bug:** en modo oscuro, `ConfirmDialog`/`NotificationsBell` usaban `--color-paper` (fondo siempre claro) + `--color-text` (texto claro en modo oscuro) → texto casi invisible. Mismo bug en 2 inputs de `DataTable` (buscador y selector de filas por página).
- **Fix:** el fondo de los popups pasa a `--color-surface-raised` (token de la Etapa 25), y los inputs de `DataTable` pasan a `--color-bg`, igual que el resto de inputs de la app.
- Verificado: suite completa frontend 58/58, `npm run build` limpio. Sin cambios de lógica, solo CSS.
- Archivos tocados: `ConfirmDialog.module.scss`, `NotificationsBell.module.scss`, `DataTable.module.scss`.
- **No commiteado** — igual que el resto de los cambios de esta sesión.

### Tarea cerrada previa: Etapa 25 — Rediseño visual: tokens de paleta, sistema de botones y componente Alert (`[25.1]` + `[25.2]`)

- **Qué se hizo:** primero se documentó la decisión en `.docs/desiciones.md` (validación de la paleta pirata/naval existente con criterio de contraste WCAG y diferenciación semántica — se mantuvo, no se reemplazó ningún HEX), luego se convirtió en Etapa 25 del plan y se ejecutó.
- **Tokens nuevos** en `frontend/src/styles/_tokens.scss`: `--color-surface-raised`, `--color-accent-hover`, `--color-accent-2-hover`, `--color-success-hover`, `--color-danger-bg`, `--color-success-bg`, `--color-accent-bg`, `--shadow-sm`, `--shadow-md`, `--radius-sm/md/lg/pill`.
- **Sistema de botones**: nuevo `frontend/src/styles/_buttons.scss` (clases globales `.btn-primary`/`.btn-secondary`/`.btn-danger`/`.btn-ghost`, con hover/focus-visible/active/disabled). Aplicado en `ConfirmDialog` (cascada a ~10+ pantallas), `PlayersPage`, `EventsPage`/`EventDesigns`/`EventEditForm`, `DesignItem`, `ReturnRowForm`. **No se tocaron todas las pantallas del sistema** — el resto (`FinesPage`, `DonationsPage`, `DonationRulesPage`, `EnemiesPage`, `PendingUsersPage`, `MyDonationsPage`, etc.) siguen con sus botones nativos/estilos locales sin las clases nuevas, salvo los que ya quedaron cubiertos indirectamente por usar `ConfirmDialog`. Si la usuaria pide "que se vea igual en todos lados", falta aplicar `.btn-*` al resto de los formularios.
- **Componente `Alert`** (`frontend/src/components/Alert/Alert.tsx`): 3 variantes con ícono y fondo tenue. Migradas las 13 pantallas que mostraban banners de éxito/error de **mutación** (`mutation.isError`/`isSuccess`) como texto plano. **Decisión de alcance explícita:** los mensajes de validación por campo de React Hook Form (`errors.campo.message`) se dejaron como texto plano a propósito — convertirlos en cajas de alerta sería ruido visual (una caja por cada input inválido). Solo se migró lo que el pedido original describía ("alertas sobre acciones").
- Verificación: 3 tests nuevos de `Alert.tsx`, suite completa frontend 58/58 sin tocar ningún test existente, `tsc -b --force` y `npm run build` (Vite) limpios.
- **Tarea frontend-only** — no aplicó el gate de `docker build`.
- Archivos tocados: `frontend/src/styles/_tokens.scss`, `_buttons.scss` (nuevo), `global.scss`, `frontend/src/components/Alert/` (nuevo, 3 archivos), `ConfirmDialog.tsx`+scss, y 13+ archivos de pantallas (código + limpieza de `*.module.scss`). Detalle completo en `tareas_realizadas.md`.
- **Nada de esto está commiteado todavía** — sumado a lo pendiente de commit de sesiones/tareas anteriores (Etapas 22, 23, 24, fix de TeamSpeak). Ver sección de commit/push abajo.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **Rediseño visual incompleto por diseño** (ver arriba): quedan pantallas sin migrar a `.btn-*`/sin revisar si tienen alertas de mutación no detectadas por el grep usado en esta sesión (`\.isError &&|\.isSuccess &&`). Si aparecen nuevas pantallas con botones o alertas, usar las clases/componente ya creados en vez de estilos ad-hoc.
- **Si la usuaria pide desplegar a producción (Railway):** la migración de la Etapa 23 (`20260726062701_design_winner_queue_by_ship`) tiene backfill pensado para correr seguro sobre datos reales existentes, pero **no fue probada contra la base de producción real**, solo contra la copia local. Recomendar correrla en un entorno controlado/con backup antes de aplicarla en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado (típicamente tras tocar `schema.prisma` o cualquier archivo de `src/`), borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir. Un build de Docker exitoso NO implica que el `dist/` local esté actualizado — son builds independientes, correr `npm run build` local también.
- **`prisma migrate dev` no funciona en este entorno** (no interactivo) — para cambios de schema que requieren backfill de datos existentes, generar la carpeta de migración a mano (`YYYYMMDDHHMMSS_nombre`) y escribir el SQL directamente, aplicando con `prisma migrate deploy`.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto** — si el build de Docker falla en `frontend-build` con errores de TS que no aparecieron en un chequeo rápido, correr `npx tsc -b --force` en `frontend/` antes de reintentar.
- **Matar procesos locales por PID de forma confiable en este entorno:** no confiar en el PID devuelto por `$!` de un `nohup comando &` en Bash tool si se lanzó en una invocación anterior — usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en ningún `docker build --no-cache` reciente.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar siempre con tests de componente + revisión de código, no captura de navegador real.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito (`-p <host>:<container>`) y usar `--add-host=host.docker.internal:host-gateway` + `host.docker.internal` en `DATABASE_URL`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas explícitamente con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas al directorio actual, no rutas absolutas estilo `/c/Users/...`.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173, HMR real). **`npm run start:dev` (modo watch de Nest) falla en este entorno** con `Cannot find module 'dist/main'` — usar siempre build + `node dist/main.js`.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real (sin comillas) del entorno que se esté probando.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` generado desde `backend/dist/generated/prisma/client` (no `src/generated`, que queda en TS sin compilar) para queries ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados, registros cargados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en ninguna sesión reciente.
- **Fixes puntuales fuera del orden del plan, hechos en sesiones recientes** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): invalidación de queries faltante tras declarar barco/aprobar jugador; estado de evento (Próximamente/En curso/Finalizado) con filtro "Ver finalizados"; columna "Restante" en la tabla de Retornos; botón "Copiar" para TeamSpeak en Inicio; fix de paginación de `[21.1]` (quedó como tarea formal del plan).
- **Commit/push:** hay cambios de las Etapas 22, 23, 24, 25, del fix de TeamSpeak, y del rediseño visual sin commitear al cierre de esta sesión. Verificar con `git status`/`git diff` antes de asumir el estado — no repetir el error de sesiones anteriores de declarar un "acumulado" sin verificar primero, pero tampoco asumir que ya está commiteado sin chequear.
