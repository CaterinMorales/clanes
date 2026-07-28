## Estado: no hay tareas pendientes en `plan_de_trabajo.md`

Confirmado con `grep -c "\[ \] Pendiente" plan_de_trabajo.md` → 0 resultados. Las Etapas 32 a 35 (todas agregadas y completadas en esta sesión, a partir del reporte original de la usuaria sobre el selector de barcos en donaciones) quedaron cerradas. No hay ninguna etapa nueva propuesta todavía — si la usuaria reporta un bug o pide una funcionalidad nueva, seguir el patrón de este proyecto: agregar la etapa a `plan_de_trabajo.md` primero (posiblemente solo como texto, sin implementar, si así lo pide explícitamente) y recién después implementar cuando lo confirme.

### Última tarea cerrada: `[35.1]`/`[35.2]` El selector "Asociar a un barco" solo lista barcos sin esa donación ya generada — cierra Etapa 35

- **`donation-rules.service.ts#findAllWithSummary()`:** ahora también devuelve `shipIdsAplicados: string[]` por regla (vía un `donation.findMany` liviano en paralelo al `groupBy` existente).
- **`DonationRulesPage.tsx`:** la columna "Asociar a un barco" filtra los barcos ya aplicados antes de pasarlos al selector; si no queda ninguno, muestra un mensaje en vez de un `<select>` vacío.
- **Verificado en vivo:** confirmado que `shipIdsAplicados` se actualiza correctamente tanto al crear una regla como al aplicarla retroactivamente a otro barco.
- `docker build --no-cache -f Dockerfile .` exitoso. Suite backend 257/257, suite frontend 91/91, `tsc -b --force`/`npm run build` limpios en ambos paquetes.
- Archivos tocados: `backend/src/donation-rules/{donation-rules.service.ts,donation-rules.service.spec.ts}`, `frontend/src/types/donationRule.ts`, `frontend/src/pages/DonationRulesPage/{DonationRulesPage.tsx,DonationRulesPage.module.scss,DonationRulesPage.test.tsx}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen completo de lo agregado e implementado en esta sesión (Etapas 32-35, completas)

- **Etapa 32** — "Donaciones, multas y retornos por cuenta declarada, no por jugador" (el bug original reportado: el selector de barcos en donaciones solo mostraba un barco por jugador). `[32.1]` `Donation`/`Retorno` migrados de `userId` a `shipId`. `[32.2]` reglas/multas/retornos evalúan y generan por barco, no por jugador; `GET /donations/me` expone el nombre del barco. `[32.3]` `RequestDonationForm.tsx` deja elegir el barco cuando el jugador tiene 2+ cuentas. Fix urgente fuera de orden: `AdminDonationForm.tsx` quedó roto tras `[32.1]`, corregido de inmediato.
- **Etapa 33** — "Asociar retroactivamente una regla de donación obligatoria a un barco nuevo". `[33.1]` endpoint `POST /donation-rules/:id/aplicar`. `[33.2]` acción "Asociar a un barco" en `DonationRulesPage.tsx`.
- **Etapa 34** — "Las donaciones obligatorias pendientes sin acción no deben aparecer en 'Historial de donaciones'". `[34.1]` mueve el flujo de subir evidencia a "Donaciones", el historial solo muestra donaciones con movimiento.
- **Etapa 35** — "El selector 'Asociar a un barco' solo debe listar barcos sin esa donación ya generada". `[35.1]` backend expone `shipIdsAplicados` por regla. `[35.2]` frontend filtra el selector con ese dato.

### Pendientes/dudas heredadas (siguen relevantes, no bloquean nada puntual)

- **No todo botón sin clase debe migrarse automáticamente a `.btn-*`** — revisar primero si ya tiene un tratamiento visual bespoke intencional antes de forzar la clase genérica (visto en la Etapa 29 con el botón "Copiar TeamSpeak").
- **Selectores CSS tipo `.claseContenedora button` sin scope pueden pisar las clases `.btn-*`** por mayor especificidad — patrón recurrente en varias etapas (25, 28, 29).
- **Sin `ValidationPipe` global con `whitelist` en el backend**, cualquier endpoint que reenvíe un body de usuario no-admin hacia una función que también acepta campos admin-only corre riesgo de inyección de campos no declarados en el tipo TS (encontrado y corregido en `[28.1]`). Al escribir un endpoint nuevo, reconstruir explícitamente el payload con los campos permitidos.
- **Al implementar cascadas de borrado o checks de "registros asociados", revisar el schema actual, no solo el texto del plan** — puede haberse escrito antes de que una entidad nueva se agregara en una etapa posterior de la misma sesión.
- **Postgres no permite usar un valor de enum agregado con `ALTER TYPE ... ADD VALUE` dentro de la misma transacción en la que se agrega** — si una migración futura necesita agregar un valor de enum y usarlo en el mismo paso, partirla en dos migraciones separadas, como se hizo en `[31.1]`.
- **`Reflector.getAllAndOverride` prioriza la metadata del handler (método) sobre la de la clase** — patrón usado en `[31.2]`/`[31.4]` para sobreescribir un `@Roles(Role.ADMIN)` de clase en un endpoint puntual.
- **Cualquier comparación de rol en el frontend debe usar `isAdminOrAbove`/`isSuperAdmin` de `frontend/src/lib/roles.ts`, nunca `rol === 'ADMIN'` a mano.**
- **Cuando el backend cambia el contrato de un endpoint (ej. `userId` → `shipId`), revisar TODOS los formularios/pantallas frontend que lo consumen en la misma pasada, no solo el que se reportó como roto** — patrón repetido en la Etapa 32: `AdminDonationForm` se reportó roto tras `[32.1]`, pero `FinesPage`/`ReturnsPage` tenían el mismo problema latente sin reportar.
- **Cuando se divide una pantalla en dos (ej. "acción pendiente" vs. "historial"), asegurarse de que los filtros de ambas sean complementarios y sin huecos** — patrón usado en `[34.1]`.
- **Cuando el backend ya rechaza una acción inválida (ej. duplicados), evaluar si además conviene que la UI no la ofrezca en primer lugar** — patrón usado en `[35.1]`/`[35.2]`: el rechazo en el backend queda como defensa en profundidad, pero la fuente de verdad para "qué mostrar" se calcula ahí mismo (no se duplica el criterio en el frontend) y se expone como dato adicional en la respuesta ya existente.
- **Si la usuaria pide desplegar a producción (Railway):** las migraciones de la Etapa 23, `[31.1]` y `20260726171813_donation_retorno_by_ship` (`[32.1]`) tienen backfill pensado para datos reales pero **ninguna fue probada contra producción**, solo local. Recomendar backup antes de aplicar cualquiera en Railway.
- **Credenciales de Cloudinary inválidas en `backend/.env`** (`CLOUDINARY_API_KEY`) — detectado en `[17.2]`, sigue sin resolver (confirmado de nuevo en `[32.3]`: solo acepta imágenes reales).
- **Bug de build local de backend:** si `npm run build` "termina bien" pero `backend/dist/` queda desactualizado, borrar `backend/tsconfig.build.tsbuildinfo` y `backend/tsconfig.tsbuildinfo` antes de reconstruir.
- **El typecheck de Docker (`tsc -b` en `frontend/Dockerfile`) es más estricto que `tsc --noEmit` suelto.**
- **Matar procesos locales por PID de forma confiable en este entorno:** usar `netstat -ano | grep :<puerto> | grep LISTENING` para obtener el PID real antes de `Stop-Process`, no confiar en `$!`.
- **Limitación de entorno: no hay navegador headless disponible.** Verificar siempre con tests de componente + revisión de código + verificación de la forma de los datos reales contra el backend.
- **Docker Desktop en Windows y `--network host`:** no funciona como en Linux — mapear puerto explícito y usar `--add-host=host.docker.internal:host-gateway`. El `Dockerfile` está en la raíz del repo.
- **`docker run --env-file .env` no interpreta comillas:** pasar secretos sin comillas con `-e VAR=valor`.
- **Subir archivos con `curl -F` desde Git Bash en Windows:** usar rutas relativas, no absolutas estilo `/c/Users/...` — falla con exit code 26.
- **Docker Desktop / Postgres local:** `clanes-postgres` corriendo al cierre de esta sesión, con datos reales.
- **Servidores de desarrollo locales:** backend con `node dist/main.js` (puerto 3000) y frontend con Vite (puerto 5173). **`npm run start:dev` falla en este entorno.**
- **Generar un JWT de prueba sin pasar por Google:** `node -e` con `jsonwebtoken`, firmando `{ sub: '<userId>' }` con el `JWT_SECRET` real del entorno.
- **`psql` no está en el PATH del host, pero sí dentro del contenedor `clanes-postgres`:** usar `docker exec clanes-postgres psql -U clanes -d clanes -c "..."`.
- **Trabajo en curso fuera del plan (configuración de dominio):** migración DNS de `clanes.site` a Cloudflare — sin tocar en sesiones recientes.
- **Fixes puntuales fuera del orden del plan** (documentados en `tareas_realizadas.md`, sin ítem propio en `plan_de_trabajo.md`): ver historial completo ahí.
- **Análisis de mercado (no es una tarea del plan):** `.docs/analisis_agentes/comparativa_mercado.md`.
- **Commit/push:** al momento de escribir esto, **`[35.1]`/`[35.2]` y las actualizaciones de `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo siguen sin commitear**. Todo lo anterior (Etapas 32, 33 y 34 completas) debería estar commiteado (verificar con `git log`/`git status` antes de asumir — este repo se commitea también por fuera de la conversación con Claude entre turnos).
