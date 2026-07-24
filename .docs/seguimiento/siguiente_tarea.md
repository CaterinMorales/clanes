## Próxima tarea: [10.3] Build unificado servido por NestJS

**Descripción (de `plan_de_trabajo.md`):** configurar `@nestjs/serve-static` para servir el `dist` de Vite, y ajustar el pipeline de build para que un solo comando genere ambos artefactos.

**Verificación esperada:** correr el build de producción localmente y confirmar que accediendo a la URL del backend se sirve la SPA, y que las rutas de API bajo `/api` siguen respondiendo.

**Prueba unitaria:** no aplica (verificación de infraestructura).

### Estado actual del proyecto

- **Decisión ya tomada en `desiciones.md`**: "Un solo servicio desplegado en Railway... NestJS expone la API y además sirve el build estático del frontend... NestJS sirve el `dist` de Vite mediante `@nestjs/serve-static` bajo el mismo dominio y servicio que la API."
- **Implica un cambio de rutas**: la verificación esperada menciona explícitamente que las rutas de API deben quedar bajo `/api` — esto es un cambio respecto al estado actual, donde todos los endpoints del backend (`/donations`, `/events`, `/enemies`, `/notifications`, etc.) cuelgan directamente de la raíz. Revisar cómo aplicar un prefijo global en NestJS (`app.setGlobalPrefix('api')` en `main.ts`) y qué impacto tiene sobre:
  - El frontend: **todas** las llamadas `apiFetch` (`frontend/src/lib/api.ts`) apuntan hoy a rutas sin `/api` — revisar `lib/api.ts` para ver cómo arma la URL base (¿usa una env var tipo `VITE_API_URL`, o rutas relativas asumiendo mismo origen?) y ajustar el prefijo ahí, en un solo lugar si está bien centralizado.
  - CORS (`backend/src/main.ts`, `app.enableCors(...)`): una vez que el mismo servicio sirve frontend y API bajo el mismo origen en producción, CORS deja de ser necesario en producción (aunque en desarrollo local con Vite en otro puerto seguirá haciendo falta) — no romper el flujo de desarrollo local.
  - Google OAuth callback URL y cualquier URL absoluta hardcodeada — revisar que sigan apuntando correctamente.
- **`@nestjs/serve-static` no está instalado todavía** — agregar la dependencia, configurar `ServeStaticModule.forRoot({ rootPath: join(__dirname, '..', '..', 'frontend', 'dist'), exclude: ['/api/(.*)'] })` (o el path relativo correcto una vez definida la estructura final del monorepo/build) en `AppModule`.
- **Pipeline de build único**: hoy `backend/package.json` tiene su propio `build` (`nest build && node scripts/fix-prisma-dist-extensions.js`) y `frontend/package.json` el suyo (`tsc -b && vite build`) — evaluar un script raíz o un ajuste del `build` del backend que también corra el build del frontend y copie/referencie su `dist`, de forma que "un solo comando genere ambos artefactos" tal como pide la tarea. Revisar el `Dockerfile` actual del backend (usado en cada verificación Docker de esta sesión) para ver cómo encajaría copiar también el `frontend/` y correr su build dentro de la misma imagen multi-stage.
- **Esta es la tarea de mayor riesgo/impacto de infraestructura de toda la Etapa 10** — cambia el contrato de rutas de API que consume el frontend y el pipeline de deploy. Ir con cuidado, probar el build de producción localmente de punta a punta (levantar el resultado y pegarle tanto a la SPA como a un endpoint de API) antes de dar la tarea por terminada, seguido de la verificación Docker real de siempre.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea, pero son relevantes acá)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Para esta tarea en particular, al menos se puede verificar por `curl` que la SPA se sirve (HTML) y que `/api/...` responde — a diferencia de otras tareas de UI pura, acá `curl` sí alcanza para gran parte de la verificación.
- **Regla de `agents.md` (deploy):** esta tarea modifica directamente el `Dockerfile`/pipeline de build — la reconstrucción Docker `--no-cache` y el arranque real contra DB **son obligatorios y centrales** acá, no un chequeo secundario.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` para queries/inserts/deletes ad-hoc si hiciera falta.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — útil para probar `/api/...` end-to-end tras el cambio de prefijo.
- **Ver `.docs/errores_constantes/`** antes de tocar el `Dockerfile`/pipeline de build — ya hay documentado ahí un incidente real de deploy en Railway (`railway-backend-deploy-npm-ci-y-dist-main.md`) con causas raíz específicas de este mismo proyecto.
- **Pendiente de commit/push:** `[3.3]` a `[10.2]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
