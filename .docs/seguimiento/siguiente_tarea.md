## Estado: hay tareas pendientes en `plan_de_trabajo.md` — próxima: `[36.3]`

**`[36.1]` (modelo de datos y CRUD de sorteos en borrador) y `[36.2]` (motor de cálculo de tickets/ranking) ya están hechos.** Con eso cerrado, sigue `[36.3]` (iniciar sorteo por azar/tickets con ruleta ponderada + "tirar al agua"). Detalle más abajo en "Próxima tarea a ejecutar".

Se agregaron trece etapas nuevas al plan en turnos anteriores de esta sesión. De ellas, la Etapa 43 ya está completa, `[36.1]`/`[36.2]` (primeras dos sub-tareas de la Etapa 36) también, y el resto sigue sin implementar:
- **Etapa 36 — "Sorteos del clan"** (grande, 9 sub-tareas `[36.1]`-`[36.9]`, **`[36.1]` y `[36.2]` ya hechos**): sorteos por azar/tickets/ranking entre barcos, ruleta animada, transparencia del listado de participantes, integración con notificaciones/anuncios/inicio, "tirar al agua".
- **Etapa 37 — "Contador de solicitudes pendientes en el menú lateral"** (`[37.1]`, chica): círculo con la cantidad de solicitudes de ingreso pendientes al lado de "Solicitudes pendientes", mismo patrón de polling que `NotificationsBell.tsx`.
- **Etapa 38 — "Agrupar 'Donaciones' y 'Retornos' en un submenú del menú lateral"** (`[38.1]`, chica): submenú desplegable en `Sidebar.tsx`, solo para admin/super admin (un jugador nunca ve "Retornos").
- **Etapa 39 — "Formatear todos los montos con separador de miles"** (2 sub-tareas `[39.1]`/`[39.2]`): componente `MontoInput` (formatea mientras se escribe) + helper `formatMonto` (visualización), aplicados en los 5 formularios y ~10 visualizaciones de montos del sitio (donaciones, multas, reglas, retornos).
- **Etapa 40 — "Onboarding para un jugador recién aprobado, en su primer ingreso"** (2 sub-tareas `[40.1]`/`[40.2]`): campo `onboardingVisto` en `User` (con backfill para no afectar a jugadores ya aprobados), endpoint self-service para marcarlo, y un recorrido guiado (modal) que termina con un botón directo a declarar barcos.
- **Etapa 41 — "Progreso visible hacia el próximo ticket de un sorteo"** (2 sub-tareas `[41.1]`/`[41.2]`, mejora de enganche/retención): mostrar "te faltan X para tu próximo ticket" en vez de solo el total donado. **Ya no bloqueada** — `[36.1]` y `[36.2]` están hechos (modelo de tickets + motor de cálculo), se puede arrancar cuando la usuaria lo pida.
- **Etapa 42 — "Racha de ingreso diario (streak)"** (2 sub-tareas `[42.1]`/`[42.2]`, mejora de enganche/retención): contador de días consecutivos usando la app, calculado en cada `GET /auth/me`. Independiente, se puede hacer en cualquier momento.
- **Etapa 44 — "Espacio entre 'Crear regla' y la tabla en Reglas de donación"** (`[44.1]`, chica, CSS puro).
- **Etapa 45 — "Permitir modificar una donación ya creada"** (2 sub-tareas `[45.1]`/`[45.2]`): editar monto/moneda/motivo/barco de una donación mientras siga `PENDIENTE`, admin-only.
- **Etapa 46 — "Imagen de perfil por barco, visible en Jugadores"** (2 sub-tareas `[46.1]`/`[46.2]`): subida self-service de imagen por barco (reutiliza Cloudinary), miniatura en `PlayersPage.tsx`.
- **Etapa 47 — "Dashboard / estadísticas del clan"** (2 sub-tareas `[47.1]`/`[47.2]`): totales donados, ranking de aportantes, actividad reciente.
- **Etapa 48 — "Notificaciones del clan vía Discord (webhook)"** (2 sub-tareas `[48.1]`/`[48.2]`): dos webhooks separados — uno general y uno específico para "requiere acción del administrador" (donaciones pendientes de revisión, solicitudes de ingreso).
- **Etapa 49 — "Aviso al jugador recién logueado de que su acceso está pendiente de aprobación"** (`[49.1]`, chica): `RoleRedirect.tsx` hoy no distingue `estado: 'PENDIENTE'` y manda a `/inicio` sin explicar nada — se corrige con una ventana de aviso.

**Notas de alcance heredadas de cuando se agregaron las Etapas 47/48:** la usuaria planea a largo plazo ofrecer el sistema a varios clanes con datos separados (multi-clan); hoy es de un solo clan (sin modelo `Clan`/tenant). Esas dos etapas (y cualquier otra futura) deben diseñarse sin asumir "un solo clan" donde sea barato hacerlo (ej. webhook de Discord como config editable, no variable de entorno fija), pero **no construir aislamiento multi-tenant real todavía** — ver `.docs/desiciones.md`, sección "Negocio".

