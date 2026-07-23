## Próxima tarea: [3.6] Listado de donaciones con filtros

**Descripción (de `plan_de_trabajo.md`):** endpoint `GET /donations?tipo=&estado=` y vista tabular en frontend con filtros por tipo y estado.

**Verificación esperada:** aplicar un filtro por tipo `multa` y estado `pendiente` muestra solo las donaciones que cumplen ambas condiciones.

**Prueba unitaria:** `donations.service.spec.ts` — el query con filtros combinados retorna el subconjunto esperado (dataset de prueba con distintos tipos/estados).

**Definición de hecho de la Etapa 3** (se cierra con esta tarea): admin puede registrar donaciones aprobadas directamente, jugador puede solicitar con evidencia, y el listado filtra correctamente. Tests en verde.

> **Numeración:** esta tarea era `[3.5]` en el plan original antes de insertar `[3.3] Layout y navegación lateral responsiva` (agregada fuera de plan). Ver `tareas_realizadas.md` para el historial completo si hace falta.

### Estado actual del backend (después de [3.1]-[3.5], Etapa 3 casi completa)

- **`DonationsModule` ya tiene `POST /donations` (admin, alta directa aprobada) y `POST /donations/request` (cualquier aprobado, con evidencia, queda pendiente)**. Esta tarea agrega `GET /donations` con query params opcionales `tipo`/`estado`.
- **Quién puede ver el listado y qué ve cada quien no está 100% definido por el plan** — decidir con criterio antes de implementar. Lo más consistente con el resto del proyecto (ver `GET /players`, accesible a cualquier `APROBADO`): el jugador ve **sus propias** donaciones (ya cubierto en cierta forma por la futura Etapa 6 "Historial personal de donaciones", `GET /donations/me` — **no confundir esta tarea con esa**, son cosas distintas) y el admin ve **todas**. Revisar `funcionalidades.md` línea 11: "Vista tabular con monto, moneda, fecha, motivo, tipo... y estado... con filtros por tipo y estado" — está descripta en el contexto de "Listado de donaciones del clan" (funcionalidad 6), que por el nombre suena a vista de administración general, no personal. Razonable: `GET /donations` con filtros es **admin-only** (`RolesGuard`+`@Roles(ADMIN)`, mismo patrón que `PATCH /ships/:id`), y la vista personal del jugador queda para la Etapa 6 dedicada (`GET /donations/me`, tarea `[6.1]`). Si se decide diferente al implementar, dejarlo anotado en `tareas_realizadas.md` con el razonamiento.
- Filtros: `tipo` y `estado` como query params opcionales (`GET /donations`, `GET /donations?tipo=MULTA`, `GET /donations?estado=PENDIENTE`, `GET /donations?tipo=MULTA&estado=PENDIENTE` combinados). Validar que si vienen, sean valores válidos del enum correspondiente (mismo patrón de validación manual ya usado, sin `class-validator`).
- Debería incluir el nombre del jugador (join con `User`, mismo patrón que `ShipsService.findPlayers()` con `include: { user: { select: { nombre: true } } }`) para que la tabla del frontend sea útil sin tener que resolver `userId` a nombre por separado.

### Estado actual del frontend

- **`DonationsPage` ya existe** (`/donaciones`) pero hoy es 100% formulario (alta para admin, solicitud para jugador) — esta tarea probablemente necesite agregar el listado en la misma pantalla (ej. el formulario arriba, la tabla de `DataTable` abajo, visible solo para admin ya que se decidió arriba que el listado es admin-only) o una pestaña/sección aparte. Usar criterio.
- **Reutilizar `DataTable`** (`frontend/src/components/DataTable/`) tal cual, con filtros de tipo/estado como controles aparte (selects) que disparan un refetch de `GET /donations?tipo=&estado=` vía TanStack Query (`queryKey: ['donations', tipo, estado]`), no el filtro de texto libre que ya trae `DataTable` internamente (ese sigue funcionando en paralelo sobre las columnas visibles, son cosas independientes).
- Columnas sugeridas: jugador, monto, moneda, fecha, motivo, tipo, estado — sin acciones de aprobar/rechazar todavía (eso es Etapa 4, `[4.1]`/`[4.2]`, tarea aparte).

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** `Sidebar`/drawer mobile (`[3.3]`), `DonationsPage` con sus dos formularios (`[3.4]`/`[3.5]`) y el `<input type="file">` en particular no se probaron visualmente todavía (agente sin herramienta de browser). Si el usuario ya los probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio.
- **Al probar subida de archivos por `curl` en Windows/Git Bash:** escribir el archivo temporal con una ruta relativa dentro del propio directorio de trabajo (ej. `./evidencia-test.png`), no con rutas tipo `/tmp/...` — Git Bash y los `node.exe` nativos no resuelven `/tmp` de la misma manera y falla con `ENOENT`.
- **Pendiente de commit/push:** `[3.3]`, `[3.4]` y `[3.5]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). El resto (`[2.3]`, fix de CORS, `[3.1]`, `[3.2]`) ya está subido.
