## Próxima tarea: [18.1] "Moneda" como selector fijo (ORO / PERLAS) en vez de texto libre

**Origen:** pedido explícito de la usuaria, priorizado por delante del orden numérico del plan (que llevaría a `[15.1]`, paginación de `DataTable`).

**Descripción (de `plan_de_trabajo.md`, Etapa 18):** hoy el campo "moneda" es texto libre en los 4 formularios que lo usan (solicitar donación, cargar donación como admin, multas, reglas de donación) — el placeholder sugiere "ORO, PERLAS…" pero nada lo obliga, por lo que se puede escribir cualquier cosa (typos, mayúsculas/minúsculas inconsistentes, otros valores), lo que rompe cualquier futuro filtro/agrupación por moneda. Pasa a ser un selector (`<select>`) con exactamente dos opciones fijas: ORO y PERLAS, igual que ya se hace con "Condición de nivel de mapa" en `DonationRulesPage` (`<select>` sobre el enum `NivelCondicion`).

En `backend/prisma/schema.prisma`, se agrega `enum Moneda { ORO PERLAS }` (mismo patrón que los enums ya existentes — `DonationType`, `NivelCondicion`, etc.) y se cambia el tipo del campo `moneda` de `String` a `Moneda` tanto en `model Donation` como en `model DonationRule`. **Antes de escribir la migración, consultar obligatoriamente las skills de Prisma en `backend/.claude/skills/`** (regla de `agents.md`) — en particular porque ya hay filas reales con texto libre en `moneda` (donaciones/reglas ya creadas en desarrollo), y la migración tiene que normalizar esos valores existentes a `ORO`/`PERLAS` antes de aplicar el cambio de tipo. Primer paso recomendado: `SELECT DISTINCT moneda FROM "Donation"` y `"DonationRule"` para ver qué valores hay realmente cargados antes de decidir el mapeo — no asumir que ya están todos en mayúsculas correctas.

En el backend, `CreateDonationRequestInput`/`CreateDonationInput`/`CreateFineInput`/`CreateDonationRuleInput` pasan `moneda: string` a `moneda: Moneda`, y las validaciones manuales `if (!input.moneda?.trim())` en `DonationsService`/`FinesService`/`DonationRulesService` (`validateMonto`, ~3 lugares) dejan de tener sentido tal cual — revisar si conviene reemplazarlas por `@IsEnum(Moneda)` (si usan DTOs decorados) o dejar que TypeScript lo garantice en compilación (si son interfaces planas), usando como referencia el patrón ya existente para `tipo: DonationType`/`condicion: NivelCondicion` en esos mismos servicios.

En el frontend, los 4 formularios con `<input id="moneda" placeholder="ORO, PERLAS…" {...register('moneda')} />` pasan a `<select>` con `<option value="ORO">Oro</option><option value="PERLAS">Perlas</option>` (mismo patrón ya usado para `condicion` en `DonationRulesPage.tsx:120`), y el esquema Zod correspondiente en cada archivo pasa de `moneda: z.string().trim().min(1, ...)` a `moneda: z.enum(['ORO', 'PERLAS'])`. Archivos a tocar:
- `frontend/src/pages/DonationsPage/RequestDonationForm.tsx`
- `frontend/src/pages/DonationsPage/AdminDonationForm.tsx`
- `frontend/src/pages/FinesPage/FinesPage.tsx`
- `frontend/src/pages/DonationRulesPage/DonationRulesPage.tsx`

**Verificación esperada:** en cada uno de los 4 formularios, el campo "Moneda" es un desplegable con exactamente "Oro" y "Perlas" como únicas opciones (sin poder escribir texto libre); al guardar, el valor persistido en la base es exactamente `ORO` o `PERLAS`; los registros de donaciones/reglas ya existentes antes de la migración siguen mostrándose correctamente (sin quedar en un valor inválido o `null`) en las pantallas de listado (`DonationsList`, `MyDonationsPage`, `PendingDonationsReview`, `DonationRulesPage`).