`[36.1]`, `[36.2]` y `[43.1]` ya están `[x] Hecho` en el plan. Quedan 26 pendientes: `[36.3]`-`[36.9]`, `[37.1]`, `[38.1]`, `[39.1]`, `[39.2]`, `[40.1]`, `[40.2]`, `[41.1]`, `[41.2]`, `[42.1]`, `[42.2]`, `[44.1]`, `[45.1]`, `[45.2]`, `[46.1]`, `[46.2]`, `[47.1]`, `[47.2]`, `[48.1]`, `[48.2]`, `[49.1]` (confirmar con `grep "\[ \] Pendiente" plan_de_trabajo.md` antes de asumir que sigue así).

**Orden de dependencias a respetar:** `[41.1]`/`[41.2]` ya no tienen bloqueo pendiente (`[36.1]`/`[36.2]` completos). El resto de las etapas chicas (`[37]`, `[38]`, `[39]`, `[40]`, `[42]`) son independientes entre sí y de la Etapa 36 — se pueden resolver en cualquier orden, en el turno que la usuaria prefiera. Si se hacen `[37.1]` y `[38.1]` en la misma sesión, conviene revisar que no se pisen entre sí en `Sidebar.tsx` (tocan partes distintas del array de ítems, y `[42.2]` también toca ese mismo archivo para el indicador de racha). `[39.2]` toca casi todas las pantallas de donaciones/multas/retornos.

**Antes de arrancar, releer `plan_de_trabajo.md` — sección "Etapa 36" completa** (tiene el modelo de datos y todas las decisiones de diseño ya conversadas con la usuaria vía `AskUserQuestion`, no volver a preguntarlas) — esto es solo un índice de estado.

### Decisiones de diseño ya cerradas (no volver a preguntar)

- **Los sorteos son siempre por barco**, no por jugador (consistente con donaciones/multas/retornos desde la Etapa 32).
- **"Asistencia a guerras" queda diseñada pero bloqueada en la UI** ("Próximamente") hasta que exista un módulo de guerras — no implementar esa parte todavía, solo dejar el enum/hook listo.
- **Un sorteo por tickets puede combinar varias reglas** (ej. oro + perlas), sumando al mismo pozo de tickets.
- **Etapa grande, una sola con 9 sub-tareas**, mismo patrón que la Etapa 32 — implementar de a una por turno.
- **La ruleta es solo para `AZAR`/`TICKETS`** (ponderada por tickets en este último caso); `RANKING` es determinístico, sin ruleta.
- **"Tirar al agua" no borra historial** — el ganador anulado queda con `estado: ANULADO`.

### Próxima tarea a ejecutar: `[36.3]` Backend — iniciar sorteo por azar/tickets (ruleta ponderada) y "tirar al agua"

Puntos clave (detalle completo en el plan, sección "Etapa 36"):

- `POST /sorteos/:id/premios/:premioId/sortear` (admin-only, exige `estado` `PUBLICADO`/`EN_CURSO` y `fechaInicio` ya alcanzada): calcula el listado de participantes con sus "chances" (reutilizar `RafflesService#getParticipantes` de `[36.2]` — 1 para `AZAR`, cantidad de tickets para `TICKETS`), elige un ganador aleatorio ponderado, crea el `SorteoGanador` (`VALIDO`) y marca el sorteo `EN_CURSO` (o `FINALIZADO` si era el último premio pendiente).
- `POST /sorteos/:id/premios/:premioId/tirar-al-agua` (admin-only): marca el `SorteoGanador` actual de ese premio como `ANULADO` y vuelve a dejar el premio disponible para sortear de nuevo (no borra el historial).
- **Ojo:** `[36.1]`/`[36.2]` no tocaron `estado`/publicación — hoy todo sorteo creado queda en `BORRADOR` y no hay endpoint para pasar a `PUBLICADO` (eso es `[36.5]`, todavía pendiente). Para probar `[36.3]` en vivo puede hacer falta actualizar el `estado` a mano en la base (`UPDATE "Sorteo" SET estado = 'PUBLICADO'`) hasta que `[36.5]` exista — dejarlo explícito en la verificación, no bloquear `[36.3]` por eso.
- **Verificación:** sortear un premio y confirmar que el ganador quede registrado; "tirar al agua" y confirmar que el premio vuelve a estar disponible sin perder el historial del ganador anulado.
- **Tests:** la selección respeta las chances ponderadas (mockear el generador aleatorio o usar una semilla controlada), "tirar al agua" anula correctamente y no borra el registro.

