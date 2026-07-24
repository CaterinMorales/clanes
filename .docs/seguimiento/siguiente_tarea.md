## Próxima tarea: [10.2] Revisión responsive de vistas críticas

**Descripción (de `plan_de_trabajo.md`):** ajustar con mixins SASS las vistas de tabla (jugadores, donaciones, revisión de solicitudes) para que sean usables en mobile (scroll horizontal controlado o colapso a tarjetas).

**Verificación esperada:** probar manualmente cada vista listada en viewport mobile (≤480px) y tablet (~768px), confirmando que ninguna tabla rompe el layout ni oculta acciones.

**Prueba unitaria:** no aplica (verificación visual manual; opcionalmente snapshot test de clases aplicadas según breakpoint si se usan clases condicionales en JS).

### Estado actual del frontend

- **`_mixins.scss` ya existe** (`frontend/src/styles/_mixins.scss`) y ya se usa en absolutamente todas las páginas construidas hasta ahora (`@include mixins.tablet-up`, visto en `DonationRulesPage`, `FinesPage`, `EventsPage`, `EnemiesPage`, etc.) — revisar qué breakpoints define exactamente (`tablet-up` es el único visto hasta ahora en el código leído; puede haber otros, ej. `mobile-only`/`desktop-up`) antes de agregar nuevos.
- **`DataTable` es el componente de tabla estandarizado** (`frontend/src/components/DataTable/DataTable.tsx`, decisión ya tomada en `desiciones.md`) — usado por `DonationsList`, `PlayersPage`, `MyDonationsPage`, `EnemiesPage`. Revisar su `.module.scss` actual (`DataTable.module.scss`) para ver si ya tiene algún manejo de overflow horizontal (`.tableScroll` aparece en el JSX de `DataTable.tsx`, probablemente ya con `overflow-x: auto` — confirmar) o si hace falta agregarlo/mejorarlo. Como es el componente compartido, cualquier mejora responsive ahí beneficia automáticamente a las 4 pantallas que lo usan.
- **`PendingDonationsReview`** (`frontend/src/pages/DonationsPage/PendingDonationsReview.tsx`) no usa `DataTable` — es un grid de tarjetas (`reviewGrid`/`reviewCard`) construido a mano porque necesita mostrar imagen de evidencia. Revisar su `.module.scss` para confirmar que el grid colapsa a una columna en mobile (`grid-template-columns` con `mixins.tablet-up` o similar) — si no, es la pantalla explícitamente nombrada en la descripción de esta tarea ("revisión de solicitudes") que más probablemente necesite trabajo real, ya que las tablas vía `DataTable` puede que ya hereden un tratamiento razonable del componente compartido.
- Las 3 vistas explícitamente nombradas por el plan: **jugadores** (`PlayersPage`, usa `DataTable`), **donaciones** (`DonationsList` dentro de `DonationsPage`, usa `DataTable`), **revisión de solicitudes** (`PendingDonationsReview`, grid de tarjetas propio). Empezar por confirmar el estado real de cada una antes de asumir que hace falta trabajo — es posible que `DataTable` ya resuelva bien las dos primeras y solo falte ajustar `PendingDonationsReview`.
- **Sin herramienta de browser en esta sesión** — la verificación de esta tarea es inherentemente visual ("confirmar que ninguna tabla rompe el layout... en viewport mobile/tablet"). Documentar honestamente en el reporte al usuario qué se pudo verificar (estructura CSS, presencia de `overflow-x`/`grid-template-columns` condicionales) vs. qué requiere que el usuario lo confirme visualmente él mismo.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Esta tarea depende casi enteramente de eso — ver nota arriba.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente y confirmar arranque real contra DB. Esta tarea es solo frontend, no debería dispararla.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio. **No matar procesos que el usuario haya levantado él mismo** para su propio uso.
- **`psql` no está en el PATH de este entorno:** usar un script `node -e` con el paquete `pg` (no debería hacer falta para esta tarea, es puramente frontend).
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el mismo `JWT_SECRET` del `.env`.
- **Evitar tildes/acentos en strings de prueba pasados por `curl` en Git Bash:** un caracter acentuado (`ú`) llegó corrompido al servidor — usar solo ASCII en datos de prueba ad-hoc (no debería aplicar acá, es frontend).
- **Testing Library ya está en uso** (desde `[10.1]`, primer test de componente del proyecto) — patrón disponible si esta tarea termina necesitando algún test de clases condicionales por breakpoint.
- **Pendiente de commit/push:** `[3.3]` a `[10.1]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
