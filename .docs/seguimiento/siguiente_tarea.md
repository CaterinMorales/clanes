## Próxima tarea: [7.1] Modelos `Event` y `Design` en Prisma

**Descripción (de `plan_de_trabajo.md`):** `Event` (nombre, fechas) 1:N con `Design` (nombre del diseño); tabla intermedia `DesignWinner` (designId, userId) para marcar ganadores.

**Verificación esperada:** `prisma studio` refleja la relación N:N entre diseños y jugadores vía `DesignWinner`.

**Prueba unitaria:** no aplica (schema, sin lógica).

### Estado actual del backend

- Modelo puro de schema, análogo a `[1.1]`/`[2.1]`/`[3.1]`/`[5.1]` — sin lógica de negocio en esta tarea, eso es de `[7.2]`/`[7.3]`.
- `Event`: nombre, fechas (revisar si el plan implica fecha de inicio/fin o una sola fecha — `funcionalidades.md`/`objetivos.md` no lo detallan explícitamente en lo visto hasta ahora, usar criterio y documentar la decisión).
- `Design`: nombre, relación N:1 con `Event` (un evento tiene varios diseños).
- `DesignWinner`: tabla intermedia N:N entre `Design` y `User` (`designId`, `userId`), sin campos propios más allá de la relación (a menos que el plan de `[7.3]` sugiera guardar algo más, como fecha de marcado — revisar `[7.3]` antes de definir el modelo final ya que ese es quien consume esta tabla).
- Correr `npx prisma migrate dev --name add_event_design_models` + `npx prisma generate` explícito (Prisma 7.x sigue sin correrlo solo).

### Estado actual del frontend

- No aplica a esta tarea (solo schema). La UI de alta de eventos/diseños es `[7.2]`.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso — confirmar antes si no se está seguro de quién los levantó.
- **Al probar con `curl`/`psql` en Windows/Git Bash:** `psql` no está en el PATH de este entorno — usar un script `node -e` con el paquete `pg` (ya es dependencia del backend vía `@prisma/adapter-pg`) para queries/inserts/deletes ad-hoc de verificación manual, con rutas relativas para archivos temporales si hicieran falta (nunca `/tmp/...`, falla con `ENOENT`).
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken` (dependencia transitiva de `@nestjs/jwt`), firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env` — patrón ya usado y verificado para probar endpoints protegidos manualmente sin credenciales reales de Google.
- **Pendiente de commit/push:** `[3.3]` a `[6.1]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
