## Estado: no hay ninguna tarea pendiente en `plan_de_trabajo.md`

**Todas las etapas del plan están completas** (0 a 21, incluida la v1.1 completa: Etapas 11 a 21). La Etapa 21 (`[21.1]`, única tarea) se cerró en esta sesión, y era la última tarea con `[ ] Pendiente` en todo el archivo — se confirmó con una búsqueda explícita (`grep "\[ \] Pendiente"` sobre `plan_de_trabajo.md`) sin resultados.

### Qué significa esto para la próxima sesión

No hay que "seguir con la siguiente tarea del plan" porque no queda ninguna. Las opciones razonables para la próxima sesión son:

1. **Commitear/pushear el acumulado** — ver sección de abajo, es la opción más urgente y ya se le planteó a la usuaria varias veces sin resolver.
2. **Definir una nueva etapa/tarea** a pedido de la usuaria (patrón ya usado varias veces en esta sesión: la usuaria pide una funcionalidad o reporta un bug, se agrega como etapa nueva al plan — a veces priorizada por sobre el resto — y se ejecuta).
3. **Retomar el trabajo de dominio fuera del plan** (`.docs/config_dominio.md`, ver abajo) si la usuaria lo menciona.
4. Revisar si alguno de los "fixes puntuales fuera del orden del plan" (ver lista abajo) necesita convertirse en una tarea formal del plan con su propia prueba unitaria documentada, si se considera que merece quedar registrado con ese nivel de detalle.

**No asumir de memoria que sigue existiendo una tarea `[ ]` pendiente sin volver a leer `plan_de_trabajo.md` primero** — si esta sesión fue la última en tocarlo, está al día, pero si pasó tiempo o hubo otra sesión intermedia sin actualizar este archivo, confirmar releyendo el plan completo antes de asumir que sigue vacío.

### Última tarea cerrada: [21.1] Corrige el reseteo de paginación al editar un campo en "Jugadores del clan"

- **Causa raíz real** (distinta de lo que anticipaba el plan): `autoResetPageIndex` (default `true` de `@tanstack/react-table`) resetea la página a 1 ante **cualquier** nueva referencia del array `data`, no solo cuando cambia la cantidad de filas — confirmado leyendo el código fuente de `@tanstack/table-core` antes de tocar nada. La "solución preferida" que proponía el plan (`setQueryData` en vez de `invalidateQueries`) **no hubiera alcanzado por sí sola**, porque también produce una referencia nueva del array.
- **Fix real:** en el componente compartido `DataTable.tsx` — `autoResetPageIndex: false` + reset manual de la página solo en `onSortingChange` y en el `onChange` del buscador global (el buscador no pasa por `table.setGlobalFilter`, hubo que resetear directo ahí). Arregla `PlayersPage` y `ReturnsPage` (y cualquier futura pantalla con `DataTable`) de una sola vez, sin tocar código de esas páginas.
- Verificación: 2 tests nuevos en `DataTable.test.tsx`, 1 test nuevo en `PlayersPage.test.tsx` reproduciendo el escenario exacto reportado (25 barcos, editar en página 2, confirmar que no vuelve a la 1). Suite completa frontend 43/43. Tarea **frontend-only** confirmada (`git status backend/` limpio) — no aplicó el gate de `docker build`/Railway.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver. Cualquier tarea que suba imágenes reales en local va a fallar hasta que la usuaria las revise/regenere en el dashboard de Cloudinary.
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado (típicamente tras tocar `schema.prisma`), borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en ningún `docker build --no-cache` reciente. Sí puede aparecer un **corte de red transitorio** al descargar paquetes del SO (`deb.debian.org`) durante el build — no relacionado con el código, se resuelve reintentando el build.
- **Limitación de entorno: no hay navegador headless disponible** (Playwright/Chromium bloqueado por política de Windows). Verificar siempre con tests de componente + revisión de código, no captura de navegador real.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito (`-p <host>:<container>`) y usar `--add-host=host.docker.internal:host-gateway` + `host.docker.internal` en `DATABASE_URL`.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas explícitamente con `-e VAR=valor` si hace falta que combinen con un JWT firmado a mano.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas al directorio actual, no rutas absolutas estilo `/c/Users/...`.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión.
- **Servidores de desarrollo locales:** quedaron corriendo para prueba manual de la usuaria — backend con `node dist/main.js` (puerto 3000, PID en `/tmp/backend-run.pid`) y frontend con Vite (puerto 5173, PID en `/tmp/frontend-dev.pid`, con HMR real — el fix de `[21.1]` ya se recargó solo ahí). **`npm run start:dev` (modo watch de Nest) falla en este entorno** con `Cannot find module 'dist/main'` — usar siempre build + `node dist/main.js`; si se edita código de backend, parar el proceso, reconstruir y reiniciar a mano.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real (sin comillas) del entorno que se esté probando.
- **`psql` no está en el PATH:** usar `node -e` con `@prisma/adapter-pg` + `PrismaClient` generado desde `backend/dist/generated/prisma/client` (no `src/generated`) para queries ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — nameservers cambiados y propagados, registros cargados. Falta confirmar "Active" en Cloudflare + SSL en Railway, y completar pasos 5-7 de `.docs/config_dominio.md`. No se tocó en ninguna sesión reciente.
- **Fixes puntuales fuera del orden del plan, hechos en sesiones recientes** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): invalidación de queries faltante tras declarar barco/aprobar jugador; selector de zona horaria real al crear eventos (antes forzaba UTC); estado de evento (Próximamente/En curso/Finalizado) con filtro "Ver finalizados"; columna "Restante" en la tabla de Retornos; y ahora el fix de paginación de `[21.1]` (este sí quedó como tarea formal del plan).
- **Pendiente de commit/push — ahora es el punto más urgente:** con el plan completo (todas las etapas cerradas) y **ninguna tarea pendiente**, este es el mejor momento posible para proponerle a la usuaria commitear/pushear todo el acumulado — no hay ninguna tarea a medio terminar que quede cortada. El working tree acumula un volumen muy grande sin commitear desde hace muchísimas sesiones (`[16.2]` en adelante). Se le preguntó varias veces y eligió seguir sumando trabajo cada vez — pero con el plan vacío, no hay razón para seguir posponiéndolo. **Insistir con más fuerza en esta sesión si se retoma el trabajo.**