Después sigue `[36.4]` (iniciar sorteo por ranking, determinístico) y el resto de las sub-tareas en orden — ver el detalle de cada una en el plan antes de arrancarla.

### Última tarea cerrada: `[36.2]` Motor de cálculo de tickets y ranking (transparencia)

- **`RafflesService#getParticipantes(sorteoId)`:** `AZAR` devuelve barcos habilitados; `TICKETS` suma tickets de todas las reglas aplicables al mismo pozo (solo barcos con ≥1 ticket, orden descendente); `RANKING` cuenta donaciones `APROBADA` de la moneda del criterio en el rango de fechas (solo valor > 0, orden descendente). Criterios bloqueados (`ASISTENCIA_GUERRA`/`CANTIDAD_GUERRAS`) ignorados en el cálculo como defensa en profundidad.
- **Endpoint nuevo `GET /sorteos/:id/participantes`**, con `@Roles(Role.JUGADOR, Role.ADMIN)` a nivel de método sobreescribiendo el `@Roles(Role.ADMIN)` de clase — visible para cualquier usuario aprobado (transparencia).
- **Verificado en vivo:** insertadas 2 donaciones `APROBADA` reales (oro + perlas) para un barco de prueba, creado un sorteo `TICKETS` real con esas 2 reglas — el endpoint devolvió `tickets: 3` (suma correcta). Confirmado `200` para un jugador no admin en `/participantes` y `403` en `GET /sorteos` (sigue admin-only) con el mismo jugador. Datos de prueba borrados.
- `docker build --no-cache -f Dockerfile .` exitoso. Suite backend 278/278 (272 + 6 nuevos). `tsc -b --force`/`npm run build` limpios.
- **No implementado todavía:** `[36.3]` (ruleta ponderada + "tirar al agua") es el siguiente paso. Tampoco hay `estado`/publicación (`[36.5]`) ni frontend (`[36.6]`-`[36.9]`).
- Archivos tocados: `backend/src/raffles/{raffles.service.ts,raffles.controller.ts,raffles.service.spec.ts}`.
- **Sin commitear todavía** — ver nota de "Commit/push" al final.

### Resumen completo de lo agregado e implementado en esta sesión (Etapas 32-35, 43 y `[36.1]`-`[36.2]`, completas)

- **Etapa 32** — "Donaciones, multas y retornos por cuenta declarada, no por jugador" (el bug original reportado: el selector de barcos en donaciones solo mostraba un barco por jugador). `[32.1]` `Donation`/`Retorno` migrados de `userId` a `shipId`. `[32.2]` reglas/multas/retornos evalúan y generan por barco, no por jugador; `GET /donations/me` expone el nombre del barco. `[32.3]` `RequestDonationForm.tsx` deja elegir el barco cuando el jugador tiene 2+ cuentas. Fix urgente fuera de orden: `AdminDonationForm.tsx` quedó roto tras `[32.1]`, corregido de inmediato.
- **Etapa 33** — "Asociar retroactivamente una regla de donación obligatoria a un barco nuevo". `[33.1]` endpoint `POST /donation-rules/:id/aplicar`. `[33.2]` acción "Asociar a un barco" en `DonationRulesPage.tsx`.
- **Etapa 34** — "Las donaciones obligatorias pendientes sin acción no deben aparecer en 'Historial de donaciones'". `[34.1]` mueve el flujo de subir evidencia a "Donaciones", el historial solo muestra donaciones con movimiento.
- **Etapa 35** — "El selector 'Asociar a un barco' solo debe listar barcos sin esa donación ya generada". `[35.1]` backend expone `shipIdsAplicados` por regla. `[35.2]` frontend filtra el selector con ese dato.
- **Etapa 43** — "Rate limiting a nivel de API", implementada fuera de orden por prioridad explícita de la usuaria. `[43.1]` `ThrottlerModule` global + límites ajustados en endpoints sensibles.
- **`[36.1]`** — primera sub-tarea de la Etapa 36 (Sorteos del clan): modelo de datos completo + CRUD administrativo en estado `BORRADOR`.
- **`[36.2]`** — segunda sub-tarea: motor de cálculo de tickets/ranking + endpoint de transparencia (`GET /sorteos/:id/participantes`), visible para cualquier usuario aprobado. Faltan `[36.3]`-`[36.9]` para que la etapa esté completa.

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
- **Commit/push:** al momento de escribir esto, **`[36.2]` (código + `plan_de_trabajo.md`/`tareas_realizadas.md`/este archivo) sigue sin commitear**. `[36.1]`, `[43.1]`, la regeneración de `package-lock.json` (fix de Railway) y las Etapas 36-49 agregadas al plan en turnos previos ya estaban commiteados y pusheados antes de este turno (verificar con `git log`/`git status` antes de asumir — este repo se commitea también por fuera de la conversación con Claude entre turnos).
