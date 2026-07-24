## Próxima tarea: [5.3] Multas dirigidas

**Descripción (de `plan_de_trabajo.md`):** endpoint `POST /fines` con monto, moneda, motivo, fecha límite, y destinatarios (todos o selección de IDs); genera una `Donation` tipo `multa` por cada destinatario.

**Verificación esperada:** crear una multa dirigida a 2 jugadores específicos genera exactamente 2 registros, ninguno para el resto del clan; crear una multa "a todos" genera una por cada jugador aprobado.

**Prueba unitaria:** `fines.service.spec.ts` — multa a selección específica vs. multa a todos, validación de fecha límite futura, validación de que la lista de destinatarios no esté vacía cuando no es "a todos".

**Definición de hecho de la Etapa 5** (se cierra con esta tarea): reglas y multas generan automáticamente las solicitudes correctas según sus condiciones, con tests cubriendo cada variante de condición/destinatario.

### ⚠️ Falta un campo en el modelo `Donation`: "fecha límite"

El plan pide que la multa tenga **fecha límite de pago**, pero el modelo `Donation` actual (`backend/prisma/schema.prisma`) **no tiene ningún campo para eso** — solo tiene `fecha` (la fecha de la donación/multa en sí, ya usada por `createDirect`/`createRequest`/`DonationRulesService`). Antes de implementar el endpoint, hace falta:
1. Agregar un campo nuevo al modelo `Donation`, ej. `fechaLimite DateTime?` (nullable, ya que las donaciones que no son multa no lo usan).
2. Migrar (`npx prisma migrate dev --name add_fecha_limite_donation` + `npx prisma generate` explícito, como siempre).
3. Esto es un cambio de schema que técnicamente pertenece a esta tarea [5.3] (no hay una tarea `[5.3a]` separada en el plan para esto) — hacerlo como parte del mismo trabajo, documentando en `tareas_realizadas.md` que se detectó y resolvió sobre la marcha.

### Estado actual del backend (después de [5.1], [5.2])

- **Patrón ya establecido 4 veces** (`UsersModule`, `ShipsModule`, `DonationsModule`, `DonationRulesModule`): nuevo `FinesModule` (`backend/src/fines/`) con `Controller` delgado + `Service`, guards `JwtAuthGuard`+`ApprovedGuard`+`RolesGuard`/`@Roles(Role.ADMIN)` (admin-only, como `POST /donation-rules`).
- **Destinatarios "todos" vs "selección":** el body de `POST /fines` necesita algo como `{ monto, moneda, motivo, fechaLimite, destinatarios: 'TODOS' | string[] }` (o un campo `paraTodos: boolean` + `userIds?: string[]`) — definir la forma exacta al implementar, no está especificada en detalle por el plan. "Todos" significa todos los jugadores `APROBADO` (mismo patrón que `ShipsService.findPlayers()`/`DonationRulesService` para obtener esa lista), no incluye admins presumiblemente (revisar con criterio si un admin también puede recibir una multa — probablemente sí si está en la lista de jugadores, pero "todos" como concepto probablemente se refiera a "todos los jugadores aprobados", análogo a como `DonationRulesService` ya filtra por `estado: 'APROBADO'`).
- **Validaciones pedidas explícitamente por el plan:** fecha límite debe ser **futura** (`BadRequestException` si no), lista de destinatarios no vacía cuando no es "a todos" (`BadRequestException` si el array está vacío en modo selección).
- **Estado inicial de la `Donation` tipo `MULTA`:** el plan no lo aclara (a diferencia de `OBLIGATORIA` en `[5.2]`, que sí dice explícitamente "en estado pendiente"). Usar criterio — lo más consistente con el resto del sistema (una multa es una obligación pendiente de pago, no algo ya resuelto) es que nazca en `PENDIENTE`, igual que las `OBLIGATORIA`. Documentar la decisión en `tareas_realizadas.md`.
- **Generar N registros, uno por destinatario:** mismo patrón que `DonationRulesService` (`tx.donation.createMany` dentro de un `$transaction`), pero sin el paso de "calcular quién califica" — acá los destinatarios ya vienen dados (todos los aprobados, o la lista explícita).

### Estado actual del frontend

- **`DonationRulesPage` ya existe** (`/reglas-donacion`, `[5.2]`) como referencia de patrón para un formulario similar. Evaluar si esta tarea [5.3] merece su propia página (`FinesPage`, `/multas`) o si comparte pantalla con reglas (ambas son "cosas que el admin configura para generar donaciones automáticamente a varios jugadores a la vez") — dado que ya se separó `DonationRulesPage` de `DonationsPage` por la misma razón conceptual, probablemente lo más consistente sea una página aparte también para multas, o fusionar reglas+multas en una sola sección con pestañas si empieza a sentirse repetitivo. Usar criterio.
- El selector de destinatarios "todos vs selección" necesita una UI nueva no usada hasta ahora en el proyecto — un checkbox "aplicar a todos" que oculta/muestra un multi-select de jugadores (reutilizar `fetchPlayers`/dedupe por `userId`, mismo patrón que `AdminDonationForm`).
- Agregar el link correspondiente a `ADMIN_ITEMS` en el `Sidebar` cuando exista la pantalla.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio.
- **Al probar con `curl` en Windows/Git Bash:** rutas relativas para archivos temporales, nunca `/tmp/...` (falla con `ENOENT` tanto para `node.exe` nativo como para lectura de archivos de salida de `curl`).
- **Pendiente de commit/push:** `[3.3]` a `[5.2]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
