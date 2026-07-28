## Estado: hay tareas pendientes en `plan_de_trabajo.md` — próxima: `[33.1]`

Etapa 32 ("Donaciones, multas y retornos por cuenta declarada, no por jugador") quedó **completa** (`[32.1]` a `[32.3]`). Quedan pendientes las Etapas 33 y 34, agregadas en una sesión anterior. Confirmado con `grep "\[ \] Pendiente" plan_de_trabajo.md` (3 resultados: `[33.1]`, `[33.2]`, `[34.1]`).

**Antes de arrancar, releer `plan_de_trabajo.md` — sección "Etapa 33" completa** (tiene el diseño ya decidido, no solo la descripción de cada tarea) — esto es solo un índice de estado.

### Próxima tarea a ejecutar: `[33.1]` Backend — endpoint para aplicar una regla existente a un barco puntual

Puntos clave (detalle completo en el plan):

- **Ya no depende de nada pendiente:** esta etapa asumía que `[32.2]` (evaluación de reglas por barco, no por jugador) estuviera terminada — ya lo está. Se puede implementar directamente.
- **`donation-rules.service.ts`:** nuevo método `aplicarReglaABarco(reglaId, shipId)`: valida que la regla exista, que el barco exista, que el barco no tenga ya una donación de esa regla (evitar duplicados por `donationRuleId` + `shipId`), evalúa la condición de la regla contra el `nivelMapa` del barco (reutilizar la misma lógica de evaluación de `findBarcosQueCumplen`, ya implementada en `[32.2]` — no duplicar el criterio) y, si califica, crea la `Donation` `OBLIGATORIA`/`PENDIENTE` correspondiente y notifica al jugador dueño del barco. Si no califica, rechazar explicando por qué.
- **Endpoint nuevo:** `POST /donation-rules/:id/aplicar` (body `{ shipId }`), admin-only (mismo guard que el resto de `donation-rules.controller.ts`).
- **Verificación:** crear una regla, declarar un barco nuevo que califica, aplicarle la regla desde el endpoint y confirmar que se genera la donación pendiente. Intentar aplicar la misma regla dos veces al mismo barco y confirmar el rechazo por duplicado. Intentar aplicarla a un barco que no califica y confirmar el rechazo explicando la condición no cumplida.
- **Prueba unitaria:** casos nuevos en `donation-rules.service.spec.ts` (genera la donación si el barco califica; rechaza duplicados; rechaza si no califica; notifica al dueño del barco).

Después sigue `[33.2]` (frontend: acción "Asociar a un barco" en `DonationRulesPage.tsx`) y luego la **Etapa 34** (mover "pendientes de acción" de "Historial" a "Donaciones" — independiente de la 33, se puede hacer en cualquier momento si se prefiere primero).

### Última tarea cerrada: `[32.3]` Selector de barco en `RequestDonationForm.tsx` — cierra Etapa 32

- **`RequestDonationForm.tsx`:** selector "Barco" que solo aparece si el jugador tiene 2+ cuentas (usando `GET /ships/me`); con 1 sola cuenta no muestra nada, el backend la infiere automáticamente.
- **`features/donations/api.ts`:** `CreateDonationRequestInput` gana `shipId` opcional.
- **Verificado en vivo:** `POST /donations/request` con `shipId` explícito del segundo barco del jugador de prueba, aceptado correctamente (con una imagen real, ya que Cloudinary rechaza archivos no-imagen).
- Suite frontend 82/82, `tsc -b --force`/`npm run build` limpios. Sin cambios de backend, no aplicó el gate de Docker.
- **Etapa 32 completa** (`[32.1]` a `[32.3]`): un jugador con más de una cuenta declarada puede donar, recibir multas y ver sus retornos de forma independiente por cada barco.
- Archivos tocados: `frontend/src/pages/DonationsPage/{RequestDonationForm.tsx,RequestDonationForm.test.tsx (nuevo)}`, `frontend/src/features/donations/api.ts`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen completo de la Etapa 32 (las 3 sub-tareas, para referencia rápida)

