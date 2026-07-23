## Próxima tarea: [5.1] Modelo `DonationRule` en Prisma

**Descripción (de `plan_de_trabajo.md`):** modelo con monto, moneda, motivo, condición de nivel (`igual`/`mayor_igual`/`menor_igual`) y valor de nivel de referencia.

**Verificación esperada:** `prisma studio` refleja el modelo correctamente.

**Prueba unitaria:** no aplica (schema).

**Definición de hecho de la Etapa 5** (no se cierra con esta tarea, son 3: 5.1 a 5.3): reglas y multas generan automáticamente las solicitudes correctas según sus condiciones, con tests cubriendo cada variante de condición/destinatario.

## Etapas 1 a 4 — COMPLETAS

Autenticación/roles, barcos/listado de jugadores, donaciones (núcleo) y aprobación/rechazo de solicitudes están enteramente terminadas y verificadas end-to-end con datos reales (incluida una subida real a Cloudinary). Deploy en Railway confirmado funcionando. Lo que sigue abajo es contexto para [5.1], no bloqueos.

### Contexto de negocio para Etapa 5 (`funcionalidades.md` línea 18-19, `objetivos.md`)

- **`DonationRule`** ("obligatoria por nivel"): el admin define monto, moneda, motivo y una condición de nivel de mapa. Al crear la regla, se generan automáticamente `Donation` tipo `OBLIGATORIA` en estado `PENDIENTE`... **pero ojo con esto:** en el flujo ya construido, toda `Donation` con evidencia es del jugador (`createRequest`) y toda `Donation` sin evidencia directa es del admin ya aprobada (`createDirect`, nace `APROBADA`). Las `OBLIGATORIA` generadas por una regla son un **tercer caso nuevo**: nacen `PENDIENTE` (como una solicitud) pero **no las genera el jugador ni tienen evidencia** — es el sistema quien las crea automáticamente. Revisar si esto rompe alguna asunción de `DonationsService.createRequest`/`ensurePending` (no debería, ya que la generación de reglas va a ser un método nuevo, `DonationRulesService`, que inserta directo con Prisma, no reutiliza `createRequest`), pero si el flujo de aprobación de `[4.2]` asume que todo `PENDIENTE` tiene `evidenciaUrl` en algún punto del frontend (`PendingDonationsReview` muestra la imagen condicionalmente con `donation.evidenciaUrl &&`, así que ya maneja bien el caso sin evidencia — no hace falta cambiar nada ahí).
- **Multas** (`[5.3]`, no es esta tarea): dirigidas a todos o a una selección de jugadores, también generan `Donation` tipo `MULTA` en `PENDIENTE` (o revisar si nacen directo `APROBADA`/otro estado — el plan no lo aclara del todo, similar duda a resolver quedará para cuando se llegue a esa tarea).
- **Condición de nivel:** `igual`/`mayor_igual`/`menor_igual` comparado contra `Ship.nivelMapa` — pero un jugador puede tener **más de un barco** (`[2.1]`/`[2.2]`), cada uno con su propio `nivelMapa`. Definir con criterio antes de implementar `[5.2]`: ¿la condición se evalúa contra el nivel más alto de sus barcos, el más bajo, cualquiera que cumpla, o se genera una `Donation` por cada barco que cumple (no por jugador)? El plan/`funcionalidades.md` no lo especifican — es una decisión de negocio real a tomar en `[5.2]`, no en esta tarea `[5.1]` que es solo el schema, pero conviene tenerla en mente porque puede afectar si el modelo necesita alguna referencia a `Ship` o alcanza con `User`.

### Estado actual del backend (después de Etapa 4)

- **Patrón establecido y consistente para nuevos módulos de dominio** (`UsersModule`, `ShipsModule`, `DonationsModule`): `Module` con `Controller` delgado + `Service` con la lógica, guards `JwtAuthGuard`+`ApprovedGuard`+`RolesGuard`/`@Roles(Role.ADMIN)` a nivel de método cuando se mezclan niveles de acceso en un mismo controller. `DonationRulesModule` nuevo debería seguir el mismo molde.
- **Prisma**: agregar el modelo siguiendo el mismo flujo ya usado 3 veces (`Ship`, `Donation`): editar `schema.prisma`, `npx prisma migrate dev --name <nombre>` (consultando la skill `prisma-cli` antes, regla de `agents.md`), **`npx prisma generate` explícito aparte** (Prisma 7.x no lo corre solo con `migrate dev`, ya documentado 3 veces en esta sesión).
- Nombres de enum sugeridos para la condición: algo como `NivelCondicion { IGUAL, MAYOR_IGUAL, MENOR_IGUAL }` (mayúsculas, consistente con `DonationType`/`DonationStatus`/`UserStatus`/`Role` ya existentes).

### Estado actual del frontend

- Sin cambios relevantes desde `[4.2]`. La pantalla de alta de regla ([5.2]) va a ser un formulario nuevo, similar a `AdminDonationForm` — evaluar si conviene agregarlo a `DonationsPage` o si esta funcionalidad (reglas/multas) merece su propia página/ruta dado que conceptualmente es distinta de "cargar una donación puntual" (es más bien "configurar algo que genera donaciones automáticamente"). Usar criterio al llegar a `[5.2]`, no aplica a esta tarea `[5.1]` (solo schema).
- Agregar el link correspondiente al `Sidebar` (`ADMIN_ITEMS`) recién cuando exista la pantalla real en `[5.2]`/`[5.3]`, no en esta tarea.

### Pendientes/dudas heredadas de etapas anteriores (no bloquean esta tarea)

- **Bootstrap del primer admin:** sigue sin automatizarse (manual por `psql`/Prisma Studio).
- **Verificación visual real en navegador:** ninguna pantalla del proyecto se probó visualmente en un browser real en esta sesión (agente sin herramienta de browser). Si el usuario ya las probó y encontró algo raro, resolverlo antes de seguir sumando pantallas.
- **Regla de `agents.md` (deploy):** antes de pushear cualquier cambio de `backend/`, reconstruir la imagen Docker localmente (`--no-cache` si se tocó Dockerfile/lockfile/config de build) y confirmar arranque real contra DB. Ver `.docs/errores_constantes/` antes de re-investigar cualquier fallo de deploy ya visto.
- **Procesos `nest start --watch` duplicados / caché incremental stale / `EADDRINUSE`:** sigue siendo un riesgo recurrente en esta sesión larga. Antes de levantar el backend: matar cualquier proceso `nest.js`/`start:dev`/`dist/main` que ya esté corriendo (`Get-CimInstance Win32_Process -Filter "Name = 'node.exe'"` en PowerShell) y borrar `dist/`/`tsconfig.build.tsbuildinfo` antes de arrancar limpio.
- **Al probar subida de archivos por `curl` en Windows/Git Bash:** escribir el archivo temporal con una ruta relativa dentro del propio directorio de trabajo, no con rutas tipo `/tmp/...` (falla con `ENOENT`). Mismo cuidado con archivos JSON de salida temporales de `curl` usados para extraer un `id` con `node -e`.
- **Pendiente de commit/push:** `[3.3]` a `[4.2]` quedan sin commitear al cierre de esta sesión — confirmar con el usuario antes de subir (regla de `agents.md`, autorización explícita cada vez). Solo `[2.3]`, el fix de CORS, `[3.1]` y `[3.2]` ya están subidos.