**Prueba unitaria:** `donations.service.spec.ts`/`fines.service.spec.ts`/`donation-rules.service.spec.ts` — actualizar los tests existentes que arman inputs con `moneda: 'ORO'`/valores string sueltos para reflejar el nuevo tipo `Moneda`; si se agrega validación explícita de pertenencia al enum en algún servicio, sumar un test que confirme el rechazo de un valor fuera de `ORO`/`PERLAS`.

### Regla de deploy — esta tarea SÍ toca `backend/` (schema.prisma + migración)

Antes de pushear, seguir la regla completa de `agents.md`:
1. `docker build --no-cache -t <nombre> -f Dockerfile .` **desde la raíz del repo** (el `Dockerfile` de producción vive en la raíz, no en `backend/` — `docker build backend` sin `-f` falla).
2. Levantar el contenedor contra una base de datos real (la de desarrollo local alcanza) y confirmar `200` en `/`, logs limpios.
3. Borrar la imagen/contenedor de prueba al terminar.
4. Después de pushear, confirmar el deploy real en Railway.

### Pendientes/dudas heredadas (no bloquean esta tarea, pero son relevantes)

- **Bug de build local de backend:** si `npm run build` "termina bien" (exit 0) pero `backend/dist/` queda vacío o sin `main.js`, es un `tsconfig.build.tsbuildinfo` incremental desactualizado — borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El bug del lockfile (`@emnapi/core`/`@emnapi/runtime`) sigue sin causa raíz confirmada** — no reapareció en `[13.1]`/`[14.1]`. Esta tarea SÍ toca `backend/` (migración de schema), así que puede reaparecer al hacer `docker build`; si vuelve, aplicar el fix de siempre sin re-investigar: regenerar ambos lockfiles desde un contenedor Linux.
- **Limitación de entorno detectada en `[11.3]`: no hay navegador headless disponible para verificación visual real.** Se intentó instalar y correr Playwright/Chromium para probar un cambio de UI y una política de Control de aplicaciones de Windows bloqueó la ejecución del binario descargado (`ApplicationFailedException`). Para cambios de frontend, la verificación queda respaldada por tests de componente (Testing Library/jsdom, patrón ya usado en `[10.1]` y `[11.3]`) más revisión de código — no asumir que hay forma de tomar capturas de navegador real en este entorno salvo que se confirme lo contrario.
- **Docker Desktop / Postgres local**: `clanes-postgres` corriendo y healthy al cierre de la sesión anterior.
- **Servidores de desarrollo locales**: backend en `node dist/main` (puerto 3000) y frontend en Vite (puerto 5173), ambos respondiendo. Esta tarea toca `backend/` (schema + servicios), así que va a hacer falta reconstruir y reiniciar `node dist/main` después de la migración.
- **Generar un JWT de prueba sin pasar por el login real de Google:** `node -e` con el paquete `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` (local: `backend/.env`, **sin comillas** si se pasa como variable de entorno a un contenedor Docker a mano; producción: `clan701jwt`). Ya hay un usuario `JUGADOR`/`APROBADO` real en la DB local usable para pruebas (`id: cmrxw1r200000v8utrvgkjwkp`).
- **`psql` no está en el PATH de este entorno local:** usar `node -e` + paquete `pg` para verificación ad-hoc; producción: `DATABASE_PUBLIC_URL`.
- **Después de `[18.1]`, la siguiente tarea en orden numérico del plan es `[15.1]`** (paginación en el componente `DataTable` compartido), salvo que la usuaria vuelva a repriorizar.
- **Pendiente de commit/push:** confirmar con la usuaria antes de subir cualquier cambio (regla de `agents.md`, autorización explícita cada vez). `[11.1]`, `[11.2]`, `[11.3]`, `[12.1]`, `[12.2]`, `[12.3]`, `[13.1]` y `[14.1]` siguen sin commitear al cierre de esta sesión.