- `[32.1]`: `Donation`/`Retorno` migrados de `userId` a `shipId` (migración con backfill, mismo patrón que la Etapa 23).
- `[32.2]`: `donation-rules.service.ts`/`fines.service.ts`/`returns.service.ts` evalúan y generan por barco, no por jugador; `GET /donations/me` expone el nombre del barco.
- `[32.3]`: `RequestDonationForm.tsx` deja elegir el barco cuando el jugador tiene 2+ cuentas.
- **Fix urgente fuera de orden** (entre `[32.1]` y `[32.2]`): `AdminDonationForm.tsx` estaba roto tras `[32.1]` (seguía enviando `userId`), corregido de inmediato.

### Resumen de las Etapas 33 y 34 (siguen sin implementar)

- **Etapa 33** — un admin puede aplicar retroactivamente una regla de donación obligatoria ya existente a un barco declarado después de que la regla se creó. `[33.1]` endpoint, `[33.2]` UI en `DonationRulesPage.tsx`.
- **Etapa 34** — una donación obligatoria recién generada no debe aparecer en "Mi historial de donaciones" hasta que el jugador suba evidencia o el admin la apruebe/rechace directamente; mientras tanto debe verse y poder actuarse desde "Donaciones". `[34.1]` mueve la sección "Pendientes" de `MyDonationsPage.tsx` a `DonationsPage.tsx` y filtra el historial.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional antes de forzar la clase genérica (visto en la Etapa 29 con el botón "Copiar TeamSpeak").
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente en varias etapas (25, 28, 29).
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva se agregara en una etapa posterior de la misma sesión.
- **Postgres no permite usar un valor de enum agregado con `ALTER TYPE ... ADD VALUE` dentro de la misma transacción en la que se agrega** — si una migración futura necesita agregar un valor de enum y usarlo en el mismo paso, partirla en dos migraciones separadas, como se hizo en `[31.1]`.
- **`Reflector.getAllAndOverride` prioriza la metadata del handler (método) sobre la de la clase** — patrón usado en `[31.2]`/`[31.4]` para sobreescribir un `@Roles(Role.ADMIN)` de clase en un endpoint puntual.
- **Cualquier comparación de rol en el frontend debe usar `isAdminOrAbove`/`isSuperAdmin` de `frontend/src/lib/roles.ts`, nunca `rol === 'ADMIN'` a mano.**
- **Cuando el backend cambia el contrato de un endpoint (ej. `userId` → `shipId`), revisar TODOS los formularios/pantallas frontend que lo consumen en la misma pasada, no solo el que se reportó como roto** — patrón repetido en la Etapa 32: `AdminDonationForm` se reportó roto tras `[32.1]`, pero `FinesPage`/`ReturnsPage` tenían el mismo problema latente sin reportar. Al tocar un contrato compartido, grepear todos los consumidores frontend antes de dar la tarea por cerrada.
- **Si la usuaria pide desplegar a producción (Railway):** las migraciones de la Etapa 23, `[31.1]` y `20260726171813_donation_retorno_by_ship` (`[32.1]`) tienen backfill pensado para datos reales pero **ninguna fue probada contra producción**, solo local. Recomendar backup antes de aplicar cualquiera en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver (confirmado de nuevo en `[32.3]`: solo acepta imágenes reales, cualquier archivo de prueba no-imagen es rechazado por Cloudinary, no por el backend).
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto.**
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **Limitación de entorno: no hay navegador headless disponible.** Verificar siempre con tests de componente + revisión de código.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`. El `Dockerfile` está en la raíz del repo.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas (ej. `real.png` en el directorio actual), no absolutas estilo `/c/Users/...` — falla con exit code 26.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión, con datos reales.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173). **`npm run start:dev` falla en este entorno.**
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH del host, pero sí dentro del contenedor `clanes-postgres`:** usar `docker exec clanes-postgres psql -U clanes -d clanes -c "..."`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — sin tocar en sesiones recientes.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): ver historial completo ahí.
- **Análisis de mercado (no es una tarea del plan):** `.docs/analisis_agentes/comparativa_mercado.md`.
- **Commit/push:** al momento de escribir esto, **`[32.3]` y las actualizaciones de `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo siguen sin commitear**. `[32.2]`, `[32.1]` y todo lo anterior deberían estar commiteados (verificar con `git log`/`git status` antes de asumir — este repo se commitea también por fuera de la conversación con Claude entre turnos).
