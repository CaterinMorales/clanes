# Plan de trabajo

Plan dividido en etapas incrementales. Cada etapa se construye sobre la anterior y debe quedar verificable (manual + pruebas unitarias) antes de avanzar a la siguiente. Referencias: `funcionalidades.md` (funcionalidades 1 a 12), `objetivos.md`, `desiciones.md`.

Formato de cada tarea:
- **Estado:** checklist de progreso — `[ ]` Pendiente / `[~]` En progreso / `[x]` Completada.
- **Descripción:** en qué consiste y qué módulos/archivos toca.
- **Verificación:** cómo confirmar manualmente que quedó bien implementada.
- **Prueba unitaria:** qué caso(s) cubre y dónde vive el test.

> El estado de cada tarea se actualiza al ejecutarla (ver `agents.md`). No se debe marcar `[x]` sin haber cumplido la verificación y, si aplica, tener la prueba unitaria en verde.

---

## Etapa 0 — Setup del proyecto e infraestructura base

#### [0.1] Estructura del monorepo
- **Estado:** [x] Completada
- **Descripción:** crear `backend/` (NestJS) y `frontend/` (React + Vite), con scripts base de arranque, linter (ESLint) y formateador (Prettier) en ambos.
- **Verificación:** `npm run start:dev` en `backend/` levanta el servidor Nest en un puerto local; `npm run dev` en `frontend/` levanta Vite y muestra una pantalla en blanco/placeholder en el navegador.
- **Prueba unitaria:** no aplica (setup de infraestructura, sin lógica de negocio).

#### [0.2] Conexión a base de datos con Prisma
- **Estado:** [x] Completada
- **Descripción:** instalar Prisma en `backend/`, definir `schema.prisma` inicial (sin modelos todavía, solo datasource/generator) y conectar contra una instancia Postgres local (docker-compose o local install).
- **Verificación:** `npx prisma migrate dev` corre sin errores y crea la base vacía; `npx prisma studio` conecta y muestra la DB.
- **Prueba unitaria:** no aplica.

#### [0.3] Configuración de Jest en backend y frontend
- **Estado:** [x] Completada
- **Descripción:** verificar/configurar Jest (ya viene con NestJS) para `backend/`, y agregar Vitest o Jest + Testing Library en `frontend/`.
- **Verificación:** un test dummy (`1+1=2`) corre con `npm run test` en ambos paquetes.
- **Prueba unitaria:** el test dummy en sí, como smoke test de la configuración.

#### [0.4] Proyecto Railway + plugin Postgres
- **Estado:** [x] Completada
- **Descripción:** crear el proyecto en Railway, agregar el addon de PostgreSQL, configurar variables de entorno (`DATABASE_URL`, etc.) y conectar el repo de GitHub para deploy automático.
- **Verificación:** un primer deploy manual del backend "hello world" responde correctamente en la URL pública de Railway.
- **Prueba unitaria:** no aplica.

**Definición de hecho de la etapa:** ambos proyectos corren localmente, Prisma conecta a Postgres, Jest corre en ambos paquetes, y existe un deploy inicial funcionando en Railway.

---

## Etapa 1 — Autenticación y roles

#### [1.1] Modelo `User` en Prisma
- **Estado:** [x] Completada
- **Descripción:** definir el modelo `User` (id, email, nombre, googleId, rol `admin`/`jugador`, estado `pendiente`/`aprobado`, timestamps) y migrar.
- **Verificación:** `npx prisma studio` muestra la tabla `User` con las columnas esperadas.
- **Prueba unitaria:** no aplica (es schema, no lógica).

#### [1.2] Login con Google (Passport + JWT)
- **Estado:** [x] Completada
- **Descripción:** implementar `AuthModule` con `passport-google-oauth20`, endpoint de callback que crea o recupera el `User` (estado `pendiente` por defecto en su primer login) y devuelve un JWT.
- **Verificación:** al loguearse por primera vez con una cuenta Google de prueba, se crea el usuario en DB con estado `pendiente`; en logins subsiguientes no se duplica.
- **Prueba unitaria:** `auth.service.spec.ts` — crea usuario nuevo si no existe, retorna el existente si ya está, asigna estado `pendiente` en la creación.

#### [1.3] Guards de autenticación y autorización
- **Estado:** [x] Completada
- **Descripción:** `JwtAuthGuard` para rutas protegidas, `RolesGuard` para diferenciar admin/jugador, y `ApprovedGuard` que bloquea a usuarios en estado `pendiente` de acceder al resto de la API.
- **Verificación:** una request sin JWT válido devuelve 401; un jugador `pendiente` que intenta acceder a un endpoint protegido recibe 403; un endpoint solo-admin rechaza a un jugador con rol `jugador`.
- **Prueba unitaria:** `roles.guard.spec.ts` y `approved.guard.spec.ts` — casos: sin token, token válido pero pendiente, token válido y aprobado, rol insuficiente.

#### [1.4] Endpoint y pantalla de aprobación de ingreso
- **Estado:** [x] Completada
- **Descripción:** endpoint admin `GET /users/pending` (lista solicitudes) y `PATCH /users/:id/approve` / `/reject`; pantalla de administración correspondiente en frontend con listado y acciones.
- **Verificación:** un admin ve el listado de pendientes con nombre, correo y barcos declarados (una vez exista la etapa 2, o placeholder hasta entonces); al aprobar, el usuario pasa a estado `aprobado` y puede acceder al resto de la app.
- **Prueba unitaria:** `users.service.spec.ts` — aprobar cambia estado correctamente, rechazar cambia estado (o elimina, según se defina), solo admin puede ejecutar la acción.

**Definición de hecho de la etapa:** un usuario puede loguearse con Google, queda en `pendiente`, un admin lo aprueba, y a partir de ahí el JWT del usuario tiene acceso al resto de endpoints protegidos. Suite de tests de la etapa en verde.

---

## Etapa 2 — Barcos y listado de jugadores

#### [2.1] Modelo `Ship` en Prisma
- **Estado:** [x] Completada
- **Descripción:** modelo `Ship` (id, userId, idCuenta del juego, nombre del barco, nivel de mapa, fullCañones, fullMástiles) relacionado 1:N con `User`.
- **Verificación:** `prisma studio` muestra la relación correctamente; un usuario puede tener más de un barco.
- **Prueba unitaria:** no aplica (schema).

#### [2.2] Alta de barco(s) por el jugador
- **Estado:** [x] Completada
- **Descripción:** endpoint `POST /ships` (permite crear uno o varios barcos asociados al usuario autenticado) y formulario en frontend con filas dinámicas (agregar/quitar barco).
- **Verificación:** un jugador nuevo carga 2 barcos con IDs y nombres distintos, y ambos aparecen asociados a su cuenta.
- **Prueba unitaria:** `ships.service.spec.ts` — crea uno o varios barcos, rechaza ID de cuenta duplicado si aplica la regla, asocia correctamente al userId del token.

#### [2.3] Listado y administración de jugadores
- **Estado:** [x] Completada
- **Descripción:** endpoint `GET /players` con nombre, barco, ID, nivel de mapa y checks de full cañones/mástiles; `PATCH /ships/:id` restringido a admin para editar nivel y checks.
- **Verificación:** como admin, editar el nivel de mapa de un barco se refleja inmediatamente en la tabla; como jugador, los mismos campos aparecen de solo lectura (sin controles editables ni acceso al PATCH).
- **Prueba unitaria:** `ships.service.spec.ts` — un jugador que intenta hacer PATCH recibe error de autorización; un admin sí puede.

**Definición de hecho de la etapa:** el flujo completo alta de barco → aparición en listado de jugadores → edición admin de nivel/checks funciona end-to-end, con tests en verde.

---

## Etapa 3 — Donaciones (núcleo)

#### [3.1] Modelo `Donation` en Prisma
- **Estado:** [x] Completada
- **Descripción:** modelo `Donation` (id, userId, monto, moneda, fecha, motivo, tipo `opcional/obligatoria/multa`, estado `pendiente/aprobada/rechazada`, evidenciaUrl, comentarioAdmin, motivoRechazo).
- **Verificación:** `prisma studio` refleja el modelo con la relación a `User`.
- **Prueba unitaria:** no aplica (schema).

#### [3.2] Integración con Cloudinary
- **Estado:** [x] Completada
- **Descripción:** servicio en NestJS que recibe el archivo (Multer) y lo sube a Cloudinary, retornando la URL a persistir en `evidenciaUrl`.
- **Verificación:** subir una imagen de prueba desde el formulario de solicitud de donación resulta en una URL de Cloudinary accesible desde el navegador.
- **Prueba unitaria:** `cloudinary.service.spec.ts` con el SDK mockeado — verifica que se llama a la API de upload con el buffer correcto y se retorna la URL del resultado.

#### [3.3] Layout y navegación lateral responsiva
- **Estado:** [x] Completada
- **Descripción:** menú lateral (sidebar) responsivo con las opciones disponibles según el rol del usuario logueado (admin ve solicitudes pendientes, jugadores, donaciones; jugador ve barcos/jugadores/donaciones según corresponda), reemplazando los links sueltos en el header de cada página. En mobile colapsa a un menú desplegable/hamburguesa. No estaba contemplado como ítem propio del plan original; se agrega acá porque sin él no hay forma de navegar a las pantallas de donaciones que se están por construir en 3.4-3.6, y cada pantalla nueva venía sumando su propio link suelto en vez de una navegación centralizada (deuda ya anotada en `siguiente_tarea.md` desde la Etapa 2).
- **Verificación:** logueado como admin, el menú muestra todas las opciones de administración y de jugador; logueado como jugador, solo las que le corresponden; en viewport mobile (≤480px) el menú colapsa y sigue siendo usable (todas las opciones accesibles sin scroll horizontal roto).
- **Prueba unitaria:** no aplica (layout/composición visual, sin lógica de negocio nueva — la lógica de qué opciones mostrar por rol ya se cubre por los guards del backend; el test relevante sería de componente si se justifica, pero no es obligatorio dado que es UI pura).

#### [3.4] Alta directa de donación por admin
- **Estado:** [x] Completada
- **Descripción:** endpoint `POST /donations` para admin, que crea la donación ya en estado `aprobada` (sin evidencia obligatoria).
- **Verificación:** el admin registra una donación de un jugador y esta aparece inmediatamente como `aprobada` en el listado.
- **Prueba unitaria:** `donations.service.spec.ts` — donación creada por admin nace `aprobada`; validación de campos obligatorios (monto > 0, moneda, motivo).

#### [3.5] Solicitud de donación por jugador
- **Estado:** [x] Completada
- **Descripción:** endpoint `POST /donations/request` para jugadores, que exige adjuntar imagen de evidencia y crea la donación en estado `pendiente`.
- **Verificación:** un jugador solicita una donación sin adjuntar imagen y la request es rechazada; con imagen, queda creada en estado `pendiente`.
- **Prueba unitaria:** `donations.service.spec.ts` — rechaza solicitud sin evidencia, crea en estado `pendiente` cuando la evidencia está presente.

#### [3.6] Listado de donaciones con filtros
- **Estado:** [x] Completada
- **Descripción:** endpoint `GET /donations?tipo=&estado=` y vista tabular en frontend con filtros por tipo y estado.
- **Verificación:** aplicar un filtro por tipo `multa` y estado `pendiente` muestra solo las donaciones que cumplen ambas condiciones.
- **Prueba unitaria:** `donations.service.spec.ts` — el query con filtros combinados retorna el subconjunto esperado (dataset de prueba con distintos tipos/estados).

**Definición de hecho de la etapa:** admin puede registrar donaciones aprobadas directamente, jugador puede solicitar con evidencia, y el listado filtra correctamente. Tests en verde.

---

## Etapa 4 — Aprobación/rechazo de solicitudes

#### [4.1] Pantalla de revisión de solicitudes
- **Estado:** [x] Completada
- **Descripción:** endpoint `GET /donations/pending` (solo admin) y vista de revisión que muestra la evidencia adjunta de cada solicitud.
- **Verificación:** el admin ve solo las donaciones en estado `pendiente`, con la imagen de evidencia visible.
- **Prueba unitaria:** `donations.service.spec.ts` — el endpoint retorna únicamente donaciones en estado `pendiente`.

#### [4.2] Aprobar / rechazar solicitud
- **Estado:** [x] Completada
- **Descripción:** `PATCH /donations/:id/approve` y `/reject` (este último exige `motivoRechazo` en el body).
- **Verificación:** aprobar cambia el estado a `aprobada`; intentar rechazar sin motivo devuelve error de validación; rechazar con motivo persiste el texto y cambia el estado.
- **Prueba unitaria:** `donations.service.spec.ts` — aprobar cambia estado correctamente; rechazar sin motivo lanza excepción de validación; rechazar con motivo persiste `motivoRechazo`; solo admin puede ejecutar ambas acciones.

**Definición de hecho de la etapa:** ciclo completo solicitud → revisión → aprobación/rechazo con motivo, verificado manualmente y con tests en verde.

---

## Etapa 5 — Reglas obligatorias y multas

#### [5.1] Modelo `DonationRule` en Prisma
- **Estado:** [x] Completada
- **Descripción:** modelo con monto, moneda, motivo, condición de nivel (`igual`/`mayor_igual`/`menor_igual`) y valor de nivel de referencia.
- **Verificación:** `prisma studio` refleja el modelo correctamente.
- **Prueba unitaria:** no aplica (schema).

#### [5.2] Creación de regla y generación automática de solicitudes
- **Estado:** [x] Completada
- **Descripción:** endpoint `POST /donation-rules` que, al crear la regla, calcula los jugadores cuyo nivel de mapa cumple la condición y genera una `Donation` tipo `obligatoria` en estado `pendiente` para cada uno.
- **Verificación:** crear una regla con condición "nivel ≥ 20" en un clan con jugadores de niveles mixtos genera solicitudes solo para los que cumplen, y ninguna para el resto.
- **Prueba unitaria:** `donation-rules.service.spec.ts` — casos para las tres condiciones (`igual`, `mayor_igual`, `menor_igual`) con un dataset de jugadores de niveles variados; verifica el conjunto exacto de donaciones generadas.

#### [5.3] Multas dirigidas
- **Estado:** [x] Completada
- **Descripción:** endpoint `POST /fines` con monto, moneda, motivo, fecha límite, y destinatarios (todos o selección de IDs); genera una `Donation` tipo `multa` por cada destinatario.
- **Verificación:** crear una multa dirigida a 2 jugadores específicos genera exactamente 2 registros, ninguno para el resto del clan; crear una multa "a todos" genera una por cada jugador aprobado.
- **Prueba unitaria:** `fines.service.spec.ts` — multa a selección específica vs. multa a todos, validación de fecha límite futura, validación de que la lista de destinatarios no esté vacía cuando no es "a todos".

**Definición de hecho de la etapa:** reglas y multas generan automáticamente las solicitudes correctas según sus condiciones, con tests cubriendo cada variante de condición/destinatario.

---

## Etapa 6 — Historial personal de donaciones

#### [6.1] Endpoint y vista de historial propio
- **Estado:** [x] Completada
- **Descripción:** `GET /donations/me` retorna todas las donaciones del usuario autenticado (cualquier estado), incluyendo comentario admin y motivo de rechazo; vista de frontend correspondiente.
- **Verificación:** un jugador ve su propio historial completo (aprobadas, pendientes, rechazadas con motivo visible) y no puede ver el de otros jugadores vía este endpoint.
- **Prueba unitaria:** `donations.service.spec.ts` — el endpoint filtra estrictamente por el userId del token, incluye los tres estados, y expone `motivoRechazo`/`comentarioAdmin` cuando existen.

**Definición de hecho de la etapa:** un jugador de prueba con donaciones en los tres estados ve su historial completo y correcto; test en verde.

---

## Etapa 7 — Eventos y diseños

#### [7.1] Modelos `Event` y `Design` en Prisma
- **Estado:** [x] Completada
- **Descripción:** `Event` (nombre, fechas) 1:N con `Design` (nombre del diseño); tabla intermedia `DesignWinner` (designId, userId) para marcar ganadores.
- **Verificación:** `prisma studio` refleja la relación N:N entre diseños y jugadores vía `DesignWinner`.
- **Prueba unitaria:** no aplica (schema).

#### [7.2] Alta de eventos y diseños
- **Estado:** [x] Completada
- **Descripción:** endpoints admin `POST /events` y `POST /events/:id/designs` para crear evento y sus diseños asociados.
- **Verificación:** crear un evento con 3 diseños los muestra correctamente agrupados bajo ese evento en el listado.
- **Prueba unitaria:** `events.service.spec.ts` — creación de evento, alta de diseños asociados, validación de que el evento exista antes de agregar diseños.

#### [7.3] Marcado de ganadores y cálculo de pendientes
- **Estado:** [x] Completada
- **Descripción:** endpoint `POST /designs/:id/winners` (marca uno o varios jugadores como ganadores) y `GET /designs/:id/pending` que calcula los jugadores que faltan, ordenados por nivel de mapa.
- **Verificación:** al marcar 2 de 5 jugadores como ganadores de un diseño, el endpoint de pendientes retorna los 3 restantes ordenados de mayor a menor nivel de mapa.
- **Prueba unitaria:** `designs.service.spec.ts` — dataset de jugadores con niveles variados, verifica que el listado de pendientes excluye ganadores y respeta el orden por nivel.

**Definición de hecho de la etapa:** flujo completo de crear evento → diseños → marcar ganadores → ver pendientes ordenados, verificado y con tests en verde.

---

## Etapa 8 — Enemigos

#### [8.1] Modelo `Enemy` en Prisma
- **Estado:** [x] Completada
- **Descripción:** modelo con nombre, ID de jugador rival, clan y notas.
- **Verificación:** `prisma studio` refleja el modelo.
- **Prueba unitaria:** no aplica (schema).

#### [8.2] CRUD de enemigos con permisos diferenciados
- **Estado:** [x] Completada
- **Descripción:** endpoints `GET /enemies` (todos los roles), `POST` / `PATCH` / `DELETE /enemies` (solo admin).
- **Verificación:** un jugador puede ver el listado pero un intento de POST/PATCH/DELETE desde su cuenta es rechazado; un admin puede realizar las cuatro operaciones sin problema.
- **Prueba unitaria:** `enemies.service.spec.ts` — CRUD básico funcionando, y guard de autorización rechazando escritura desde rol `jugador`.

**Definición de hecho de la etapa:** listado de enemigos operativo con permisos correctos, tests en verde.

---

## Etapa 9 — Notificaciones dentro de la plataforma

#### [9.1] Modelo `Notification` en Prisma
- **Estado:** [x] Completada
- **Descripción:** modelo con userId destinatario, tipo, mensaje, leída (boolean), referenciaId (a la entidad relacionada) y timestamp.
- **Verificación:** `prisma studio` refleja el modelo.
- **Prueba unitaria:** no aplica (schema).

#### [9.2] Generación de notificaciones en los eventos definidos
- **Estado:** [x] Completada
- **Descripción:** hook/servicio que crea una `Notification` en: aprobación/rechazo de ingreso, aprobación/rechazo de solicitud de donación, creación de regla/multa que afecta al usuario, nuevo diseño disponible.
- **Verificación:** al rechazar una solicitud de donación de un jugador, aparece una notificación nueva asociada a ese jugador con el motivo incluido en el mensaje.
- **Prueba unitaria:** `notifications.service.spec.ts` — para cada uno de los 4 disparadores, verificar que se crea exactamente una notificación con el userId y contenido esperado.

#### [9.3] Endpoint de notificaciones + polling en frontend
- **Estado:** [x] Completada
- **Descripción:** `GET /notifications/me` (con filtro de no leídas) y `PATCH /notifications/:id/read`; en frontend, TanStack Query con `refetchInterval` y badge de contador.
- **Verificación:** generar una notificación y, sin recargar la página, verla aparecer en el badge dentro del intervalo de polling configurado; marcarla como leída la quita del contador.
- **Prueba unitaria:** `notifications.service.spec.ts` — filtro de no leídas retorna el subconjunto correcto; marcar como leída persiste el cambio y no vuelve a contarla.

**Definición de hecho de la etapa:** los 4 disparadores generan notificación, el frontend las refleja vía polling, y marcar como leída funciona. Tests en verde.

---

## Etapa 10 — Tema dark/light, responsive y despliegue final

#### [10.1] Sistema de theming con SASS + CSS variables
- **Estado:** [x] Completada
- **Descripción:** definir paletas dark/light como CSS custom properties, toggle que setea `data-theme` en `<html>` y persiste la preferencia (localStorage).
- **Verificación:** alternar el toggle cambia todos los colores de la interfaz sin recargar, y la preferencia se mantiene al recargar la página o volver a loguearse.
- **Prueba unitaria:** test de componente (Testing Library) del toggle — verifica que al hacer click cambia el atributo `data-theme` y el valor persistido en `localStorage`.

#### [10.2] Revisión responsive de vistas críticas
- **Estado:** [x] Completada
- **Descripción:** ajustar con mixins SASS las vistas de tabla (jugadores, donaciones, revisión de solicitudes) para que sean usables en mobile (scroll horizontal controlado o colapso a tarjetas).
- **Verificación:** probar manualmente cada vista listada en viewport mobile (≤480px) y tablet (~768px), confirmando que ninguna tabla rompe el layout ni oculta acciones.
- **Prueba unitaria:** no aplica (verificación visual manual; opcionalmente snapshot test de clases aplicadas según breakpoint si se usan clases condicionales en JS).

#### [10.3] Build unificado servido por NestJS
- **Estado:** [x] Completada
- **Descripción:** configurar `@nestjs/serve-static` para servir el `dist` de Vite, y ajustar el pipeline de build para que un solo comando genere ambos artefactos.
- **Verificación:** correr el build de producción localmente y confirmar que accediendo a la URL del backend se sirve la SPA, y que las rutas de API bajo `/api` siguen respondiendo.
- **Prueba unitaria:** no aplica (verificación de infraestructura).

#### [10.4] Checklist final de despliegue en Railway
- **Estado:** [x] Completada
- **Descripción:** variables de entorno de producción (Google OAuth, Cloudinary, DB), dominio final, verificación de que el deploy automático desde `main` funciona.
- **Verificación:** deploy en Railway accesible públicamente, login con Google funcionando en producción, subida de imagen de evidencia llegando a Cloudinary desde el entorno productivo.
- **Prueba unitaria:** no aplica.

**Definición de hecho de la etapa:** aplicación desplegada en Railway, con dark/light funcional, vistas críticas usables en mobile, y checklist de producción completo.

---

# Versión 1.1 — Mejoras post-MVP

Etapas agregadas después del cierre de la v1.0 (MVP), a partir de una tanda de mejoras y funcionalidades nuevas pedidas por el usuario. Continúan la numeración de etapas donde quedó la v1.0 (ver regla de versionado en `.docs/agents.md`).

## Etapa 11 — Barcos: nuevas características y visibilidad propia

#### [11.1] Campo "full cubiertas" (oro/perlas) en barcos, edición admin-only
- **Estado:** [x] Completada
- **Descripción:** agregar dos columnas booleanas al modelo `Ship` — `fullCubiertasOro` y `fullCubiertasPerlas` (mismo patrón que `fullCanones`/`fullMastiles`, default `false`). Extender `PATCH /ships/:id` (ya admin-only, sin cambios de guard necesarios) para aceptarlas. En `PlayersPage`, agregar las dos columnas nuevas con el mismo patrón de edición condicional por rol ya usado en full cañones/mástiles (checkbox editable solo si `isAdmin`, texto Sí/No de solo lectura si no). Esta tarea también reafirma con un test explícito que un jugador no puede editar ningún campo de barco vía `PATCH /ships/:id` — el guard (`RolesGuard`+`@Roles(ADMIN)`) ya existe desde `[2.3]`, pero no había un test que lo dejara asentado de forma explícita para los campos de "full".
- **Verificación:** como admin, tildar "full cubiertas oro"/"full cubiertas perlas" en un barco se refleja al instante en la tabla; como jugador, esos mismos campos aparecen de solo lectura sin controles editables, y un intento directo de `PATCH /ships/:id` con esos campos devuelve 403.
- **Prueba unitaria:** `ships.service.spec.ts` — actualiza `fullCubiertasOro`/`fullCubiertasPerlas` correctamente; caso explícito de jugador recibiendo 403 al intentar el PATCH.

#### [11.2] Ver mis barcos ya declarados en "Mis barcos"
- **Estado:** [x] Completada
- **Descripción:** hoy `DeclareShipsPage` (`/barcos`) solo muestra el formulario de alta, sin listar los barcos que el usuario ya declaró — un jugador que vuelve a entrar puede pensar que no cargó ningún barco. Nuevo endpoint `GET /ships/me` (mismo patrón sin `RolesGuard` que `GET /donations/me` de `[6.1]` — cualquier usuario ve los suyos) que devuelve los barcos del usuario autenticado con nivel/full cañones/mástiles/cubiertas. En el frontend, la pantalla muestra primero una tabla/lista de los barcos ya declarados (solo lectura — la edición de nivel/checks sigue siendo admin-only vía `PlayersPage`) y debajo el formulario existente para agregar más.
- **Verificación:** un jugador con barcos ya declarados entra a "Mis barcos" y los ve listados de inmediato, sin necesidad de recargar ni de volver a declarar; uno sin barcos ve la lista vacía y el formulario de alta debajo.
- **Prueba unitaria:** `ships.service.spec.ts` — `findMine(userId)` filtra estrictamente por el userId del token.

#### [11.3] Bug: la lista de "Mis barcos" ya declarados queda oculta justo después de declarar uno nuevo en la misma sesión
- **Estado:** [x] Completada
- **Descripción:** `DeclareShipsPage.tsx` (`[11.2]`) tiene un `return` incondicional al inicio del render: `if (mutation.isSuccess) { return <>¡Listo!...</>; }`. Como `mutation.isSuccess` de TanStack Query queda en `true` de forma persistente tras un éxito (no se resetea solo), en cuanto un jugador declara uno o más barcos, la página completa se reemplaza por ese mensaje de éxito y nunca vuelve a mostrar el listado de "Mis barcos" (aunque `['ships-me']` ya se invalidó e internamente trajo los barcos nuevos) — el jugador tiene que recargar la página a mano para verlos. Un admin no lo nota porque normalmente entra a `/barcos` sin acabar de enviar el formulario en esa misma sesión de navegación. Fix: eliminar el `return` incondicional; en su lugar, mostrar un mensaje de éxito transitorio (ej. banner sobre la lista, o inline en el propio formulario) sin ocultar el listado de barcos ya declarados ni el resto de la página — y limpiar el formulario (`reset()` de `react-hook-form`) para que quede listo para declarar otro barco si hace falta, en vez de depender de que el usuario recargue.
- **Verificación:** un jugador sin barcos declarados entra a "Mis barcos", completa el formulario y confirma — sin recargar la página, ve de inmediato el barco recién creado listado arriba (con sus datos correctos) junto con un mensaje de confirmación, y puede seguir usando la página con normalidad (declarar otro barco si quiere).
- **Prueba unitaria:** no aplica prueba de backend (bug puramente de UI); test de componente (Testing Library, patrón ya establecido en `[10.1]`) de `DeclareShipsPage` verificando que tras una mutación exitosa el listado de barcos declarados sigue visible en el DOM (no se reemplaza por completo).

**Definición de hecho de la etapa:** los barcos tienen la característica "full cubiertas" (oro/perlas) editable solo por admin, y cualquier jugador puede ver de inmediato los barcos que ya declaró — incluidos los que acaba de declarar en la misma sesión, sin necesidad de recargar la página.

---

## Etapa 12 — Eventos y diseños: imagen y filtro de ganadores

#### [12.1] Imagen por diseño
- **Estado:** [x] Completada
- **Descripción:** agregar `imagenUrl String?` al modelo `Design`. `POST /events/:id/designs` pasa a aceptar `multipart/form-data` con un archivo opcional `imagen` (mismo patrón `FileInterceptor`+`CloudinaryService.uploadImage` ya usado en `POST /donations/request`), subiendo a una carpeta propia en Cloudinary (ej. `clanes/disenos`) y persistiendo la URL. En frontend, el formulario "Agregar diseño" (`EventDesigns.tsx`) gana un input de archivo, y `DesignItem.tsx` muestra la imagen como miniatura clickeable (mismo patrón ya usado en `PendingDonationsReview` para evidencias).
- **Verificación:** crear un diseño con imagen la muestra correctamente en la tarjeta del evento; crear uno sin imagen no rompe nada (`imagenUrl` null, sin miniatura).
- **Prueba unitaria:** `events.service.spec.ts` (donde vive `createDesign`) — persiste `imagenUrl` cuando se sube archivo, queda `null` cuando no.

#### [12.2] Al marcar ganadores, solo mostrar jugadores que aún no ganaron ese diseño
- **Estado:** [x] Completada
- **Descripción:** el checklist de "Marcar ganadores" en `DesignItem.tsx` hoy se arma con `fetchPlayers()` (todos los jugadores del clan), sin excluir a quienes ya ganaron ese diseño específico — un admin puede terminar viendo y confundiéndose con jugadores ya premiados. El backend `GET /designs/:id/pending` (de `[7.3]`) ya calcula exactamente "quiénes faltan"; reusar esa misma consulta como fuente de datos del formulario de marcar ganadores, en vez de la lista completa de jugadores.
- **Verificación:** marcar 2 de 5 jugadores como ganadores de un diseño hace que esos 2 desaparezcan inmediatamente del checklist de "marcar ganadores" del mismo diseño (no solo de la lista de "pendientes").
- **Prueba unitaria:** no aplica nueva (la lógica de exclusión ya está cubierta por los tests de `[7.3]`); si se justifica, test de componente del checklist filtrado.

#### [12.3] Ver quiénes ya ganaron cada diseño
- **Estado:** [x] Completada
- **Descripción:** hoy solo existe la vista de quiénes **faltan** ganar un diseño (`GET /designs/:id/pending`, `[7.3]`/`[12.2]`) — falta la vista complementaria de quiénes **ya lo ganaron**. Nuevo endpoint `GET /designs/:id/winners` (mismo patrón de guards que `GET /designs/:id/pending` — accesible a todos los roles aprobados, no solo admin) que devuelve los jugadores que ya ganaron ese diseño, identificados por nombre de barco (no el nombre real del jugador, regla de privacidad ya aplicada desde `[10.4]`) — reusa el mismo patrón de "primer barco del usuario" ya usado en `DonationsService.findAll()`/`findPending()` para armar el identificador a partir de `DesignWinner` + `User.ships`. En el frontend, `DesignItem.tsx` gana un botón "Ver ganadores" (mismo patrón toggle que "Ver pendientes", con su propia query independiente).
- **Verificación:** marcar 2 de 5 jugadores como ganadores de un diseño hace que esos 2 aparezcan de inmediato en "Ver ganadores" (sin recargar), mientras que en "Ver pendientes" siguen apareciendo únicamente los 3 restantes.
- **Prueba unitaria:** `designs.service.spec.ts` — `findWinners(designId)` devuelve exactamente los jugadores marcados como `DesignWinner` de ese diseño, con su `nombreBarco` correspondiente; devuelve lista vacía si todavía nadie ganó.

**Definición de hecho de la etapa:** los diseños tienen imagen visible, el flujo de marcar ganadores solo ofrece jugadores que realmente faltan, y se puede consultar tanto quiénes faltan como quiénes ya ganaron cada diseño.

---

## Etapa 13 — Donaciones obligatorias y multas: separar de "solicitudes pendientes"

#### [13.1] Las donaciones obligatorias/multas no deben aparecer como solicitud a revisar — deben notificar, no pedir aprobación de evidencia
- **Estado:** [x] Completada
- **Descripción:** hoy `GET /donations/pending` (usado por `PendingDonationsReview`, la pantalla de revisión con evidencia) devuelve todas las donaciones en estado `PENDIENTE` sin filtrar por tipo — mezclando ahí las solicitudes reales de jugadores (`OPCIONAL`, con evidencia) con las donaciones `OBLIGATORIA`/`MULTA` generadas automáticamente por reglas/multas (sin evidencia, porque no son un pedido del jugador sino una exigencia impuesta por el clan). Esto es conceptualmente incorrecto: una obligatoria/multa no es algo que un admin deba "revisar y aprobar con evidencia", es una deuda que el sistema ya generó y de la que el jugador ya fue notificado (`OBLIGACION_GENERADA`, `[9.2]`, sin cambios necesarios ahí). Fix: `DonationsService.findPending()` filtra explícitamente `tipo: 'OPCIONAL'` — la pantalla de revisión con evidencia queda exclusivamente para solicitudes reales de jugadores. Para que el admin siga teniendo dónde marcar una obligatoria/multa como pagada cuando corresponda, `DonationsList` (la tabla general con filtros, ya admin-only) gana botones de Aprobar/Rechazar por fila cuando `estado === 'PENDIENTE'` (mismo patrón de `ConfirmDialog` ya usado en `PendingDonationsReview`), independientemente del tipo — así una obligatoria/multa pendiente se resuelve desde ahí, filtrando por tipo+estado.
- **Verificación:** crear una regla/multa que genera 3 donaciones `OBLIGATORIA`/`PENDIENTE` — esas 3 no aparecen en "Solicitudes pendientes de revisión"; sí aparecen en el listado general de Donaciones filtrando `tipo=OBLIGATORIA&estado=PENDIENTE`, con acciones de aprobar/rechazar disponibles ahí; los jugadores afectados ya tienen (sin cambios) su notificación `OBLIGACION_GENERADA`.
- **Prueba unitaria:** `donations.service.spec.ts` — `findPending()` filtra estrictamente por `tipo: 'OPCIONAL'` además de `estado: 'PENDIENTE'`.

**Definición de hecho de la etapa:** las obligaciones/multas generadas automáticamente ya no se confunden con solicitudes de evidencia a revisar; el admin las resuelve desde el listado general de donaciones, y el jugador se entera por notificación, no por una "solicitud pendiente" fantasma.

---

## Etapa 14 — Notificaciones: marcar como vistas

#### [14.1] Marcar notificaciones como leídas de forma más robusta (individual y masiva)
- **Estado:** [x] Completada
- **Descripción:** el marcado individual como leída ya existe (`PATCH /notifications/:id/read`, `[9.3]`) pero requiere un click por notificación — con el volumen que se puede generar (una notificación por jugador afectado en cada regla/multa/diseño nuevo), conviene: (a) un botón "Marcar todas como leídas" en el panel de notificaciones (nuevo `PATCH /notifications/read-all`, marca `leida: true` en todas las no leídas del usuario autenticado), y (b) confirmar que el conteo del badge y el polling reflejan el estado real sin quedar notificaciones "atascadas" como no leídas después de marcarlas — si al empezar esta tarea se detecta un bug puntual de sincronización, documentarlo acá y corregirlo como parte de la misma tarea.
- **Verificación:** con 5 notificaciones no leídas, tocar "Marcar todas como leídas" las deja todas en `leida: true` y el badge baja a 0 sin necesidad de recargar la página; volver a generar una notificación nueva la vuelve a mostrar correctamente (el marcado masivo no rompe notificaciones futuras).
- **Prueba unitaria:** `notifications.service.spec.ts` — `markAllAsRead(userId)` marca únicamente las no leídas de ese usuario, no toca las de otros usuarios ni las ya leídas.

**Definición de hecho de la etapa:** un jugador puede vaciar su bandeja de notificaciones de un solo click, y el contador refleja siempre el estado real.

---

## Etapa 15 — DataTable con paginación

#### [15.1] Paginación en el componente DataTable compartido
- **Estado:** [x] Completada
- **Descripción:** `DataTable` (componente estandarizado para toda tabla del sistema, `desiciones.md`) hoy no pagina — cualquier tabla con muchas filas (el caso disparador es "Solicitudes pendientes de aprobación de ingreso", que puede acumularse sin límite) renderiza todas las filas de una. Agregar `getPaginationRowModel` de TanStack Table al componente compartido (controles de página anterior/siguiente + tamaño de página, ej. 20 filas por defecto), beneficiando automáticamente a todas las pantallas que ya usan `DataTable` (jugadores, donaciones, enemigos, historial personal, solicitudes pendientes), no solo a la señalada.
- **Verificación:** con más de 20 registros en "Solicitudes pendientes de aprobación", la tabla muestra solo la primera página y permite navegar a las siguientes sin romper el buscador global ni el ordenamiento por columna ya existentes.
- **Prueba unitaria:** no aplica prueba de backend (cambio de UI); test de componente de `DataTable` (Testing Library, patrón ya establecido en `[10.1]`) verificando que con más filas que el tamaño de página, solo se renderiza la cantidad esperada y que el botón "Siguiente" avanza la página.

**Definición de hecho de la etapa:** ninguna tabla del sistema, sin importar cuántos registros acumule, se vuelve inmanejable — todas paginan por el mismo componente compartido.

---

## Etapa 16 — Página de inicio: anuncios oficiales y redes sociales del clan

#### [16.1] Modelo y CRUD de anuncios oficiales
- **Estado:** [x] Completada
- **Descripción:** nuevo modelo `Announcement` (id, titulo, contenido, autorId → `User` admin que lo publicó, createdAt, updatedAt). Endpoints con guards mixtos (mismo patrón ya usado en `EnemiesController` — lectura abierta a todos los roles, escritura admin-only): `POST /announcements`, `PATCH /announcements/:id`, `DELETE /announcements/:id` (admin-only) y `GET /announcements` (todos los roles, ordenado por `createdAt desc`).
- **Verificación:** un admin publica un anuncio y aparece de inmediato en el listado; edita el contenido y se refleja; lo borra y desaparece; un jugador puede ver el listado pero un intento de POST/PATCH/DELETE desde su cuenta es rechazado.
- **Prueba unitaria:** `announcements.service.spec.ts` — CRUD básico, guard de autorización rechazando escritura desde rol `jugador` (mismo patrón que `enemies.service.spec.ts`).

#### [16.2] Redes sociales del clan (configuración) + página de inicio
- **Estado:** [x] Completada
- **Descripción:** nuevo modelo de configuración singleton `ClanSettings` (una sola fila) con `teamspeakUrl`, `discordUrl`, `whatsappUrl`, `youtubeUrl`, todos opcionales (`String?`). Endpoint `GET /clan-settings` (todos los roles) y `PATCH /clan-settings` (admin-only) para editar las 4 URLs. Nueva `HomePage` (ruta `/inicio` o similar — evaluar si conviene que sea la pantalla de aterrizaje por defecto tras el login en vez de la actual, revisando `RoleRedirect`) que muestra el listado de anuncios oficiales (`[16.1]`) y una sección con los links de redes sociales configurados (solo se muestran los que tengan URL cargada). Agregar el link correspondiente al `Sidebar` para ambos roles.
- **Verificación:** como admin, cargar las 4 URLs las refleja de inmediato en la página de inicio con links funcionales; dejar alguna vacía hace que esa red social no se muestre; un jugador ve la página de inicio con los anuncios y las redes sociales, sin poder editarlas.
- **Prueba unitaria:** `clan-settings.service.spec.ts` — actualiza solo los campos indicados, expone `null`/vacío correctamente cuando no está configurado.

#### [16.3] Cuenta regresiva de eventos en la página de inicio, con fecha y hora en UTC explícitas al crear el evento
- **Estado:** [x] Completada
- **Descripción:** depende de `[16.2]` (la `HomePage` tiene que existir primero). Hoy el formulario de alta de evento (`EventsPage.tsx`, `[7.2]`) solo captura fecha (sin hora — arma `fechaInicio`/`fechaFin` fijando `T00:00:00`/`T23:59:59` del día elegido). Se extiende para capturar fecha **y hora** de inicio y de fin, y se arma el ISO string **explícitamente en UTC** (agregando `Z` al construir la fecha a partir de los inputs, sin dejar que el navegador la interprete en la zona horaria local del admin que está cargando el evento) — así la hora que se guarda es siempre la misma sin importar desde qué zona horaria se cree el evento. Sin cambios de schema en el backend (`fechaInicio`/`fechaFin` ya son `DateTime` completos desde `[7.1]`, no solo fecha); revisar que `EventsService.validateEvent()` siga aceptando el ISO con hora sin problemas (ya debería, usa `new Date(input.fechaInicio)`). En la `HomePage` (`[16.2]`), agregar una cuenta regresiva en vivo (actualizada cada segundo, calculada en el cliente) mostrando el tiempo restante para el inicio del próximo evento (o el tiempo restante hasta el fin, si el evento ya está en curso) — comparando `Date.now()` contra `fechaInicio`/`fechaFin` (ya vienen en UTC desde el backend, sin conversión adicional necesaria).
- **Verificación:** crear un evento con fecha y hora específica (ej. hoy a las 15:00 UTC) hace que la cuenta regresiva en la página de inicio muestre el tiempo restante correcto, sin importar la zona horaria del navegador de quien la mire; al llegar la hora de inicio, la cuenta regresiva cambia automáticamente a mostrar el tiempo restante hasta el fin del evento.
- **Prueba unitaria:** no aplica a nivel backend (sin cambios de schema/servicio más allá de los ya cubiertos por `[7.1]`/`[7.2]`); test de componente (Testing Library, patrón ya establecido en `[10.1]`) de la cuenta regresiva, verificando que calcula el tiempo restante correctamente contra una fecha mockeada y que cambia de "inicio" a "fin" al cruzar `fechaInicio`.

**Definición de hecho de la etapa:** existe una página de inicio con anuncios oficiales del clan, sus redes sociales, y una cuenta regresiva en vivo del próximo evento con fecha/hora UTC explícita, editable solo por administradores y visible para todos los jugadores aprobados.

---

## Etapa 17 — Seguimiento y pago de donaciones obligatorias generadas por reglas

#### [17.1] Vincular las donaciones generadas con la regla que las creó + tabla de reglas con estado de pago
- **Estado:** [x] Completada
- **Descripción:** hoy `DonationRulesService.create()` genera las `Donation` tipo `OBLIGATORIA` pero no queda ningún vínculo hacia la `DonationRule` que las generó — no hay forma de responder "¿quiénes ya pagaron la regla X?". Se agrega `donationRuleId String?` al modelo `Donation` (relación opcional a `DonationRule`, nullable porque las donaciones `OPCIONAL`/`MULTA`/las de alta directa no vienen de una regla) y se setea al crear las donaciones dentro del mismo `$transaction` de `DonationRulesService.create()`. Nuevo endpoint `GET /donation-rules` (admin-only, mismo patrón de guards que el resto de pantallas de gestión) que lista todas las reglas ya creadas con un resumen del estado de pago: cantidad de donaciones generadas, cuántas ya están `APROBADA`, cuántas siguen `PENDIENTE` (agregación vía `groupBy`/`count` sobre `Donation` filtrando por `donationRuleId`). En el frontend, `DonationRulesPage` (`[5.2]`) gana una tabla (`DataTable`, debajo del formulario de alta) listando las reglas con esas columnas de resumen.
- **Verificación:** crear una regla que genera 3 donaciones, aprobar 1 de ellas — la tabla de reglas muestra para esa regla "3 generadas, 1 aprobada, 2 pendientes"; crear una segunda regla sin que nadie la pague todavía muestra "N generadas, 0 aprobadas, N pendientes".
- **Prueba unitaria:** `donation-rules.service.spec.ts` — `create()` persiste `donationRuleId` en cada donación generada; `findAll()` (o el método nuevo de listado con resumen) cuenta correctamente aprobadas/pendientes por regla, incluyendo el caso de una regla sin ninguna donación generada (nadie calificaba).

#### [17.2] Los jugadores pueden subir evidencia para saldar una donación obligatoria pendiente
- **Estado:** [x] Completada
- **Descripción:** desde `[13.1]`, las donaciones `OBLIGATORIA`/`MULTA` generadas por reglas/multas ya no aparecen en la cola de revisión de evidencia del admin (correcto, porque nacen sin evidencia) — pero falta la otra mitad del flujo: el jugador tiene que poder, en algún momento, subir una imagen probando que efectivamente donó, para que esa obligación pase a poder ser aprobada. Nuevo endpoint `PATCH /donations/:id/evidencia` (jugador, `multipart/form-data`, mismo patrón `FileInterceptor`+`CloudinaryService.uploadImage` ya usado en `POST /donations/request`) que **solo** permite subir evidencia a una donación propia (`userId` del token debe coincidir), en estado `PENDIENTE` y sin `evidenciaUrl` ya cargada. **Se reconsidera el filtro de `DonationsService.findPending()` de `[13.1]`**: en vez de filtrar por `tipo: 'OPCIONAL'`, pasa a filtrar por `evidenciaUrl: { not: null }` (combinado con `estado: 'PENDIENTE'`) — así, una obligatoria/multa que todavía no tiene evidencia sigue sin aparecer en la cola de revisión (igual que ahora), pero en cuanto el jugador le sube una imagen, automáticamente pasa a aparecer ahí para que el admin la apruebe o rechace, con el mismo flujo ya existente. En el frontend, "Mi historial de donaciones" (`MyDonationsPage`, `[6.1]`) separa visualmente las donaciones del jugador en "Ya aprobadas" y "Pendientes" (con un input de subir evidencia en las pendientes que todavía no la tienen).
- **Verificación:** un jugador con una `OBLIGATORIA` `PENDIENTE` (sin evidencia) sube una imagen — la donación pasa a tener `evidenciaUrl` y aparece de inmediato en la cola de revisión del admin (`GET /donations/pending`); el admin la aprueba y el jugador la ve reflejada como aprobada en su propio historial; un jugador no puede subir evidencia a una donación que no es suya (403/404, a definir con criterio) ni a una que ya tiene evidencia cargada.
- **Prueba unitaria:** `donations.service.spec.ts` — nuevo método de subida de evidencia valida que la donación sea del usuario autenticado, que esté `PENDIENTE`, y que no tenga evidencia ya cargada; `findPending()` ahora filtra por `evidenciaUrl: { not: null }` en vez de `tipo: 'OPCIONAL'` (actualiza los tests ya existentes de `[13.1]` para reflejar el nuevo criterio).

**Definición de hecho de la etapa:** un admin puede ver de un vistazo qué reglas de donación creó y quiénes ya pagaron cada una; un jugador puede ver sus obligaciones pendientes y subir evidencia de pago para que el ciclo de aprobación se complete igual que con las solicitudes voluntarias.

---

## Etapa 18 — "Moneda" como selector fijo (ORO / PERLAS) en vez de texto libre

**Origen:** pedido explícito de la usuaria. Hoy el campo "moneda" es texto libre en los 4 formularios que lo usan (solicitar donación, cargar donación como admin, multas, reglas de donación) — el placeholder sugiere "ORO, PERLAS…" pero nada lo obliga, por lo que se puede escribir cualquier cosa (typos, mayúsculas/minúsculas inconsistentes, otros valores), lo que rompe cualquier futuro filtro/agrupación por moneda. Pasa a ser un selector (`<select>`) con exactamente dos opciones fijas: ORO y PERLAS, igual que ya se hace con "Condición de nivel de mapa" en `DonationRulesPage` (`<select>` sobre el enum `NivelCondicion`).

#### [18.1] Modelo `Moneda` (enum) + migración + selector en los 4 formularios que hoy piden moneda como texto libre
- **Estado:** [x] Completada
- **Descripción:** en `backend/prisma/schema.prisma`, se agrega `enum Moneda { ORO PERLAS }` (mismo patrón que los enums ya existentes — `DonationType`, `NivelCondicion`, etc.) y se cambia el tipo del campo `moneda` de `String` a `Moneda` tanto en `model Donation` (línea `moneda String`) como en `model DonationRule` (línea `moneda String`) — consultar la skill `prisma-cli`/`prisma-client-api` (`backend/.claude/skills/`, obligatorio por `agents.md` para cualquier cambio de `schema.prisma`) antes de escribir la migración, en particular para el manejo de datos existentes: como ya hay filas reales con texto libre en `moneda` (donaciones/reglas ya creadas en desarrollo/producción), la migración tiene que normalizar los valores existentes a `ORO`/`PERLAS` antes de aplicar el cambio de tipo (revisar con un `SELECT DISTINCT moneda FROM "Donation"` / `"DonationRule"` qué valores hay realmente cargados antes de decidir el mapeo — no asumir que ya están todos en mayúsculas correctas). En el backend, `CreateDonationRequestInput`/`CreateDonationInput`/`CreateFineInput`/`CreateDonationRuleInput` (y sus respectivos DTOs de validación, si los usan) pasan `moneda: string` a `moneda: Moneda`, y las validaciones manuales `if (!input.moneda?.trim())` en `DonationsService`/`FinesService`/`DonationRulesService` (`validateMonto`, ~3 lugares) dejan de tener sentido tal cual (ya no puede venir vacío/inválido si el tipo es el enum) — revisar si conviene reemplazarlas por una validación de pertenencia al enum a nivel de `class-validator` (`@IsEnum(Moneda)`) si los inputs usan DTOs decorados, o dejar que Prisma/TypeScript lo garanticen en compilación si son interfaces planas (usar criterio según el patrón ya existente para `tipo: DonationType`/`condicion: NivelCondicion` en esos mismos servicios). En el frontend, los 4 formularios con `<input id="moneda" placeholder="ORO, PERLAS…" {...register('moneda')} />` (`RequestDonationForm.tsx`, `AdminDonationForm.tsx`, `FinesPage.tsx`, `DonationRulesPage.tsx`) pasan a `<select id="moneda" {...register('moneda')}><option value="ORO">Oro</option><option value="PERLAS">Perlas</option></select>` (mismo patrón ya usado para `condicion` en `DonationRulesPage.tsx:120`), y el esquema Zod correspondiente en cada archivo pasa de `moneda: z.string().trim().min(1, ...)` a `moneda: z.enum(['ORO', 'PERLAS'])`.
- **Verificación:** en cada uno de los 4 formularios (solicitar donación, cargar donación admin, multa, regla de donación), el campo "Moneda" es un desplegable con exactamente "Oro" y "Perlas" como únicas opciones (sin poder escribir texto libre); al guardar, el valor persistido en la base es exactamente `ORO` o `PERLAS`; los registros de donaciones/reglas ya existentes antes de la migración siguen mostrándose correctamente (sin quedar en un valor inválido o `null`) en las pantallas de listado (`DonationsList`, `MyDonationsPage`, `PendingDonationsReview`, `DonationRulesPage`).
- **Prueba unitaria:** `donations.service.spec.ts`/`fines.service.spec.ts`/`donation-rules.service.spec.ts` — actualizar los tests existentes que arman inputs con `moneda: 'ORO'`/`'oro'`/valores string sueltos para reflejar el nuevo tipo `Moneda`; si se agrega validación explícita de pertenencia al enum en algún servicio, sumar un test que confirme el rechazo de un valor fuera de `ORO`/`PERLAS`.

**Definición de hecho de la etapa:** en ningún formulario del sistema se puede cargar una moneda distinta de ORO o PERLAS, ni por typo ni por inconsistencia de mayúsculas — el dato queda normalizado en la base para cualquier filtro o reporte futuro que dependa de la moneda.

---

## Etapa 19 — Edición de nombre e ID de barco, activar/desactivar cuentas asociadas, y validación de ID numérico

**Origen:** pedido explícito de la usuaria. Hoy `nombre` e `idCuenta` del `Ship` solo se cargan en el alta (`[2.2]`) y no tienen forma de editarse después; `idCuenta` (`String @unique`) tampoco valida que sea numérico ni que tenga un largo máximo; y no existe forma de desactivar la cuenta (`User`) asociada a un barco sin eliminarla.

**Aclaración de la usuaria (corrige una confusión de una sesión anterior):** no existe ni debe crearse un rol `supervisor` — el sistema sigue teniendo únicamente `admin` y `jugador` (`enum Role` sin cambios). Las menciones a "supervisor" en las tareas de esta etapa fueron un error y se corrigen a "admin" a secas.

#### [19.1] Admin puede modificar el nombre del barco
- **Estado:** [x] Completada
- **Descripción:** extender `PATCH /ships/:id` (ya usado por `[2.3]`/`[11.1]` para nivel de mapa y los checks de "full", ya admin-only) para aceptar también `nombre`. En `PlayersPage`, el nombre del barco pasa de texto de solo lectura a editable con el mismo patrón condicional por rol ya usado en los demás campos (editable si `isAdmin`, solo lectura para jugador).
- **Verificación:** logueado como admin, editar el nombre de un barco en la tabla de jugadores lo refleja al instante; logueado como jugador, el campo aparece de solo lectura y un intento directo de `PATCH /ships/:id` con `nombre` devuelve 403.
- **Prueba unitaria:** `ships.service.spec.ts` — actualiza `nombre` correctamente cuando lo ejecuta admin; caso explícito de jugador recibiendo 403.

#### [19.2] Validar que el ID de cuenta del barco sea numérico y de máximo 15 dígitos
- **Estado:** [x] Completada
- **Descripción:** `idCuenta` (`Ship.idCuenta`, `String @unique`) no valida hoy formato ni longitud. Agregar validación (a nivel de DTO/`class-validator` si el input ya usa DTOs decorados, o validación manual en el servicio siguiendo el patrón ya usado para otros campos en `ShipsService`, según el criterio ya aplicado en tareas previas como `[18.1]`) que rechace valores no numéricos o con más de 15 dígitos, tanto en el alta (`POST /ships`, `[2.2]`) como en cualquier edición futura del campo. Aplicar la misma validación en el formulario de frontend correspondiente (`DeclareShipsPage`) con Zod (ej. `z.string().regex(/^\d{1,15}$/)`).
- **Verificación:** intentar declarar o editar un barco con un ID de cuenta que contenga letras, símbolos, o más de 15 dígitos es rechazado (backend y frontend); un ID numérico de hasta 15 dígitos se guarda sin problema.
- **Prueba unitaria:** `ships.service.spec.ts` — rechaza `idCuenta` no numérico, rechaza `idCuenta` de más de 15 dígitos, acepta uno válido de exactamente 15 dígitos.

#### [19.3] Admin puede modificar el ID de cuenta (`idCuenta`) de un barco ya declarado
- **Estado:** [x] Completada
- **Descripción:** extender `PATCH /ships/:id` (admin-only, mismo endpoint de `[19.1]`) para aceptar también `idCuenta`, reusando la validación numérica/máx. 15 dígitos de `[19.2]` y respetando la restricción `@unique` (rechazar si el nuevo `idCuenta` ya pertenece a otro barco, con un mensaje de error claro en vez de dejar propagar el error crudo de Prisma). En `PlayersPage`, el ID de cuenta pasa de texto de solo lectura a editable solo para admin (mismo patrón condicional por rol que el resto de campos).
- **Verificación:** como admin, editar el ID de cuenta de un barco a un valor numérico válido y no usado por otro barco se refleja al instante; intentar cambiarlo a uno ya usado por otro barco es rechazado con un mensaje claro; como jugador, el campo aparece de solo lectura.
- **Prueba unitaria:** `ships.service.spec.ts` — actualiza `idCuenta` correctamente cuando el valor es válido y único; rechaza duplicados con un error controlado (no la excepción cruda de Prisma); reaplica las validaciones de `[19.2]` sobre la edición (no solo sobre el alta).

#### [19.4] Admin puede activar/desactivar la cuenta (`User`) asociada a un barco
- **Estado:** [x] Completada
- **Descripción:** hoy `UserStatus` (`PENDIENTE`/`APROBADO`/`RECHAZADO`, `[1.1]`) no tiene un estado para desactivar temporalmente a un usuario ya aprobado sin borrar su cuenta ni su historial (barcos, donaciones, etc.). Agregar el valor `DESACTIVADO` al enum `UserStatus` y un endpoint admin-only `PATCH /users/:id/toggle-active` (o `/deactivate` + `/activate`, según convenga con el patrón ya usado en `/users/:id/approve`/`/reject` de `[1.4]`) que cambia el estado entre `APROBADO` y `DESACTIVADO`. Extender `ApprovedGuard` (`[1.3]`) para que también bloquee a usuarios `DESACTIVADO` igual que a `PENDIENTE`. En `PlayersPage`, agregar un control (toggle/botón) por fila, visible solo para admin, para activar/desactivar la cuenta asociada al barco de esa fila.
- **Verificación:** como admin, desactivar la cuenta de un jugador hace que este pierda acceso al resto de la API en su próxima request (401/403 según el guard); reactivarla le restaura el acceso sin necesidad de volver a aprobar su ingreso desde cero; un jugador no puede ejecutar esta acción.
- **Prueba unitaria:** `users.service.spec.ts` — cambia el estado entre `APROBADO`/`DESACTIVADO` correctamente; `approved.guard.spec.ts` — un usuario `DESACTIVADO` es rechazado igual que uno `PENDIENTE`; solo admin puede ejecutar la acción.

**Definición de hecho de la etapa:** un admin puede corregir nombre e ID de cuenta de cualquier barco sin depender de developer/soporte, el ID de cuenta queda siempre validado como numérico de máximo 15 dígitos tanto al declarar como al editar, y un admin puede desactivar/reactivar la cuenta asociada a un barco sin perder su historial.

---

## Etapa 20 — Retornos de donaciones (devolución de oro/perlas a los jugadores)

**Origen:** pedido explícito de la usuaria. **Priorizada explícitamente por sobre el resto de tareas pendientes del plan** — arranca antes de continuar con `[19.2]`/`[19.3]`/`[19.4]`, y antes de cualquier etapa siguiente (17, 18 y 19 quedan pausadas en el punto en que están hasta que esta etapa cierre). Así como el clan registra donaciones de los jugadores (oro/perlas), necesita poder registrar el "retorno" de esas monedas — la devolución de oro/perlas que el clan les hace a los jugadores. Hace falta una tabla que liste a los jugadores y, por cada uno, muestre la sumatoria de lo donado (oro y perlas por separado) y la sumatoria de lo ya retornado (oro y perlas por separado), con un campo dentro de la misma fila para cargar un nuevo retorno (de oro o de perlas) sin salir de la tabla.

#### [20.1] Modelo `Retorno` + endpoints de resumen por jugador y alta de retorno
- **Estado:** [x] Completada
- **Descripción:** nuevo modelo `Retorno` (id, userId → relación a `User`, monto `Decimal @db.Decimal(12, 2)`, moneda `Moneda` (enum ya existente desde `[18.1]`), fecha `DateTime @default(now())`, createdAt, updatedAt) — un retorno se registra directamente por el admin, sin flujo de aprobación (mismo patrón que la alta directa de donación por admin de `[3.4]`, no como una solicitud de jugador). Nuevo endpoint `POST /returns` (admin-only, mismo patrón de guards que `POST /donations`) que crea un `Retorno` para un `userId`+`monto`+`moneda` indicados. Nuevo endpoint `GET /returns/summary` (admin-only) que devuelve, por cada jugador aprobado con barco declarado (mismo criterio y patrón de "barco como identificador" ya usado en `GET /players` y en `DonationsService` para no exponer el nombre real del jugador): sumatoria de donaciones **aprobadas** en ORO, sumatoria de donaciones aprobadas en PERLAS, sumatoria de retornos en ORO, sumatoria de retornos en PERLAS — agregación vía `groupBy` sobre `Donation` (filtrando `estado: 'APROBADA'`, agrupado por `userId`+`moneda`, mismo patrón ya usado en `[17.1]`) y sobre `Retorno` (agrupado por `userId`+`moneda`). Además de las 4 sumatorias, calcula `restanteOro`/`restantePerlas` (donado menos retornado, por moneda) para que quede visible de un vistazo cuánto le queda pendiente de retornar a cada jugador — puede dar negativo si se le retornó de más, no se trunca a 0. Un jugador sin ninguna donación o retorno muestra 0 en las columnas correspondientes, no se cae ni se omite de la lista.
- **Verificación:** un jugador con 2 donaciones aprobadas en ORO (50 y 30) y 1 en PERLAS (20), más 1 retorno ya registrado en ORO (40), aparece en el resumen con donado ORO=80, donado PERLAS=20, retornado ORO=40, retornado PERLAS=0, restante ORO=40, restante PERLAS=20; registrar un nuevo retorno vía `POST /returns` para ese jugador hace que la siguiente consulta a `GET /returns/summary` refleje tanto el retornado como el restante actualizados de inmediato.
- **Prueba unitaria:** `returns.service.spec.ts` — `create()` persiste el retorno con los datos indicados y validaciones básicas (monto > 0, moneda válida, `userId` existente); `findSummary()` calcula correctamente las 4 sumatorias por jugador, incluyendo el caso de un jugador sin ningún movimiento (todo en 0) y el caso de un jugador con movimientos en ambas monedas a la vez.

#### [20.2] Frontend: tabla de retornos con sumatorias y alta inline por jugador
- **Estado:** [x] Completada
- **Descripción:** nueva pantalla `ReturnsPage` (ruta `/retornos`, admin-only, con su link correspondiente en el `Sidebar` solo para ese rol) con una `DataTable` (patrón ya establecido, con paginación desde `[15.1]`) listando: barco, "Donado (oro)", "Donado (perlas)", "Retornado (oro)", "Retornado (perlas)", "Restante (oro)", "Restante (perlas)", y una columna de acción con un formulario inline dentro de la misma fila (input de monto + `<select>` de moneda ORO/PERLAS, mismo patrón de selector fijo ya usado desde `[18.1]`) para registrar un nuevo retorno a ese jugador sin salir de la tabla ni navegar a otra pantalla. Al confirmar, invalida la query de resumen (`['returns-summary']`) para que las sumatorias de esa fila se actualicen de inmediato.
- **Verificación:** como admin, entrar a "Retornos" muestra la tabla con las sumatorias correctas por jugador; completar el campo de retorno de una fila con un monto y una moneda y confirmar actualiza el total retornado de esa misma fila al instante, sin recargar la página; un jugador no ve el link en el `Sidebar` y un intento directo de acceder a los endpoints de retornos es rechazado (403).
- **Prueba unitaria:** no aplica prueba de backend nueva (la lógica ya queda cubierta por `[20.1]`); test de componente (Testing Library, patrón ya establecido en `[16.2]`/`[17.1]`) de `ReturnsPage` verificando que se muestran las sumatorias por jugador y que completar el formulario inline de una fila dispara la mutación con el `userId`, `monto` y `moneda` correctos.

**Definición de hecho de la etapa:** el clan puede registrar retornos de oro/perlas a cualquier jugador tan fácilmente como registra donaciones, y de un vistazo por jugador se ve cuánto donó y cuánto se le retornó, separado por moneda, sin tener que cruzar manualmente el historial de donaciones con ningún otro registro.

---

## Cobertura de funcionalidades

| Funcionalidad (`funcionalidades.md`) | Etapa(s) |
|---|---|
| 1. Autenticación con Google | Etapa 1 |
| 2 y 3. Registro de barco(s) | Etapa 2 |
| 4. Aprobación de ingreso al clan | Etapa 1 |
| 5. Listado y administración de jugadores | Etapa 2 |
| 6. Listado de donaciones del clan | Etapa 3 |
| 7. Solicitud de donación | Etapa 3 |
| 8. Aprobación o rechazo de solicitudes | Etapa 4 |
| 9. Donaciones obligatorias y multas | Etapa 5 |
| 10. Historial personal de donaciones | Etapa 6 |
| 11. Eventos y diseños | Etapa 7 |
| 12. Listado de enemigos | Etapa 8 |
| Notificaciones dentro de la plataforma (`desiciones.md`) | Etapa 9 |
| Dark/light + responsive + despliegue (`desiciones.md`) | Etapa 10 |
| Full cubiertas (oro/perlas) + visibilidad de barcos propios (v1.1) | Etapa 11 |
| Imagen por diseño + filtro/listado de ganadores (v1.1) | Etapa 12 |
| Separación de obligatorias/multas de solicitudes pendientes (v1.1) | Etapa 13 |
| Notificaciones: marcado masivo como leídas (v1.1) | Etapa 14 |
| Paginación de tablas (v1.1) | Etapa 15 |
| Página de inicio: anuncios, redes sociales y cuenta regresiva de eventos (v1.1) | Etapa 16 |
| Tabla de reglas de donación con estado de pago + evidencia para obligatorias (v1.1) | Etapa 17 |
| "Moneda" como selector fijo ORO/PERLAS en vez de texto libre (v1.1) | Etapa 18 |

---

## Etapa 21 — PlayersPage: editar un campo no debe resetear la paginación a la página 1

**Origen:** pedido explícito de la usuaria. Hoy, en "Jugadores del clan" (`PlayersPage.tsx`), cada edición de un admin (nombre, ID de cuenta, nivel de mapa, o cualquiera de los checks de "full") dispara `updateMutation` cuyo `onSuccess` invalida `['players']` (y `['design-pending']`/`['design-winners']`), forzando un refetch completo de la tabla. El estado de paginación vive como `useState` interno de `DataTable` (`pageIndex: 0` inicial, `[15.1]`), así que en teoría no debería resetearse por un simple refetch de datos — pero en la práctica, si un admin está parado en una página mayor a 1 (ej. página 10) y edita cualquier campo de esa fila, la tabla vuelve a la página 1, obligándolo a navegar de nuevo hasta donde estaba para seguir editando. Hay que confirmar la causa raíz exacta (candidatos: el `data={playersQuery.data}` pasa por un instante a `undefined`/se remonta `DataTable` durante el refetch, o alguna key/prop fuerza el remount) y corregirla para que el guardado sea silencioso a nivel de tabla: la fila editada debe reflejar el nuevo valor sin que el resto de la tabla pierda la página en la que el admin estaba parado.

#### [21.1] Diagnosticar y corregir el reseteo de página al editar un campo en "Jugadores del clan"
- **Estado:** [x] Completada
- **Descripción:** investigar por qué la paginación de `DataTable` vuelve a la página 1 tras `updateMutation.onSuccess` en `PlayersPage.tsx` (revisar si `playersQuery.data && <DataTable .../>` deja de ser truthy en algún punto del ciclo de refetch, y si `DataTable` se está remontando en vez de solo re-renderizando). Solución preferida: en vez de `invalidateQueries` + refetch completo, usar `queryClient.setQueryData(['players'], ...)` para aplicar el cambio devuelto por `PATCH /ships/:id` directamente sobre la fila correspondiente en caché (patrón de actualización optimista/local), evitando el remount de `DataTable` y preservando `pagination.pageIndex`. Si se detecta que el remount viene de otra causa (ej. `key` mal puesta, o el `data &&` que oculta la tabla durante el `isLoading` del refetch), corregir esa causa en vez de (o además de) cambiar el patrón de invalidación. Mismo criterio aplica a cualquier otra pantalla que use `DataTable` server-driven con paginación y mutaciones inline por fila, si se detecta el mismo problema (ej. `ReturnsPage`, `[20.2]`).
- **Verificación:** como admin, en "Jugadores del clan" con más de una página de resultados, pararse en la página 10, editar el nombre (o cualquier otro campo editable) de un barco de esa página — el cambio se guarda y se refleja en la fila, y la tabla permanece en la página 10 sin volver a la página 1.
- **Prueba unitaria:** test de componente (Testing Library, patrón ya establecido en `[15.1]`) de `PlayersPage` — mockear `playersQuery` con datos suficientes para más de una página, avanzar a una página distinta de la 1, disparar la mutación de edición, y verificar que la página seleccionada en `DataTable` no cambia tras el `onSuccess`.

**Definición de hecho de la etapa:** editar cualquier campo de un barco en "Jugadores del clan" nunca vuelve a la tabla a la página 1 si el admin estaba en una página distinta.

---

## Etapa 22 — Colas de diseño: orden de turnos para el último tiro

**Origen:** pedido explícito de la usuaria, con el siguiente contexto textual: cuando empieza un evento, sus diseños se ganan dando el "último tiro" a un barco. Los clanes se organizan: juntan a todos los jugadores que aún no ganaron un diseño puntual, arman un grupo y se reúnen en un mapa. Ahí forman "una cola" que dicta quién es el siguiente en dar el último tiro. Esa cola debe poder ser gestionada por los administradores y visualizada por todos los jugadores. Al final, un admin debe poder: (1) seleccionar todos o algunos de los jugadores que aún no ganaron el diseño y armar la cola con ellos; (2) marcar si el jugador que está al frente de la cola ganó el diseño con su tiro o no; si ganó, se registra como ganador (igual que hoy); si no, pasa al final de la cola y el siguiente jugador queda al frente; (3) todo esto visible para todos los jugadores en todo momento.

Esta funcionalidad se apoya directamente en lo ya construido para diseños (`designs.service.ts`, `designs.controller.ts`, modelo `DesignWinner`): reutiliza `findPending()` como fuente de candidatos para armar la cola (son exactamente los jugadores que aún no ganaron ese diseño) y reutiliza el mecanismo de `markWinners()`/`DesignWinner` cuando se marca que alguien ganó desde la cola, para no duplicar la lógica de "ganadores" en dos lugares.

#### [22.1] Modelo `DesignQueueEntry` + endpoints de gestión de cola (backend)
- **Estado:** [x] Completada
- **Descripción:** agregar a `schema.prisma` un modelo `DesignQueueEntry` (`id`, `designId` + relación a `Design`, `userId` + relación a `User`, `orden Int`, `createdAt`, `updatedAt`, `@@unique([designId, userId])`) y su migración (`prisma migrate dev`). En `designs.service.ts` agregar: `setQueue(designId, userIds: string[])` (admin) que valida que cada `userId` sea un usuario `APROBADO` con al menos un barco (mismo criterio que `markWinners`), borra las entradas de cola existentes para ese diseño y crea una entrada por cada `userId` en el orden recibido (`orden` = índice en el arreglo) — esto permite "armar la cola" desde cero seleccionando todos o algunos de los pendientes, y también "rearmar" la cola completa si hace falta; `findQueue(designId)` (todos los roles aprobados) que devuelve las entradas ordenadas por `orden`, con `nombreBarco` (primer barco declarado del usuario, mismo patrón que `findPending`/`findWinners`), excluyendo defensivamente cualquier `userId` que ya tenga un `DesignWinner` para ese diseño (evita mostrar en la cola a alguien que ya ganó por otra vía); `resolveTurn(designId, gano: boolean)` (admin) que toma la entrada con menor `orden` de ese diseño (si no hay ninguna, error 404/400 claro tipo "la cola está vacía"), y si `gano` es `true` crea el `DesignWinner` correspondiente (reutilizando la validación/creación de `markWinners`, con `skipDuplicates`) y elimina esa entrada de la cola; si `gano` es `false`, actualiza su `orden` a `(máximo orden actual de ese diseño) + 1`, mandándola al final. Agregar `removeFromQueue(designId, userId)` (admin) para sacar puntualmente a un jugador de la cola sin resolver turno (ej. si se desconectó), simplemente borrando su entrada. En `designs.controller.ts` exponer: `POST /designs/:id/queue` (`RolesGuard` + `@Roles(Role.ADMIN)`, body `{ userIds: string[] }`) → `setQueue`; `GET /designs/:id/queue` (abierto a todos los roles aprobados, igual que `pending`/`winners`) → `findQueue`; `PATCH /designs/:id/queue/turno` (admin, body `{ gano: boolean }`) → `resolveTurn`; `DELETE /designs/:id/queue/:userId` (admin) → `removeFromQueue`.
- **Verificación:** con Postman/curl y un JWT de admin: crear un diseño, armar una cola con `POST /designs/:id/queue` con 3 `userIds` pendientes, confirmar con `GET /designs/:id/queue` que devuelve los 3 en el orden enviado; llamar `PATCH /designs/:id/queue/turno` con `{ gano: false }` y confirmar que el primero pasa al final (`GET` vuelve a mostrar el orden actualizado); llamar de nuevo con `{ gano: true }` sobre el nuevo primero y confirmar que aparece en `GET /designs/:id/winners` y ya no aparece en `GET /designs/:id/queue`. Repetir sin JWT de admin (rol `JUGADOR`) para confirmar que `GET` funciona pero `POST`/`PATCH`/`DELETE` devuelven 403.
- **Prueba unitaria:** Jest en `designs.service.spec.ts` (mockeando `PrismaService`, mismo patrón que los tests existentes de `markWinners`/`findPending`/`findWinners`): `setQueue` reemplaza entradas previas y respeta el orden recibido; `setQueue` rechaza `userIds` que no sean `APROBADO`; `findQueue` excluye entradas cuyo usuario ya tiene `DesignWinner`; `resolveTurn` con `gano: true` crea el `DesignWinner` y borra la entrada de cola; `resolveTurn` con `gano: false` reordena la entrada al final (nuevo `orden` mayor a todos los existentes); `resolveTurn` sobre una cola vacía lanza el error esperado; `removeFromQueue` borra solo la entrada indicada.

#### [22.2] Frontend: armar la cola, verla y resolver el turno actual
- **Estado:** [x] Completada
- **Descripción:** en `features/events/api.ts` agregar `fetchDesignQueue`, `setDesignQueue`, `resolveDesignTurn`, `removeFromDesignQueue`, tipadas igual que las funciones existentes de diseños. En `DesignItem.tsx` agregar una tercera sección de toggle "Ver cola de turnos" (mismo patrón `useState` + `useQuery` con `enabled` que "Ver pendientes"/"Ver ganadores", `queryKey: ['design-queue', design.id]`) que muestra la lista ordenada (posición, `nombreBarco`), resaltando visualmente al primero como "Turno actual". Para admins: (a) un control para armar la cola, reutilizando la lista de pendientes (`design-pending`) con checkboxes tipo "seleccionar todos/algunos" (mismo patrón que el formulario existente de "Marcar ganadores"), que al enviar llama a `setDesignQueue` con los `userId` en el orden en que fueron seleccionados, e invalida `['design-queue', design.id]`; si ya existía una cola para ese diseño, confirmar con `ConfirmDialog` antes de reemplazarla ("armar la cola de nuevo reemplaza la cola actual"); (b) sobre el "turno actual", dos botones/acciones — "Ganó el diseño" (llama `resolveDesignTurn(design.id, { gano: true })`, invalida `['design-queue', design.id]` y `['design-winners', design.id]`) y "No lo ganó, pasa al final" (`resolveDesignTurn(design.id, { gano: false })`, invalida `['design-queue', design.id]`); (c) un botón puntual por entrada para "Quitar de la cola" (`removeFromDesignQueue`, mismo `ConfirmDialog` que otras acciones destructivas del proyecto). Los jugadores sin rol admin ven la lista y el "turno actual" resaltado, sin ningún control de edición (mismo criterio de solo-lectura ya aplicado a "pendientes"/"ganadores").
- **Verificación:** como admin, en un evento con un diseño, abrir "Ver cola de turnos", armar la cola seleccionando 3 jugadores pendientes — la lista aparece en el orden elegido con el primero marcado como turno actual; marcar "No lo ganó" y confirmar que ese jugador pasa al final y el segundo pasa a ser el turno actual; marcar "Ganó el diseño" sobre el nuevo turno actual y confirmar que desaparece de la cola y aparece en "Ver ganadores". Como jugador (no admin), abrir "Ver cola de turnos" en el mismo diseño y confirmar que se ve la misma cola actualizada, sin ningún botón de edición.
- **Prueba unitaria:** Vitest + Testing Library en `DesignItem.test.tsx` (o archivo nuevo si no existe aún, siguiendo el patrón de mocks de `features/events/api` ya usado en tests de esta pantalla): un admin puede armar una cola seleccionando pendientes y se llama `setDesignQueue` con los `userId` esperados; al confirmar "Ganó el diseño" sobre el turno actual se llama `resolveDesignTurn` con `{ gano: true }` y se invalidan las queries de cola y ganadores; al confirmar "No lo ganó" se llama con `{ gano: false }` e invalida solo la cola; un usuario con rol `JUGADOR` ve la cola renderizada pero no ve ningún botón de "armar cola"/"ganó"/"no lo ganó"/"quitar".

**Definición de hecho de la etapa:** un admin puede armar una cola de turnos a partir de los jugadores pendientes de un diseño, avanzarla marcando si el turno actual ganó o no (reordenando al final en caso de no ganar y registrando el `DesignWinner` en caso de ganar), y tanto la cola como sus cambios de estado son visibles en tiempo real (vía refetch/invalidación, patrón ya usado en el resto de la app) para todos los jugadores aprobados, sin que estos puedan editarla.

---

## Etapa 23 — Ganar un diseño es por cuenta declarada, no por jugador

**Origen:** bug reportado por la usuaria: "cuando un jugador registra más de una cuenta ésta no aparece en el listado de evento en diseños pendientes por ganar". Se investigó el código y se reprodujo el escenario contra la base real: `findPending()` (`[7.3]`) agrupa por `userId` y muestra una sola fila por jugador (la del barco de mayor nivel de mapa), y tanto `DesignWinner` (`[7.x]`) como `DesignQueueEntry` (`[22.1]`) están asociados a `userId`, no a la cuenta/barco (`Ship`) puntual. Esto no era un bug de invalidación de caché ni de UI — es que el modelo actual solo permite que un jugador gane un diseño **una vez en total**, sin importar cuántas cuentas tenga declaradas. Se confirmó con la usuaria que la regla de negocio real es otra: **cada cuenta (barco) declarada es una oportunidad independiente de dar el último tiro y ganar el diseño**, así que un jugador con 2 cuentas debería poder ganar el mismo diseño hasta 2 veces (una por cuenta), y ambas cuentas deben aparecer como candidatas independientes en "pendientes", en la cola de turnos y en "ganadores".

Esto implica migrar `DesignWinner` y `DesignQueueEntry` de estar asociados a `User` a estar asociados a `Ship`, y reescribir `findPending`/`findWinners`/`markWinners`/`setQueue`/`findQueue`/`resolveTurn`/`removeFromQueue` en `designs.service.ts` para razonar en términos de `shipId` en vez de `userId`. Como puede existir data real ya cargada en producción (Railway) con `DesignWinner`/`DesignQueueEntry` referenciando solo `userId`, la migración de Prisma debe hacer un backfill automático (elegir el primer barco declarado — `orderBy createdAt asc` — de cada usuario como su `shipId`) en vez de asumir una base vacía.

#### [23.1] Migrar `DesignWinner`/`DesignQueueEntry` de `userId` a `shipId` (backend)
- **Estado:** [x] Completada
- **Descripción:** en `schema.prisma`, reemplazar el campo `userId`/relación `user` de `DesignWinner` y `DesignQueueEntry` por `shipId`/relación `ship` (`Ship.id`), y cambiar la restricción única de `@@unique([designId, userId])` a `@@unique([designId, shipId])` en ambos modelos. Quitar las relaciones inversas `designWinners`/`designQueueEntries` de `User` y agregarlas en `Ship`. Migración de Prisma escrita a mano (`prisma migrate dev --create-only`, editando el SQL generado) para hacer el backfill de forma segura: agregar `shipId` nullable, poblarlo por cada fila existente eligiendo `(SELECT id FROM "Ship" WHERE "userId" = <userId de la fila> ORDER BY "createdAt" ASC LIMIT 1)`, borrar las filas donde no se pudo resolver ningún barco (usuario sin barcos declarados — caso borde), recién ahí volver la columna `NOT NULL`, agregar la FK y el índice único nuevo, y borrar la columna `userId` vieja. En `designs.service.ts`: `markWinners(designId, { shipIds })` valida que cada `shipId` exista y pertenezca a un usuario `APROBADO` (reemplaza la validación actual sobre `userIds`); `findPending(designId)` deja de agrupar por usuario — devuelve **una fila por barco** de usuarios `APROBADO` que no tenga ya un `DesignWinner` para ese diseño (`{ shipId, userId, nombreBarco, nivelMapa }`); `findWinners(designId)` devuelve `{ shipId, userId, nombreBarco }` por cada `DesignWinner`; `setQueue`/`findQueue`/`resolveTurn`/`removeFromQueue` de `[22.1]` se actualizan de la misma forma, reemplazando `userId` por `shipId` en input, filtros y unicidad. Actualizar `designs.controller.ts` para que los DTOs (`MarkWinnersInput`, `SetQueueInput`) usen `shipIds`, y la ruta `DELETE /designs/:id/queue/:userId` pase a ser `DELETE /designs/:id/queue/:shipId`.
- **Verificación:** con un jugador `APROBADO` con 2 barcos declarados y ninguno ganador: `GET /designs/:id/pending` debe devolver 2 filas (una por barco). Marcar como ganador uno de los dos shipIds (`POST /designs/:id/winners` con ese `shipId`) y confirmar que `GET /designs/:id/pending` sigue mostrando el segundo barco del mismo jugador (todavía puede ganar con la otra cuenta), mientras que `GET /designs/:id/winners` muestra solo el barco marcado. Repetir el flujo de cola completo (`[22.1]`) usando `shipId` en vez de `userId`. Además, correr la migración sobre una copia de la base con datos preexistentes de `DesignWinner`/`DesignQueueEntry` (los que quedaron de sesiones anteriores) y confirmar que el backfill asigna un `shipId` válido a cada fila existente sin perder ganadores ya registrados.
- **Prueba unitaria:** reescribir los tests de `designs.service.spec.ts` afectados por el cambio de forma (`markWinners`, `findPending`, `findWinners`, `setQueue`, `findQueue`, `resolveTurn`, `removeFromQueue`) para que trabajen sobre `shipId`, incluyendo un caso nuevo explícito: un jugador con 2 barcos y uno ya ganador todavía aparece en `findPending` con su otro barco.

#### [23.2] Frontend: pendientes/ganadores/cola por cuenta declarada
- **Estado:** [x] Completada
- **Descripción:** en `features/events/api.ts`, `PendingPlayer`/`DesignWinnerRow`/`DesignQueueEntryRow` pasan a incluir `shipId` (clave primaria de cada fila) además de `userId`/`nombreBarco`; `markDesignWinners`, `setDesignQueue`, `resolveDesignTurn`, `removeFromDesignQueue` pasan a operar sobre `shipId` en vez de `userId`. En `DesignItem.tsx`: las listas de "pendientes", el formulario de "Marcar ganadores" y el formulario de "Armar cola" pasan a listar y seleccionar por `shipId` (`key={jugador.shipId}`, checkboxes por `shipId`), de forma que un jugador con 2 cuentas aparece como 2 filas seleccionables independientes (mostrando el nombre de cada barco, no un nombre repetido de "jugador"); la cola y "ganadores" muestran cada entrada con su `nombreBarco` igual que antes, ya no colapsadas por jugador.
- **Verificación:** como admin, con un jugador con 2 barcos declarados y ninguno ganador del diseño, abrir "Ver pendientes"/"Marcar ganadores"/"Armar cola" y confirmar que aparecen 2 filas distintas (una por barco) seleccionables por separado; marcar como ganadora una sola de las 2 cuentas y confirmar que la otra sigue apareciendo en pendientes y que "Ver ganadores" muestra solo la cuenta marcada.
- **Prueba unitaria:** actualizar `DesignItem.test.tsx` (`[22.2]`) para que los mocks de `features/events/api` devuelvan `shipId`, y agregar un caso nuevo: un jugador con 2 barcos pendientes muestra 2 checkboxes/filas independientes en el formulario de armar cola, y se puede seleccionar solo uno de los dos.

**Definición de hecho de la etapa:** un jugador con más de una cuenta declarada puede ganar el mismo diseño por separado con cada una de sus cuentas, y tanto "pendientes" como "ganadores" y la cola de turnos muestran cada cuenta como una entrada independiente, sin perder ningún `DesignWinner`/`DesignQueueEntry` ya registrado en bases existentes gracias al backfill de la migración.

---

## Etapa 24 — Admin puede editar un evento ya creado (nombre y fechas, con zona horaria)

**Origen:** pedido explícito de la usuaria: los administradores deben poder modificar la información de un evento ya creado (por ejemplo la fecha de inicio/fin), y ese formulario de edición debe permitir elegir la zona horaria de la misma forma que ya existe para la creación del evento (`[?]`, selector `zonaHoraria` + `zonedDateTimeToUtcIso` en `EventsPage.tsx`), para que los cálculos derivados (estado del evento, cuenta regresiva) se recalculen correctamente en base a eso.

Como la base solo guarda el instante UTC absoluto (no la zona horaria con la que se cargó originalmente), el formulario de edición no puede "recordar" la zona original — al abrirlo se prellenan fecha/hora convertidas a la zona horaria del navegador del admin (mismo criterio por defecto que al crear), y si el admin cambia el selector de zona, los campos de fecha/hora se recalculan a partir del instante UTC ya guardado (no a partir de lo que haya en el formulario), para evitar que cambiar la zona desplace la fecha por error de arrastre.

#### [24.1] Backend: endpoint para editar nombre/fechas de un evento
- **Estado:** [x] Completada
- **Descripción:** en `events.service.ts`, agregar `update(id: string, input: CreateEventInput)` (reutiliza el mismo `validateEvent` ya existente para `create`, ya que el formulario de edición reenvía el estado completo, no un parche parcial) que verifica que el evento exista (`NotFoundException` si no) y hace `prisma.event.update({ where: { id }, data: { nombre, fechaInicio, fechaFin: fechaFin ?? null } })` — a diferencia de `create`, acá `fechaFin` se fuerza explícitamente a `null` cuando no viene, para permitir borrar una fecha de fin ya cargada (no simplemente dejarla sin tocar). En `events.controller.ts`, agregar `PATCH /events/:id` (mismos guards que `POST /events`: `RolesGuard` + `@Roles(Role.ADMIN)`) que llama a `eventsService.update(id, body)`.
- **Verificación:** con curl/Postman y JWT de admin: crear un evento, editarlo con `PATCH /events/:id` cambiando `fechaInicio`/`fechaFin`/`nombre`, confirmar con `GET /events` que los nuevos valores (y el `estado` recalculado en base a las nuevas fechas) se reflejan; editar un evento con fecha de fin quitando el campo `fechaFin` del body y confirmar que queda en `null`. Repetir con JWT de rol `JUGADOR` y confirmar 403.
- **Prueba unitaria:** nuevos casos en `events.service.spec.ts` (mismo patrón que los de `create`): `update` actualiza nombre/fechas correctamente; `update` permite limpiar `fechaFin` pasando `undefined`; `update` rechaza si el evento no existe; `update` rechaza si `fechaFin` queda antes de `fechaInicio` (reutilizando `validateEvent`).

#### [24.2] Frontend: formulario de edición de evento con selector de zona horaria
- **Estado:** [x] Completada
- **Descripción:** extraer el schema de zod y el tipo `FormValues` del formulario de creación de `EventsPage.tsx` a un archivo compartido (p. ej. `frontend/src/pages/EventsPage/eventFormSchema.ts`) para reusarlo también en edición. Agregar `utcIsoToZonedDateTime(isoUtc: string, timeZone: string): { fecha: string; hora: string }` a `frontend/src/lib/timezone.ts` (conversión inversa a `zonedDateTimeToUtcIso`, usando `Intl.DateTimeFormat` con la zona indicada para obtener los campos de fecha/hora en formato compatible con inputs `type="date"`/`type="time"`). Agregar `updateEvent(id, data)` a `features/events/api.ts` (`PATCH /events/:id`). En `EventDesigns.tsx` (o un componente nuevo `EventEditForm.tsx` si crece mucho), agregar para admins un botón "Editar evento" que abre el mismo formulario que la creación (nombre, fecha/hora de inicio, fecha/hora de fin opcional, selector de zona horaria), prellenado así: zona horaria = zona del navegador (`getBrowserTimeZone()`), fecha/hora de inicio y fin = `utcIsoToZonedDateTime` del `fechaInicio`/`fechaFin` ya guardados del evento convertidos a esa zona. Si el admin cambia el selector de zona horaria mientras edita, recalcular los campos de fecha/hora a partir del `fechaInicio`/`fechaFin` original en UTC (guardado aparte, no a partir de lo tipeado en el formulario) para la nueva zona elegida. Al confirmar, convertir con `zonedDateTimeToUtcIso` igual que en creación y llamar `updateEvent`, invalidando `['events']`.
- **Verificación:** como admin, editar un evento existente cambiando la fecha de fin y la zona horaria a una distinta de la del navegador — confirmar que la lista de eventos y la cuenta regresiva (`EventCountdown`) reflejan el nuevo instante correctamente convertido. Cambiar el selector de zona horaria dentro del formulario de edición sin tocar los campos de fecha/hora y confirmar que estos se actualizan mostrando la hora equivalente en la nueva zona (no la misma hora de reloj reinterpretada). Como jugador (no admin), confirmar que no aparece ningún botón "Editar evento".
- **Prueba unitaria:** tests nuevos en `EventsPage.test.tsx` (o `EventDesigns.test.tsx` si se crea): un admin puede editar un evento y `updateEvent` se llama con las fechas convertidas a UTC correctamente; al cambiar la zona horaria en el formulario de edición, los campos de fecha/hora se recalculan a partir del UTC original (caso explícito con dos zonas distintas y el mismo instante); un jugador no ve el botón de edición. Test unitario puro para `utcIsoToZonedDateTime` en `timezone.test.ts` (si no existe, crearlo) verificando el caso inverso exacto de los tests ya existentes de `zonedDateTimeToUtcIso`.

**Definición de hecho de la etapa:** un administrador puede editar el nombre y las fechas de inicio/fin de un evento ya creado, eligiendo la zona horaria con la que interpreta los valores que carga (igual que al crear el evento), y el estado del evento y la cuenta regresiva se recalculan correctamente en base al nuevo instante UTC guardado.

---

## Etapa 25 — Rediseño visual: tokens de paleta, sistema de botones y componente Alert

**Origen:** pedido explícito de la usuaria de trabajar el diseño visual del sitio (temática pirata). Se investigó y documentó primero en `.docs/desiciones.md` (sección "Rediseño visual — validación de paleta, botones y alertas"), validando la paleta pirata/naval ya definida (contraste WCAG, diferenciación semántica de estados, coherencia temática) y especificando los tokens, variantes de botón y el componente de alerta a construir. Esta etapa convierte esa decisión en tareas ejecutables.

#### [25.1] Tokens nuevos + sistema de botones (SASS)
- **Estado:** [x] Completada
- **Descripción:** en `frontend/src/styles/_tokens.scss`, agregar a `dark-theme-tokens`/`light-theme-tokens` los tokens documentados en `desiciones.md`: `--color-surface-raised`, `--color-accent-hover`, `--color-accent-2-hover`, `--color-success-hover`, `--color-danger-bg`, `--color-success-bg`, `--color-accent-bg`, `--shadow-sm`, `--shadow-md`; y en un nuevo partial `frontend/src/styles/_buttons.scss` (importado desde `global.scss`), definir las clases utilitarias globales `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-ghost` con los 4 estados especificados (hover con el token `*-hover` correspondiente y `--shadow-sm`; `:focus-visible` con `outline: 2px solid var(--color-accent); outline-offset: 2px`; `:active` con `transform: translateY(1px)` sin sombra; `:disabled` con `opacity: 0.6; cursor: not-allowed`, igual que hoy). Formalizar `--radius-sm` (4px), `--radius-md` (6px), `--radius-lg` (8px), `--radius-pill` (999px) como tokens también en `_tokens.scss`, y usarlos en las nuevas clases de botón en vez de valores sueltos. Aplicar las clases nuevas a los botones ya existentes en las pantallas más representativas de cada variante (al menos: botón de submit de formularios → `.btn-primary`; botones "Cancelar"/toggles tipo "Ver pendientes" → `.btn-secondary`/`.btn-ghost`; botón de confirmar dentro de `ConfirmDialog` con `variant="danger"` → `.btn-danger`), sin necesidad de tocar los `*.module.scss` de cada pantalla si el botón ya no requiere estilos propios (se puede eliminar la regla local si la clase global la reemplaza).
- **Verificación:** visualmente, en modo oscuro y claro (alternando el atributo `data-theme`), confirmar que los botones muestran el nuevo estado de hover (fondo más claro/oscuro + sombra), un foco visible al navegar con Tab (borde dorado de 2px), y el efecto de "presionado" al hacer click y mantener. Confirmar que ningún botón existente quedó sin estilo (regresión visual) revisando al menos `PlayersPage`, `EventsPage`/`EventEditForm`, `DesignItem` (armar cola/marcar ganadores) y cualquier `ConfirmDialog`.
- **Prueba unitaria:** no aplica prueba automatizada de CSS puro; se documenta como verificación manual (no hay navegador headless disponible en este entorno, según limitación ya registrada en `siguiente_tarea.md`). Si alguna pantalla cambia su marcado (ej. agrega `className` nuevo a un botón), los tests de componente existentes de esa pantalla no deben romperse (correr la suite completa de frontend tras el cambio).

#### [25.2] Componente `Alert` + migración de los 13 usos actuales de texto plano de éxito/error
- **Estado:** [x] Completada
- **Descripción:** crear `frontend/src/components/Alert/Alert.tsx` (+ `Alert.module.scss`) con props `variant: 'success' | 'error' | 'info'` y `children`, renderizando la caja con borde izquierdo de 4px del color de la variante, fondo tenue (`--color-*-bg`), `border-radius: var(--radius-lg)`, ícono (`✓`/`⚠`/`⚓`) en un `<span aria-hidden="true">` seguido del mensaje. Migrar las 13 pantallas identificadas en `desiciones.md` que hoy muestran `mutation.isError`/`isSuccess` como `<span className={styles.error}>`/`<p className={styles.success}>` para que usen `<Alert variant="error">`/`<Alert variant="success">` en su lugar, sin cambiar la lógica de qué condición dispara cada mensaje (`DesignItem.tsx`, `EventsPage.tsx`, `EventEditForm.tsx`, `EventDesigns.tsx`, `DeclareShipsPage.tsx`, `HomePage.tsx`, `PlayersPage.tsx`, `ReturnsPage.tsx`, `DonationRulesPage.tsx`, `PendingUsersPage.tsx`, `EnemiesPage.tsx`, `ReturnRowForm.tsx`, `DonationsPage`). Eliminar las clases `.error`/`.success` sueltas de cada `*.module.scss` a medida que su pantalla migra, para no dejar dos sistemas de aviso conviviendo.
- **Verificación:** en al menos 3 pantallas migradas (ej. `PlayersPage`, `EventsPage`, `DesignItem`), forzar un error de mutación (dato inválido) y confirmar que se ve la caja de alerta con ícono y fondo, no el texto suelto de antes; forzar un caso de éxito donde ya existía mensaje (ej. `DeclareShipsPage` tras declarar barcos) y confirmar el estilo de éxito.
- **Prueba unitaria:** test nuevo de `Alert.tsx` (render por variante, ícono `aria-hidden`, mensaje accesible como texto). Para cada pantalla migrada, actualizar sus tests existentes que buscan el mensaje de error/éxito por texto (`getByText`) verificando que siguen encontrando el contenido dentro del nuevo `<Alert>` (el texto del mensaje no cambia, solo el contenedor) — no debe haber regresiones en la suite completa de frontend.

**Definición de hecho de la etapa:** los botones del sitio usan una escala de variantes consistente con estados de hover/focus/active/disabled definidos una sola vez, y todos los mensajes de éxito/error de mutaciones se muestran con el componente `Alert` (caja con ícono y color de fondo), reemplazando el texto plano de color que existía antes en las 13 pantallas identificadas.

---

## Etapa 26 — Jugador puede unirse/retirarse de la cola de un diseño y reportar que lo ganó

**Origen:** mejora agregada a `.docs/proximas-mejoras.md` y trasladada al plan a pedido de la usuaria. Hoy (Etapa 22) solo el admin arma la cola de turnos (reemplazo completo vía `POST /designs/:id/queue`) y solo el admin resuelve el turno (`PATCH /designs/:id/queue/turno`). Esta etapa agrega autogestión del jugador: sumarse/retirarse de la cola con su propia cuenta, y reportar que ganó el diseño (sujeto a validación del admin), con el mismo criterio de "solicitud pendiente → aprobación/rechazo" ya usado para donaciones (`DonationStatus` PENDIENTE/APROBADA/RECHAZADA).

#### [26.1] Backend: unirse/salir de la cola con la propia cuenta + reclamo de victoria pendiente de validación
- **Estado:** [x] Completada
- **Descripción:** nuevo endpoint `POST /designs/:id/queue/join` (`JwtAuthGuard` + `ApprovedGuard`, sin `RolesGuard` — accesible a cualquier jugador aprobado) con body `{ shipId }`: valida que el `shipId` pertenezca al usuario autenticado (`req.user.id`) y que no tenga ya un `DesignWinner` para ese diseño, y agrega la entrada al final de la cola (`orden` = máximo actual + 1; si el barco ya está en la cola, no duplica). Modificar `DELETE /designs/:id/queue/:shipId` (`removeFromQueue`, hoy admin-only) para permitir también que un jugador saque **su propia** cuenta de la cola: se quita el guard `@Roles(Role.ADMIN)` fijo y en el service se valida `req.user.rol === 'ADMIN' || ship.userId === req.user.id`, devolviendo 403 si no se cumple ninguna. Nuevo modelo Prisma `DesignWinClaim` (`id`, `designId`, `shipId`, `estado` enum `DesignWinClaimStatus` con `PENDIENTE`/`APROBADA`/`RECHAZADA`, `motivoRechazo?`, `createdAt`, `updatedAt`) + migración. Nuevo endpoint `POST /designs/:id/winners/claim` (jugador, body `{ shipId }`): valida propiedad del barco, que no tenga ya `DesignWinner` para ese diseño, y que no tenga ya un `DesignWinClaim` en estado `PENDIENTE` para ese diseño (evita reclamos duplicados); crea el reclamo en `PENDIENTE`. Nuevo `GET /designs/:id/winners/claims` (admin) que lista los reclamos `PENDIENTE` con `nombreBarco`. Nuevo `PATCH /designs/:id/winners/claims/:claimId` (admin, body `{ aprobar: boolean, motivoRechazo?: string }`): si `aprobar` es `true`, crea el `DesignWinner` (reutilizando `skipDuplicates`), elimina cualquier entrada de ese barco en la cola de turnos (mismo criterio que `resolveTurn` con `gano: true`) y marca el reclamo `APROBADA`; si es `false`, exige `motivoRechazo` y marca el reclamo `RECHAZADA`.
- **Verificación:** como jugador (no admin), unirse a la cola de un diseño con una de sus cuentas (`POST /queue/join`) y confirmar que aparece en `GET /designs/:id/queue`; retirarse con `DELETE /queue/:shipId` de su propia cuenta y confirmar que desaparece; intentar retirar la cuenta de **otro** jugador y confirmar 403. Reportar una victoria (`POST /winners/claim`) y confirmar que aparece en `GET /winners/claims` (solo visible para admin, 403 para jugador); como admin, aprobar un reclamo y confirmar que el barco aparece en `GET /designs/:id/winners` y ya no en pendientes/cola; rechazar otro reclamo con motivo y confirmar que no se crea `DesignWinner`.
- **Prueba unitaria:** tests nuevos en `designs.service.spec.ts`: `joinQueue` agrega al final y rechaza barcos que no pertenecen al usuario o que ya ganaron; `removeFromQueue` permite al dueño del barco quitarse a sí mismo y rechaza que un jugador quite el barco de otro; `createWinClaim` rechaza duplicados (`PENDIENTE` ya existente) y barcos ya ganadores; `resolveClaim` con `aprobar: true` crea el `DesignWinner` y limpia la cola; con `aprobar: false` exige `motivoRechazo` y no crea ganador.

#### [26.2] Frontend: botones de "Unirme a la cola"/"Salir de la cola"/"Reportar que gané" para jugadores + bandeja de reclamos para el admin
- **Estado:** [x] Completada
- **Descripción:** en `features/events/api.ts`, agregar `joinDesignQueue`, `leaveDesignQueue` (alias sobre `removeFromDesignQueue` ya existente, ahora habilitado para jugador), `createWinClaim`, `fetchWinClaims`, `resolveWinClaim`. En `DesignItem.tsx`: dentro de "Ver pendientes", si el jugador (no admin) tiene una cuenta propia en la lista de pendientes, mostrar un botón "Unirme a la cola de turnos" junto a esa fila; dentro de "Ver cola de turnos", si el jugador tiene una cuenta propia ya en la cola, mostrar "Salir de la cola" (con `ConfirmDialog`, no es destructivo per se pero sí saca al jugador de su turno); un botón "Reportar que gané" junto a cada cuenta propia pendiente, que llama `createWinClaim` y muestra un `Alert` de confirmación ("Tu reporte quedó pendiente de aprobación"). Para admins: nueva sub-sección "Reclamos pendientes" dentro de la cola/ganadores (mismo patrón de toggle `useState`/`useQuery`) listando `fetchWinClaims`, con botones "Aprobar"/"Rechazar" (rechazar abre un `ConfirmDialog` o input para `motivoRechazo`).
- **Verificación:** como jugador con una cuenta pendiente de un diseño, unirse a la cola, verse a sí mismo en "Ver cola de turnos" con la opción de salir, reportar que ganó y ver el mensaje de "pendiente de aprobación"; como admin, ver el reclamo en "Reclamos pendientes", aprobarlo y confirmar que la cuenta pasa a "Ver ganadores"; como jugador, confirmar que no ve ningún control de cola/reclamos de otras cuentas que no sean propias.
- **Prueba unitaria:** tests nuevos en `DesignItem.test.tsx`: un jugador ve "Unirme a la cola" solo en sus propias cuentas pendientes y llama `joinDesignQueue` con el `shipId` correcto; un jugador puede reportar una victoria y ve el mensaje de confirmación; un admin ve la lista de reclamos pendientes y puede aprobar/rechazar; un jugador no ve la sección de reclamos ni controles sobre cuentas ajenas.

**Definición de hecho de la etapa:** un jugador puede sumarse o retirarse de la cola de turnos de un diseño usando sus propias cuentas, y puede reportar que ganó un diseño quedando pendiente de aprobación por un admin, sin poder marcarse a sí mismo como ganador directamente.

---

## Etapa 27 — Editar o eliminar un diseño ya creado de un evento

**Origen:** mejora agregada a `.docs/proximas-mejoras.md`. Hoy `POST /events/:id/designs` solo permite agregar diseños nuevos; no existe forma de corregir el nombre/imagen de un diseño ya creado ni de eliminarlo, a diferencia del evento en sí, que ya es editable desde la Etapa 24.

#### [27.1] Backend: editar y eliminar un diseño
- **Estado:** [x] Completada
- **Descripción:** en `designs.service.ts`, agregar `update(id, input: { nombre?: string; imagenUrl?: string })` (admin) que valida que el diseño exista y actualiza los campos provistos (mismo criterio de "reemplazo parcial" que `ships.service.ts#updateShip`, no como el reemplazo total de `events.service.ts#update`). Agregar `remove(id)` (admin) que, en una transacción, borra primero las filas de `DesignWinner` y `DesignQueueEntry` asociadas a ese diseño (dejan de tener sentido sin el diseño) y luego el diseño mismo — a diferencia de la eliminación de una cuenta (Etapa 28), acá sí tiene sentido el borrado en cascada porque ganadores/cola son datos que solo existen en función del diseño, no al revés. En `designs.controller.ts`, agregar `PATCH /designs/:id` (admin, mismo guard que `markWinners`) con soporte opcional de subida de imagen nueva (reutilizando `CloudinaryService.uploadImage`, mismo patrón que `createDesign` en `events.controller.ts`) y `DELETE /designs/:id` (admin).
- **Verificación:** con curl/Postman y JWT de admin: editar el nombre de un diseño existente y confirmar el cambio en `GET /events`; subir una imagen nueva y confirmar que `imagenUrl` se actualiza; eliminar un diseño que ya tiene ganadores y cola cargados, y confirmar que se borra todo (diseño, ganadores y cola) sin error de FK. Repetir con JWT de rol `JUGADOR` y confirmar 403 en ambos endpoints.
- **Prueba unitaria:** tests nuevos en `designs.service.spec.ts`: `update` actualiza nombre/imagen y rechaza si el diseño no existe; `remove` borra el diseño y sus filas de `DesignWinner`/`DesignQueueEntry` asociadas (mock de `$transaction`); `remove` rechaza si el diseño no existe.

#### [27.2] Frontend: editar y eliminar un diseño desde `DesignItem`
- **Estado:** [x] Completada
- **Descripción:** en `features/events/api.ts`, agregar `updateDesign(id, data)` y `deleteDesign(id)`. En `DesignItem.tsx`, agregar para admins un botón "Editar diseño" que reutiliza el mismo mini-formulario de nombre + imagen que `EventDesigns.tsx` usa para crear (nombre prellenado, imagen opcional para reemplazar la actual), y un botón "Eliminar diseño" con `ConfirmDialog` (`variant="danger"`, advirtiendo explícitamente que también se borran sus ganadores y su cola de turnos si los tuviera). Invalidar `['events']` tras ambas mutaciones (mismo patrón que `createDesign`).
- **Verificación:** como admin, editar el nombre de un diseño existente y confirmar que se refleja en la lista; eliminar un diseño con ganadores/cola cargados y confirmar el mensaje de advertencia antes de confirmar, y que desaparece de la lista después. Como jugador, confirmar que no ve ningún botón de editar/eliminar diseño.
- **Prueba unitaria:** tests nuevos en `DesignItem.test.tsx`: un admin puede editar el nombre de un diseño y se llama `updateDesign` con el valor esperado; un admin puede eliminar un diseño confirmando el diálogo y se llama `deleteDesign`; un jugador no ve ninguno de los dos botones.

**Definición de hecho de la etapa:** un administrador puede corregir el nombre/imagen de un diseño ya creado o eliminarlo por completo (incluyendo sus ganadores y cola asociados), sin tener que recrear el evento entero.

---

## Etapa 28 — Jugador puede corregir o eliminar una cuenta (barco) declarada por error

**Origen:** mejora agregada a `.docs/proximas-mejoras.md`. Hoy declarar una cuenta (`POST /ships`) es autogestionado, pero corregirla (`PATCH /ships/:id`) o eliminarla depende siempre de un admin. Es más relevante ahora que cada cuenta gana diseños de forma independiente (Etapa 23): un barco mal cargado (ID de cuenta o nombre con typo) puede quedar "atado" a esa cuenta para siempre si nadie lo corrige. La usuaria pidió explícitamente que, si la cuenta ya tiene registros asociados (ganó algún diseño o está en alguna cola de turnos), no se pueda eliminar, y que al jugador se le muestre un mensaje indicando que se comunique con un administrador.

#### [28.1] Backend: autogestión de la propia cuenta (editar nombre/ID, eliminar si no tiene registros asociados)
- **Estado:** [x] Completada
- **Descripción:** en `ships.service.ts`, agregar `updateMine(userId, shipId, data: { idCuenta?: string; nombre?: string })` que verifica que el barco pertenezca a `userId` (404/403 si no) y reutiliza las mismas validaciones de `updateShip` (unicidad de `idCuenta`, no vacíos) pero **sin** permitir tocar `nivelMapa`/`fullCanones`/`fullMastiles`/`fullCubiertasOro`/`fullCubiertasPerlas` (esos campos siguen siendo admin-only vía el endpoint existente). Agregar `removeMine(userId, shipId)`: verifica propiedad, y antes de borrar consulta si existe algún `DesignWinner` o `DesignQueueEntry` con ese `shipId` — si existe alguno, lanzar `BadRequestException('Esta cuenta ya tiene registros asociados a un diseño. Comunicate con un administrador para eliminarla.')` en vez de intentar el `delete` (evita depender de que el error de FK de Postgres llegue crudo al frontend). Si no tiene registros asociados, elimina el barco. En `ships.controller.ts`, agregar `PATCH /ships/:id/mine` y `DELETE /ships/:id/mine` (`JwtAuthGuard` únicamente, sin `ApprovedGuard` ni `RolesGuard` — igual que `POST /ships`, ya que un jugador `PENDIENTE` también debería poder corregir un dato mal cargado antes de ser aprobado).
- **Verificación:** con JWT de un jugador, corregir el nombre de una de sus cuentas (`PATCH /ships/:id/mine`) y confirmar el cambio en `GET /ships/me`; intentar editar el `nivelMapa` por esa vía y confirmar que el campo se ignora (no es parte del DTO); eliminar una cuenta sin registros asociados y confirmar que desaparece; intentar eliminar una cuenta que ya ganó un diseño (o está en una cola) y confirmar el mensaje de error indicado, sin que se borre. Intentar editar/eliminar la cuenta de **otro** jugador por esta vía y confirmar 403/404.
- **Prueba unitaria:** tests nuevos en `ships.service.spec.ts`: `updateMine` actualiza nombre/idCuenta y rechaza si el barco no pertenece al usuario; `removeMine` borra el barco si no tiene `DesignWinner`/`DesignQueueEntry` asociados; `removeMine` rechaza con el mensaje esperado si tiene al menos uno de los dos; `removeMine` rechaza si el barco no pertenece al usuario.

#### [28.2] Frontend: editar/eliminar la propia cuenta desde "Mis barcos"
- **Estado:** [x] Completada
- **Descripción:** en `features/ships/api.ts`, agregar `updateMyShip(id, data)` y `deleteMyShip(id)`. En `DeclareShipsPage.tsx`, cada tarjeta de `misBarcos` gana un botón "Editar" (formulario inline con nombre/ID de cuenta, mismo patrón de validación zod que el formulario de declarar) y un botón "Eliminar" con `ConfirmDialog`. Si `deleteMyShip` responde con el error de "registros asociados", mostrarlo con `<Alert variant="error">` (el mensaje del backend ya está redactado para el jugador, se muestra tal cual) en vez de un mensaje genérico.
- **Verificación:** como jugador, editar el nombre de una cuenta propia sin registros asociados y confirmar el cambio; eliminarla y confirmar que desaparece de "Mis barcos"; intentar eliminar una cuenta que ya ganó un diseño y confirmar que se ve el mensaje "comunicate con un administrador" en vez de que la cuenta se borre.
- **Prueba unitaria:** tests nuevos en `DeclareShipsPage.test.tsx`: editar una cuenta llama `updateMyShip` con los datos esperados; eliminar una cuenta sin registros asociados llama `deleteMyShip` y la quita de la lista; si `deleteMyShip` rechaza con el mensaje de "registros asociados", se muestra ese mensaje en un `Alert` de error.

**Definición de hecho de la etapa:** un jugador puede corregir el nombre/ID de cuenta de un barco propio o eliminarlo sin depender de un admin, salvo que ya tenga un diseño ganado o esté en una cola de turnos — en ese caso se le indica explícitamente que debe comunicarse con un administrador, sin exponer ningún error técnico crudo.

---

## Etapa 29 — Completar el rollout del sistema de botones/alertas a las pantallas restantes

**Origen:** mejora agregada a `.docs/proximas-mejoras.md`. La Etapa 25 introdujo el sistema de botones (`.btn-primary`/`.btn-secondary`/`.btn-danger`/`.btn-ghost`) y el componente `Alert`, pero solo se aplicó a las pantallas representativas de cada variante (`ConfirmDialog`, `PlayersPage`, `EventsPage`/`EventDesigns`/`EventEditForm`, `DesignItem`, `ReturnRowForm`) y se migraron los 13 usos de texto plano de éxito/error que existían en ese momento. Quedan pantallas con botones nativos/estilos locales sin las clases nuevas: `FinesPage`, `DonationsPage` (`AdminDonationForm`/`RequestDonationForm`), `DonationRulesPage`, `EnemiesPage`, `PendingUsersPage`, `MyDonationsPage`, entre otras.

#### [29.1] Aplicar `.btn-*` a los botones restantes del sistema
- **Estado:** [x] Completada
- **Descripción:** revisar cada pantalla listada arriba (y cualquier otra que quede con botones sin clase, buscando `<button` sin `className` o con estilos de botón definidos en su propio `*.module.scss`) y aplicar la variante correspondiente (`.btn-primary` para el submit principal del formulario, `.btn-secondary`/`.btn-ghost` para acciones secundarias/toggles, `.btn-danger` ya cubierto indirectamente por `ConfirmDialog` en la mayoría de los casos). Eliminar las reglas de botón locales de cada `*.module.scss` que la clase global ya reemplaza, siguiendo el mismo criterio aplicado en la Etapa 25.
- **Verificación:** visualmente, en modo oscuro y claro, confirmar que todos los botones de las pantallas listadas muestran los mismos estados (hover/focus-visible/active/disabled) que las pantallas ya migradas en la Etapa 25, sin ninguna regresión de layout.
- **Prueba unitaria:** no aplica prueba automatizada de CSS puro (mismo criterio que `[25.1]`); correr la suite completa de frontend tras el cambio para confirmar que ningún test existente se rompe por los `className` nuevos.

**Definición de hecho de la etapa:** todos los botones del sitio, sin excepción, usan las clases `.btn-*` del sistema definido en la Etapa 25 — no quedan botones con estilos de hover/focus/disabled definidos de forma local y potencialmente inconsistente.

---

## Etapa 30 — Favicon y logo con identidad visual pirata

**Origen:** mejora agregada a `.docs/proximas-mejoras.md`, para completar el rediseño visual (Etapa 25) más allá de paleta/botones/alertas — hoy el sitio usa el favicon por defecto de Vite y no tiene ningún logo, solo el texto "Clanes".

#### [30.1] Favicon con temática pirata
- **Estado:** [x] Completada
- **Descripción:** diseñar un favicon simple (SVG, sin depender de un ícono de terceros) con motivo pirata coherente con la paleta ya definida (ej. una calavera/timón/ancla estilizada en `--color-accent` sobre `--color-bg`), reemplazando `frontend/public/favicon.svg` (o el que corresponda) y el `<link rel="icon">` de `index.html` si el nombre de archivo cambia.
- **Verificación:** visualmente, confirmar que la pestaña del navegador muestra el nuevo ícono en vez del de Vite por defecto, en la pestaña normal y en marcadores/favoritos.
- **Prueba unitaria:** no aplica (asset estático sin lógica).

#### [30.2] Logo en el layout autenticado
- **Estado:** [x] Completada
- **Descripción:** agregar un logo simple (mismo estilo/paleta que el favicon, puede ser el mismo SVG o una variante con el texto "Clanes" integrado) en `Sidebar.tsx`, reemplazando o acompañando el texto plano actual, manteniendo la responsividad ya existente del sidebar (mobile/tablet/desktop).
- **Verificación:** visualmente, en mobile y desktop, confirmar que el logo se ve bien en ambos modos de tema (oscuro/claro) y no rompe el layout del sidebar en ningún breakpoint.
- **Prueba unitaria:** si el logo se implementa como componente con lógica (ej. distinto asset por tema), agregar un test de que renderiza; si es solo una imagen estática sin lógica condicional, no aplica prueba automatizada.

**Definición de hecho de la etapa:** el sitio tiene una identidad visual propia (favicon + logo) coherente con la paleta pirata ya definida, en vez de usar los valores por defecto de la plantilla de Vite.

---

## Etapa 31 — Gestión de permisos: rol de super administrador y permisos configurables por base de datos

**Origen:** pedido explícito de la usuaria. Hoy el sistema solo tiene dos roles fijos (`ADMIN`/`JUGADOR`, enum `Role` de Prisma) y el control de acceso está *hardcodeado* en cada controller vía `@Roles(Role.ADMIN)` + `RolesGuard` — cambiar quién puede hacer qué requiere tocar código y redeployar. La usuaria pidió dos cosas relacionadas pero distintas: (1) un rol de **super administrador**, por encima del admin actual, que pueda modificar el rol de cualquier usuario (incluidos otros admins); (2) que las vistas/funcionalidades del sistema se controlen **desde la base de datos** (qué rol puede hacer qué acción), no solo desde el código, para poder activar/restringir accesos sin tocar el backend.

**Diseño propuesto** (evaluado y elegido sobre las alternativas):

- **Jerarquía de roles, no un cuarto valor plano sin relación:** se agrega `SUPER_ADMIN` al enum `Role` (`SUPER_ADMIN`, `ADMIN`, `JUGADOR`), y `RolesGuard` pasa a tratar `SUPER_ADMIN` como superset de `ADMIN` — es decir, todo endpoint que hoy exige `@Roles(Role.ADMIN)` debe seguir funcionando sin cambios para un `SUPER_ADMIN`, no solo para `ADMIN` exacto. Sin este cambio, ascender a alguien a super admin lo dejaría *afuera* de todas las pantallas de admin actuales (`RolesGuard` hoy hace `requiredRoles.includes(user.rol)`, comparación exacta).
- **Catálogo de permisos en base de datos, no una tabla de "todo o nada":** se modela un catálogo `Permission` (una fila por acción/vista controlable, ej. `donations.approve`, `enemies.delete`, `events.create`, con una clave estable tipo `modulo.accion` + etiqueta legible) y una tabla puente `RolePermission` (`role` + `permissionId`) que define qué roles tienen habilitada cada acción **hoy**. Un `SUPER_ADMIN` gestiona esta tabla desde una pantalla nueva; los cambios se reflejan sin redeploy. Se descarta un modelo de "permiso por usuario individual" (demasiado granular para el tamaño de este clan) a favor de "permiso por rol", consistente con el resto del sistema.
- **Adopción incremental, no un big-bang de todos los endpoints a la vez:** migrar los ~15 controllers existentes de `@Roles(Role.ADMIN)` hardcodeado a permisos de base de datos de una sola vez es una superficie de riesgo grande (cualquier error deja un endpoint sin protección). Se arma la infraestructura completa primero (modelo, guard, decorator, pantalla de gestión) sembrada con datos que **reproducen el comportamiento actual exacto** (todo lo que hoy es admin-only sigue siendo admin-only el día 1), y se migra un primer lote de endpoints representativos como prueba de concepto; el resto de los controllers quedan documentados explícitamente como pendientes de migrar en una tarea de seguimiento, para no bloquear el resto del plan por esta única etapa.
- **Bootstrap del primer super administrador:** no hay forma de que un usuario se autoasigne `SUPER_ADMIN` desde la UI (sería un agujero de seguridad). La migración de datos de `[31.1]` promueve automáticamente al usuario `ADMIN` más antiguo (`estado: 'APROBADO'`, menor `createdAt`) a `SUPER_ADMIN`, para que el sistema nunca quede sin ningún super admin tras aplicar la migración. Se documenta explícitamente en la migración y en la verificación.
- **Salvaguarda:** no se puede degradar o eliminar al **último** `SUPER_ADMIN` restante (ni cambiándole el rol a sí mismo ni por acción de otro super admin), para que el sistema nunca quede sin nadie que pueda gestionar permisos.

#### [31.1] Backend: modelo de datos (rol jerárquico + catálogo de permisos) y migración con bootstrap
- **Estado:** [x] Hecho
- **Descripción:** en `schema.prisma`, agregar `SUPER_ADMIN` al enum `Role`. Nuevo modelo `Permission` (`id`, `clave` String único tipo `modulo.accion`, `etiqueta` String legible, `descripcion` String opcional, `createdAt`). Nuevo modelo `RolePermission` (`id`, `role` `Role`, `permissionId`, `@@unique([role, permissionId])`). Migración escrita a mano (mismo criterio ya usado en sesiones anteriores para cambios que no son puramente aditivos): agrega el valor al enum, crea las tablas nuevas, y en el mismo script de migración (o un script de seed ejecutado inmediatamente después, documentado paso a paso) inserta el catálogo inicial de `Permission` reflejando 1:1 los `@Roles(Role.ADMIN)` que ya existen hoy en el código (relevar todos los controllers con `grep -rn "@Roles(Role.ADMIN)"` antes de escribir el catálogo, para no omitir ninguno), crea las filas de `RolePermission` correspondientes para `ADMIN` (y ninguna para `JUGADOR`, replicando el estado actual), y promueve al usuario `ADMIN` `APROBADO` más antiguo a `SUPER_ADMIN`. Modificar `RolesGuard` (`backend/src/auth/guards/roles.guard.ts`) para que `SUPER_ADMIN` satisfaga cualquier `@Roles(...)` que incluya `Role.ADMIN`, sin tocar el comportamiento para `ADMIN`/`JUGADOR` exactos.
- **Verificación:** aplicar la migración sobre una copia de la base local con los admins ya existentes y confirmar que exactamente uno queda `SUPER_ADMIN` (el más antiguo) y el resto sigue `ADMIN`. Con un JWT del usuario recién promovido a `SUPER_ADMIN`, golpear cualquier endpoint existente que hoy exige `@Roles(Role.ADMIN)` (ej. `POST /events`) y confirmar 200/201, no 403 — es la prueba de que la jerarquía funciona. Confirmar que un jugador común sigue recibiendo 403 en esos mismos endpoints.
- **Prueba unitaria:** tests nuevos en `roles.guard.spec.ts` (crear si no existe): un usuario `SUPER_ADMIN` pasa un guard que exige `Role.ADMIN`; un usuario `ADMIN` sigue pasando un guard que exige `Role.ADMIN`; un usuario `JUGADOR` sigue rechazado; un guard que exige explícitamente `Role.SUPER_ADMIN` rechaza a un `ADMIN` normal (para endpoints que deben ser *exclusivos* del super admin, no solo "admin o superior").

#### [31.2] Backend: cambiar el rol de un usuario + CRUD de permisos por rol
- **Estado:** [x] Hecho
- **Descripción:** en `users.service.ts`, agregar `updateRole(id, nuevoRol: Role)` (super-admin only): valida que el usuario exista, y si el cambio implica que el usuario afectado sea el **último** `SUPER_ADMIN` y `nuevoRol` no sea `SUPER_ADMIN`, rechaza con `BadRequestException` explícito ("Debe existir al menos un super administrador."). En `users.controller.ts`, agregar `PATCH /users/:id/rol` (guard exclusivo de `Role.SUPER_ADMIN`, no basta con `ADMIN`) con body `{ rol: Role }`. Nuevo módulo `permissions` (`permissions.service.ts`/`.controller.ts`/`.module.ts`, mismo patrón que el resto de módulos): `findAll()` devuelve el catálogo completo de `Permission` con las filas de `RolePermission` asociadas (qué roles la tienen habilitada hoy); `setRolePermission(permissionId, role, habilitado: boolean)` crea o borra la fila de `RolePermission` correspondiente. Endpoints `GET /permissions` y `PATCH /permissions/:id/roles` (ambos exclusivos de `Role.SUPER_ADMIN`). Nuevo decorator `@RequiresPermission('clave.permiso')` + `PermissionGuard` que consulta `RolePermission` por el rol del usuario autenticado (con `SUPER_ADMIN` bypaseando siempre, igual que con `@Roles`) — infraestructura lista para que futuros endpoints (y una futura tarea de migración del resto de los controllers) la usen en vez de `@Roles(Role.ADMIN)` fijo.
- **Verificación:** con JWT de super admin, cambiar el rol de un jugador a `ADMIN` y confirmar que después puede acceder a un endpoint admin-only; intentar degradar al único `SUPER_ADMIN` existente a `ADMIN` y confirmar el rechazo explícito; con dos super admins, degradar a uno de los dos y confirmar que sí se permite. Con JWT de un `ADMIN` normal (no super), intentar `PATCH /users/:id/rol` y confirmar 403 (acción exclusiva del super admin). Alternar el estado de un permiso en `RolePermission` vía `PATCH /permissions/:id/roles` y confirmar en `GET /permissions` que el cambio se refleja.
- **Prueba unitaria:** tests nuevos en `users.service.spec.ts` (`updateRole` cambia el rol; rechaza degradar al último super admin; permite degradar si hay más de uno) y en un nuevo `permissions.service.spec.ts` (`findAll` arma la estructura esperada; `setRolePermission` crea/borra filas de `RolePermission` según `habilitado`).

#### [31.3] Frontend: pantalla de gestión de permisos + cambio de rol de usuario
- **Estado:** [x] Hecho
- **Descripción:** nueva pantalla `PermissionsPage.tsx` (ruta nueva, ej. `/permisos`, visible en el `Sidebar` **solo** para `SUPER_ADMIN`) mostrando el catálogo de permisos como tabla (sobre el `DataTable` común, con una columna por rol relevante — `ADMIN`, `JUGADOR` — renderizando un checkbox por celda que llama a `PATCH /permissions/:id/roles` al cambiar). Nueva pantalla o sección (ej. dentro de `PlayersPage.tsx`, columna nueva "Rol" visible solo para `SUPER_ADMIN`) con un `<select>` para reasignar el rol de cada usuario (`ADMIN`/`JUGADOR`/`SUPER_ADMIN`), con `ConfirmDialog` antes de aplicar el cambio (acción sensible) y mostrando el error del backend tal cual (vía `Alert`) si se intenta degradar al último super admin. `useCurrentUser` pasa a exponer si el usuario es `SUPER_ADMIN` (no solo `isAdmin`) para condicionar estos controles.
- **Verificación:** como super admin, ver la pantalla de permisos, desmarcar un permiso para `ADMIN` y confirmar (con otro usuario admin) que ese endpoint ahora rechaza con 403; cambiar el rol de un jugador a admin desde `PlayersPage` y confirmar que gana acceso a las pantallas de admin. Como admin normal (no super), confirmar que no ve la pantalla de permisos ni el control de cambio de rol.
- **Prueba unitaria:** tests nuevos en `PermissionsPage.test.tsx` (renderiza el catálogo, togglear un checkbox llama al endpoint esperado) y en `PlayersPage.test.tsx` (un super admin ve el selector de rol y puede cambiarlo; un admin normal no lo ve; intentar degradar al último super admin muestra el error del backend en un `Alert`).

#### [31.4] Migrar un primer lote de endpoints sensibles a permisos de base de datos (resto queda documentado como pendiente)
- **Estado:** [x] Hecho
- **Descripción:** reemplazar `@Roles(Role.ADMIN)` por `@RequiresPermission('clave.correspondiente')` en un primer lote representativo y de alto impacto (ej. aprobar/rechazar donaciones, aprobar/rechazar ingresos, crear/editar eventos y diseños — a definir el lote exacto al implementar, priorizando las acciones que la usuaria mencionó con más frecuencia en esta sesión). Documentar explícitamente en `tareas_realizadas.md`/comentario en el código qué controllers **no** se migraron todavía (siguen en `@Roles(Role.ADMIN)` hardcodeado) para que quede como trabajo de seguimiento claro, no como un olvido.
- **Verificación:** con el lote migrado, repetir el flujo de `[31.3]` (desmarcar un permiso migrado y confirmar que se bloquea en vivo) sobre al menos 3 endpoints distintos de módulos distintos.
- **Prueba unitaria:** actualizar los tests de los services migrados si el guard aplicado cambia de forma observable (la mayoría de los tests de service no deberían verse afectados, ya que el guard actúa a nivel de controller/HTTP, no de lógica de negocio).

**Definición de hecho de la etapa:** existe un rol de super administrador que puede modificar el rol de cualquier usuario (con la salvaguarda de nunca dejar el sistema sin ningún super admin), y existe una pantalla donde un super admin puede activar/restringir qué rol tiene acceso a un primer lote de acciones del sistema sin necesidad de tocar código ni redeployar — con el resto de los endpoints existentes documentados explícitamente como pendientes de la misma migración.

---

## Etapa 32 — Donaciones, multas y retornos por cuenta declarada, no por jugador

**Origen:** pedido explícito de la usuaria. En el selector de barcos del formulario de donaciones (`AdminDonationForm.tsx`) no aparecen todos los jugadores. Investigado: es el **mismo bug de fondo que la Etapa 23** (diseños), pero sin corregir en el subsistema de donaciones/multas/retornos. `Donation` y `Retorno` están modelados por `userId` (no `shipId`), y como un jugador puede declarar más de un barco (`Ship`) desde la Etapa 2, todo el subsistema colapsa silenciosamente las cuentas de un mismo jugador en una sola:
- El selector de `AdminDonationForm.tsx` y `FinesPage.tsx` dedupe por `userId` con un `Map` — si un jugador tiene 2 barcos, el segundo directamente no aparece en la lista.
- `donations.service.ts` (`findAll`/`findPending`) muestra siempre el **primer barco declarado** del jugador como "barco" de la donación (`user.ships[0]?.nombre`), sin importar a cuál de sus cuentas corresponde realmente.
- `donation-rules.service.ts#findJugadoresQueCumplen` evalúa la condición de nivel usando el **nivel más alto entre todos los barcos del jugador** y genera **una sola donación obligatoria por jugador**, aunque tenga 2 barcos que califiquen de forma independiente.
- `returns.service.ts#findSummary` agrupa donaciones y retornos por `userId`, mezclando en un solo "restante" el dinero de todas las cuentas del jugador y mostrando el nombre de una sola (arbitraria) como etiqueta — con dos barcos de historiales distintos, el número de "restante" queda mal calculado para cualquiera de los dos.
- `fines.service.ts` asigna multas por `userId` (`paraTodos`/`userIds`), con el mismo problema.

**Diseño propuesto** (evaluado y elegido sobre las alternativas, apoyado en el precedente ya validado de la Etapa 23):

- **`Ship` es la unidad correcta, no `User`** — mismo criterio ya aplicado en la Etapa 23 para `DesignWinner`/`DesignQueueEntry`: cada cuenta declarada juega, dona y recibe multas de forma independiente en el juego real: no tiene sentido de dominio mezclar el dinero de dos cuentas de la misma persona en un solo pozo.
- **Migración en el mismo patrón exacto que la Etapa 23**, aplicada a `Donation` y `Retorno`: agregar `shipId` (nullable), backfill al barco más antiguo del jugador (`ORDER BY createdAt ASC LIMIT 1`), eliminar filas huérfanas si el jugador no tiene ningún barco (caso borde ya manejado igual en la Etapa 23), volver `shipId` `NOT NULL`, borrar la columna `userId` y su FK, agregar la FK nueva a `Ship`. Se reutiliza el mismo tipo de migración escrita a mano (no hay problema de enum aquí, a diferencia de la Etapa 31 — esta migración sí puede ir en un solo paso).
- **`donation-rules.service.ts` pasa a evaluar y generar por barco, no por jugador:** cada `Ship` se evalúa contra su propio `nivelMapa` (ya no el máximo entre todos los barcos del jugador), y se genera una donación obligatoria por cada barco que cumpla la condición — si un jugador tiene 2 barcos que califican, recibe 2 solicitudes, una por cuenta. Es un cambio de comportamiento real respecto a hoy, documentado a propósito.
- **`fines.service.ts` pasa de `userIds` a `shipIds`:** "asignar a todos" pasa a significar todos los barcos de jugadores aprobados (no todos los jugadores); la selección específica también es por barco. Como las multas reutilizan el modelo `Donation` (`tipo: 'MULTA'`), el cambio de `Donation` a `shipId` alcanza para que esto funcione, solo cambia el input del endpoint.
- **`returns.service.ts#findSummary` agrupa por `shipId`:** cada barco aparece como una fila propia en "Retornos", con su propio donado/retornado/restante — ya no se mezclan las cuentas de un mismo jugador.
- **Selectores del frontend dejan de dedupear por jugador:** `AdminDonationForm.tsx`, `FinesPage.tsx` y `ReturnsPage.tsx`/`ReturnRowForm.tsx` listan cada barco como una opción distinta (`shipId` como valor, etiqueta `"Nombre del barco (ID de cuenta)"` para distinguir cuentas de un mismo jugador con nombres parecidos).
- **Autogestión del jugador (`RequestDonationForm.tsx`, `MyDonationsPage.tsx`) necesita un selector de barco si el jugador declaró más de uno:** hoy `RequestDonationForm` no pregunta para qué cuenta es la donación (asume la única cuenta del jugador); con el modelo por `shipId` pasa a ofrecer un `<select>` con los barcos propios del jugador (usando `GET /ships/me`, ya existente) cuando declaró más de uno, oculto si solo tiene uno (no agregar fricción al caso común). `MyDonationsPage` pasa a mostrar/agrupar el historial por barco.
- **Riesgo de producción, igual que en la Etapa 23:** esta es una migración con backfill sobre datos reales de dinero (donaciones/multas/retornos ya cargados) — no aplicar directo en Railway sin backup ni sin haberla corrido antes contra una copia de la base real.

#### [32.1] Backend: migrar `Donation` y `Retorno` de `userId` a `shipId`
- **Estado:** [x] Hecho
- **Descripción:** en `schema.prisma`, cambiar `Donation.userId`/`User` por `Donation.shipId`/`Ship`, y lo mismo en `Retorno`. Migración escrita a mano con el mismo patrón que `20260726062701_design_winner_queue_by_ship` (backfill al barco más antiguo del jugador, drop de la columna/FK vieja, alta de la nueva). Actualizar `donations.service.ts` (`createDirect`/`createRequest` reciben `shipId` en vez de `userId`; `findAll`/`findPending` consultan y muestran el barco real de la donación, ya no `user.ships[0]`; las notificaciones siguen yendo al usuario dueño del barco, vía `ship.userId`) y `returns.service.ts` (`create` recibe `shipId`).
- **Corrección post-implementación (detectada por la usuaria probando como jugador con 2 barcos):** tal como quedó implementada esta tarea, `findMe` (`GET /donations/me`) **no** expone el nombre del barco de cada donación — solo `findAll`/`findPending` (vistas de admin) lo hacen. Un jugador con 2 cuentas que sube evidencia o revisa su historial no tiene forma de saber a cuál de sus barcos corresponde cada donación pendiente. Falta corregir: ver la nota agregada en `[32.2]`.
- **Verificación:** aplicar la migración sobre una copia de la base local con donaciones/retornos reales y confirmar que cada fila quedó asociada al barco más antiguo del jugador correspondiente (ninguna huérfana). Crear una donación para cada uno de los 2 barcos de un mismo jugador y confirmar que `GET /donations`/`GET /donations/me` las distingue correctamente por nombre de barco.
- **Prueba unitaria:** actualizar `donations.service.spec.ts` y `returns.service.spec.ts` para el nuevo campo `shipId` (mismo criterio que se usó al actualizar `ships.service.spec.ts` en la Etapa 31 cuando se agregó `rolUsuario`).

#### [32.2] Backend: donaciones obligatorias y multas por barco, retornos agrupados por barco
- **Estado:** [x] Hecho
- **Descripción:** `donation-rules.service.ts#findJugadoresQueCumplen` (renombrar a algo como `findBarcosQueCumplen`) evalúa la condición contra el `nivelMapa` propio de cada `Ship` (ya no el máximo entre los barcos del jugador) y genera una `Donation` obligatoria por cada `shipId` que califique. `fines.service.ts` cambia `CreateFineInput.userIds` por `shipIds` (validando barcos de jugadores aprobados); `paraTodos` pasa a resolver todos los barcos de jugadores aprobados. `returns.service.ts#findSummary` agrupa por `shipId` en vez de `userId`, mostrando una fila por barco con su propio nombre real (ya no el primer barco del jugador). **Además** (corrección detectada al probar `[32.1]` como jugador con 2 barcos, ver nota arriba): `donations.service.ts#findMe` pasa a incluir también el nombre del barco (`ship.nombre`, y opcionalmente `idCuenta`) de cada donación — sin esto, generar una donación por barco calificado (en vez de una por jugador) sería **peor** para la usuaria: pasaría de ver 1 donación sin saber de qué barco es, a ver 2+ donaciones idénticas (mismo monto/motivo/fecha) sin ninguna forma de distinguir a cuál barco corresponde cada una.
- **Verificación:** crear una regla de donación obligatoria con una condición que califiquen ambos barcos de un mismo jugador y confirmar 2 solicitudes generadas (una por barco). Crear una multa "para todos" y confirmar que llega una por barco, no una por jugador. Ver el resumen de retornos con un jugador de 2 barcos con historiales de donación distintos y confirmar que cada barco muestra su propio "restante" correcto. Como jugador con 2 barcos que ambos califican para una regla, confirmar en `GET /donations/me` que las 2 donaciones generadas indican cada una su propio barco.
- **Prueba unitaria:** actualizar `donation-rules.service.spec.ts` (genera una donación por barco calificado, no por jugador) y `fines.service.spec.ts` (asigna por `shipIds`); nuevos casos en `returns.service.spec.ts` (dos barcos del mismo jugador con historiales distintos devuelven dos filas separadas y correctas) y en `donations.service.spec.ts` (`findMe` expone el nombre del barco de cada donación).

#### [32.3] Frontend: selectores por barco en donaciones/multas/retornos + autogestión del jugador
- **Estado:** [x] Hecho
- **Descripción:** **La mayor parte ya se hizo, adelantada como parte de `[32.1]`/`[32.2]`** (ver `tareas_realizadas.md`): `AdminDonationForm.tsx` (fix urgente fuera de orden) y `FinesPage.tsx` ya no dedupean por `userId` y listan cada barco (`shipId` como valor, etiqueta `"Nombre (ID de cuenta)"`); `ReturnsPage.tsx`/`ReturnRowForm.tsx` ya operan por `shipId`; `MyDonationsPage.tsx` ya tiene columna **"Barco"** en sus tres tablas. **Lo único que queda:** `RequestDonationForm.tsx` agrega un selector de barco (usando `GET /ships/me`) que solo se muestra si el jugador declaró más de una cuenta — sin esto, un jugador con 2+ cuentas no puede pedir una donación voluntaria (el backend ya rechaza sin `shipId` explícito cuando hay ambigüedad, pero no hay forma de enviarlo desde la UI).
- **Verificación:** como jugador con 2 barcos, solicitar una donación y confirmar que puede elegir para cuál cuenta es; como jugador con 1 solo barco, confirmar que no ve ningún selector adicional (sin fricción para el caso común).
- **Prueba unitaria:** nuevo caso en `RequestDonationForm.test.tsx` (el selector de barco aparece solo con 2+ barcos propios).

**Definición de hecho de la etapa:** un jugador con más de una cuenta declarada puede donar, recibir multas y ver sus retornos de forma independiente por cada barco — ningún selector del sistema colapsa sus cuentas en una sola, y el cálculo de "restante" en Retornos es correcto por cuenta, no una mezcla de todas las cuentas del jugador.

---

## Etapa 33 — Asociar retroactivamente una regla de donación obligatoria a un barco nuevo

**Origen:** pedido explícito de la usuaria. Hoy `donation-rules.service.ts#create()` evalúa y genera las donaciones obligatorias **una sola vez, en el momento en que se crea la regla** — contra los barcos que existen en ese instante. Si después se declara un barco nuevo (jugador nuevo, o un jugador existente que agrega una segunda cuenta), ese barco nunca queda evaluado contra las reglas ya creadas: no hay ningún mecanismo, automático ni manual, para que un barco nuevo "se ponga al día" con las obligaciones vigentes del clan.

**Diseño propuesto:**

- **Acción manual del admin, no evaluación automática al declarar un barco:** se descarta re-evaluar todas las reglas automáticamente cada vez que se crea un `Ship` (podría generar donaciones no deseadas sin que el admin las revise, y complica el flujo de aprobación de ingreso). En cambio, el admin elige explícitamente **qué regla** aplicarle a **qué barco**, desde la pantalla de reglas de donación — mismo nivel de control manual que ya tiene el resto del sistema de donaciones.
- **Depende del modelo por barco de la Etapa 32:** esta etapa asume que `[32.2]` ya está hecha (evaluación y generación de donaciones obligatorias por `shipId`, no por jugador) — aplicar retroactivamente una regla a "un jugador" no tiene sentido una vez que las reglas se evalúan por cuenta; tiene que ser "aplicar la regla a este barco puntual". Si se llega a esta etapa antes de terminar `[32.2]`, hay que terminar `[32.2]` primero.
- **Reutiliza la misma lógica de evaluación de la regla**, no una nueva: el endpoint nuevo llama a la misma función que evalúa la condición de nivel contra un barco (la que resulte de `[32.2]`), para que "aplicar retroactivamente" y "aplicar al crear la regla" nunca diverjan en su criterio.
- **Evita duplicados:** si ese barco ya tiene una donación generada por esa regla (`donationRuleId` + `shipId`), la acción se rechaza con un mensaje explícito en vez de generar una segunda donación por el mismo motivo.
- **No es obligatorio que el barco cumpla la condición hoy:** si el admin intenta asociar una regla a un barco que no cumple la condición de nivel, se rechaza explicando por qué (mismo criterio de validación que ya usa la regla al crearse).

#### [33.1] Backend: endpoint para aplicar una regla existente a un barco puntual
- **Estado:** [x] Hecho
- **Descripción:** en `donation-rules.service.ts`, nuevo método `aplicarReglaABarco(reglaId, shipId)`: valida que la regla exista, que el barco exista, que el barco no tenga ya una donación de esa regla, evalúa la condición de la regla contra el `nivelMapa` del barco y, si califica, crea la `Donation` `OBLIGATORIA`/`PENDIENTE` correspondiente (mismo criterio que `[32.2]`) y notifica al jugador dueño del barco. Nuevo endpoint `POST /donation-rules/:id/aplicar` (body `{ shipId }`), admin-only.
- **Verificación:** crear una regla, declarar un barco nuevo que califica, aplicarle la regla desde el endpoint y confirmar que se genera la donación pendiente. Intentar aplicar la misma regla dos veces al mismo barco y confirmar el rechazo por duplicado. Intentar aplicarla a un barco que no califica y confirmar el rechazo explicando la condición no cumplida.
- **Prueba unitaria:** casos nuevos en `donation-rules.service.spec.ts` (genera la donación si el barco califica; rechaza duplicados; rechaza si no califica; notifica al dueño del barco).

#### [33.2] Frontend: acción "Asociar a un barco" en la pantalla de reglas de donación
- **Estado:** [x] Hecho
- **Descripción:** en `DonationRulesPage.tsx`, cada fila de la tabla de reglas gana una acción (ej. botón "Asociar a un barco") que abre un selector de barcos (reutilizando `GET /players`, filtrando client-side los que ya tienen una donación de esa regla si el backend expone esa info, o dejando que el backend rechace el duplicado y mostrando el error tal cual) y llama a `POST /donation-rules/:id/aplicar`. Confirmación previa vía `ConfirmDialog` (genera una obligación de pago real).
- **Verificación:** como admin, declarar un barco nuevo, ir a Reglas de donación, asociarle una regla existente que califica, y confirmar que aparece la donación pendiente en "Donaciones". Intentar asociar una regla ya aplicada al mismo barco y confirmar que se ve el error del backend.
- **Prueba unitaria:** test nuevo en `DonationRulesPage.test.tsx` (la acción llama al endpoint con el `shipId` elegido; muestra el error del backend si el barco no califica o ya tiene la regla aplicada).

**Definición de hecho de la etapa:** un admin puede, desde la pantalla de reglas de donación, aplicar retroactivamente una regla ya existente a un barco declarado después de que la regla fue creada, sin tener que recrear la regla ni afectar a los barcos que ya fueron evaluados.

---

## Etapa 34 — Las donaciones obligatorias pendientes sin acción no deben aparecer en "Historial de donaciones" hasta que haya evidencia o resolución del admin

**Origen:** pedido explícito de la usuaria. Hoy, apenas se genera una donación `OBLIGATORIA` (por una regla, o por la Etapa 33), aparece inmediatamente en "Mi historial de donaciones" (`MyDonationsPage.tsx`, sección "Pendientes"), junto con las donaciones ya resueltas. La usuaria quiere que "Historial de donaciones" sea eso — un historial de donaciones en las que ya hubo algún movimiento — y no un lugar donde aparezcan obligaciones nuevas sin que el jugador haya hecho nada todavía. La acción sobre una donación obligatoria recién generada (subir evidencia) debe vivir en la pantalla de "Donaciones", no en el historial.

**Diseño propuesto:**

- **"Donaciones" (`/donaciones`) pasa a ser también donde el jugador ve y actúa sobre lo que le falta pagar:** hoy esa pantalla, para un jugador (no admin), solo muestra `RequestDonationForm` (para pedir una donación nueva) — no muestra las donaciones obligatorias/multas que ya le generó el clan y que están esperando que suba evidencia. Se agrega una sección "Pendientes de tu parte" (mismo listado que hoy vive en "Pendientes" de `MyDonationsPage`, con el mismo control de subir evidencia) **movida** a esta pantalla.
- **"Historial de donaciones" (`/mis-donaciones`) deja de mostrar donaciones `PENDIENTE` sin evidencia:** una donación aparece en el historial recién cuando pasa a tener `evidenciaUrl` cargada (el jugador ya actuó) o cuando su `estado` es `APROBADA`/`RECHAZADA` (el admin ya actuó, con o sin evidencia de por medio — por ejemplo, una multa que el admin aprueba directamente sin que el jugador suba nada). Es un filtro adicional sobre lo que ya devuelve `GET /donations/me`, no un cambio de qué devuelve ese endpoint (otras pantallas podrían necesitar el dato completo).
- **Sin cambios de backend necesarios en principio:** `GET /donations/me` ya devuelve `evidenciaUrl`/`estado`, suficiente para que el frontend filtre. Si en la implementación se decide que conviene un filtro en el backend (ej. un query param), evaluarlo en ese momento, pero no es un requisito de diseño.
- **La notificación existente (`OBLIGACION_GENERADA`) es la que avisa al jugador que tiene algo pendiente en "Donaciones"** — no hace falta un mecanismo nuevo de aviso, solo mover dónde vive la acción.

#### [34.1] Frontend: mover "pendientes de acción" de "Historial" a "Donaciones", y filtrar el historial
- **Estado:** [x] Hecho
- **Descripción:** extraer la tabla "Pendientes" de `MyDonationsPage.tsx` (con su control de subir evidencia, y con la columna "Barco" agregada en `[32.3]` — imprescindible acá también, para que un jugador con 2+ cuentas sepa para cuál barco está subiendo evidencia) a un componente reutilizable, montado ahora en `DonationsPage.tsx` para el rol jugador (junto a `RequestDonationForm`). `MyDonationsPage.tsx` filtra su listado para excluir donaciones `PENDIENTE` sin `evidenciaUrl` — solo muestra ahí las que ya tienen evidencia cargada (aunque sigan `PENDIENTE`, esperando revisión del admin) o que ya están `APROBADA`/`RECHAZADA`.
- **Verificación:** como jugador, generar (vía regla o multa) una donación obligatoria y confirmar que **no** aparece en "Mi historial de donaciones" pero sí en "Donaciones", con el control para subir evidencia. Subir la evidencia y confirmar que a partir de ahí sí aparece también en el historial (sección Pendientes, ya con la evidencia visible). Aprobarla como admin y confirmar que sigue apareciendo en el historial, ahora en "Ya aprobadas".
- **Prueba unitaria:** tests actualizados en `MyDonationsPage.test.tsx` (una donación `PENDIENTE` sin evidencia no aparece en ninguna sección; una `PENDIENTE` con evidencia sí aparece en "Pendientes") y nuevo caso en `DonationsPage.test.tsx`/el componente extraído (un jugador ve sus donaciones pendientes de acción y puede subir evidencia desde ahí).

**Definición de hecho de la etapa:** una donación obligatoria recién generada no aparece en "Mi historial de donaciones" hasta que el jugador subió evidencia o un administrador la aprobó/rechazó directamente; mientras tanto, el jugador la ve y puede actuar sobre ella desde "Donaciones".

---

## Etapa 35 — El selector "Asociar a un barco" solo debe listar barcos sin esa donación ya generada

**Origen:** pedido explícito de la usuaria, mejora sobre `[33.2]`. Hoy el selector de `AplicarReglaCell` (`DonationRulesPage.tsx`) lista **todos** los barcos del clan (`GET /players`), sin filtrar los que ya tienen una donación generada por esa regla — el backend (`[33.1]`) rechaza el duplicado con un `BadRequestException`, pero recién después de que el admin eligió el barco y confirmó. Además, un admin puede elegir por error un barco que ya tiene la solicitud pendiente sin ninguna pista visual de que ya la tiene.

**Diseño propuesto:**

- **El filtro se resuelve en el backend, no en el frontend:** `donation-rules.service.ts#findAllWithSummary()` ya hace un `groupBy` sobre `Donation` para contar generadas/aprobadas/pendientes por regla — se extiende esa misma consulta (agregando un `findMany` liviano con `select: { donationRuleId, shipId }`) para además devolver, por cada regla, el conjunto de `shipId` que ya tienen una donación generada por ella (`shipIdsAplicados: string[]`). Evita depender de que el frontend cruce dos listas por su cuenta y mantiene la fuente de verdad en un solo lugar (igual criterio que ya usa `aplicarReglaABarco` para detectar duplicados en `[33.1]`).
- **`DonationRuleSummary` (tipo compartido) gana el campo `shipIdsAplicados: string[]`.**
- **`AplicarReglaCell` filtra localmente:** en vez de recibir todos los `barcos`, recibe `barcos.filter(b => !regla.shipIdsAplicados.includes(b.id))`. Si no queda ningún barco elegible, el selector se reemplaza por un mensaje ("Todos los barcos ya tienen esta donación generada.") en vez de un `<select>` vacío.
- **No cambia el comportamiento de `[33.1]`:** el backend sigue rechazando duplicados si de alguna forma llega un `shipId` ya aplicado (defensa en profundidad, ej. si dos admins están asociando la misma regla en simultáneo) — este cambio es solo para que la UI no ofrezca esa opción en primer lugar.

#### [35.1] Backend: exponer qué barcos ya tienen la donación de cada regla
- **Estado:** [x] Hecho
- **Descripción:** en `donation-rules.service.ts#findAllWithSummary()`, agregar una consulta `this.prisma.donation.findMany({ where: { donationRuleId: { in: ruleIds } }, select: { donationRuleId: true, shipId: true } })` y agrupar por regla para devolver `shipIdsAplicados: string[]` en cada elemento del resultado.
- **Verificación:** crear una regla, aplicarla a un barco, y confirmar que `GET /donation-rules` devuelve ese `shipId` en `shipIdsAplicados` de esa regla y no de las demás.
- **Prueba unitaria:** caso nuevo en `donation-rules.service.spec.ts` (`findAllWithSummary` incluye `shipIdsAplicados` con los barcos correctos por regla, vacío si ninguno fue aplicado).

#### [35.2] Frontend: filtrar el selector de `AplicarReglaCell`
- **Estado:** [x] Hecho
- **Descripción:** `types/donationRule.ts#DonationRuleSummary` gana `shipIdsAplicados: string[]`. `DonationRulesPage.tsx` pasa a `AplicarReglaCell` solo los barcos sin esa donación ya generada; si no queda ninguno, muestra un mensaje en vez del selector.
- **Verificación:** como admin, aplicar una regla a un barco y confirmar que ese barco desaparece del selector para esa regla (pero sigue disponible para otras reglas). Si se aplica a todos los barcos del clan, confirmar que el selector se reemplaza por el mensaje.
- **Prueba unitaria:** casos nuevos en `DonationRulesPage.test.tsx` (un barco ya aplicado no aparece en el selector de esa regla; mensaje cuando no queda ningún barco elegible).

**Definición de hecho de la etapa:** el selector "Asociar a un barco" de cada regla nunca ofrece un barco que ya tiene esa donación generada — el admin no puede intentar un duplicado desde la UI.

---

## Etapa 36 — Sorteos del clan (azar, tickets y ranking) — [x] Hecho (9/9 sub-tareas completas)

**Origen:** pedido explícito de la usuaria: una funcionalidad para llevar a cabo sorteos entre los barcos del clan, con tres modalidades (azar, tickets, ranking), transparencia del avance, premios configurables, una ruleta animada con sonido para los sorteos al azar, integración con notificaciones/anuncios/inicio, y la posibilidad de invalidar un ganador ("tirar al agua") y volver a sortear ese premio.

**Decisiones de diseño ya conversadas con la usuaria (no volver a preguntar):**

- **Los sorteos son siempre por barco, no por jugador** — mismo criterio que ya rige donaciones/multas/retornos desde la Etapa 32. Un jugador con 2 barcos participa (y puede ganar) con cada uno de forma independiente.
- **"Asistencia a guerras" se diseña como enganche, no se implementa todavía:** hoy el sistema no tiene ningún registro de guerras ni asistencia. Los criterios de ticket/ranking que dependen de guerras quedan modelados (el enum los incluye) pero **bloqueados** en la UI ("Próximamente — requiere el módulo de guerras") hasta que exista esa funcionalidad, que es un desarrollo aparte fuera de esta etapa. Los criterios por donaciones (oro/perlas) sí quedan completos y funcionales desde el día uno.
- **Un sorteo por tickets puede combinar varias reglas** (ej. "150M oro = 1 ticket" + "50M perlas = 1 ticket"): cada barco acumula tickets de todas las reglas que cumpla, sumando al mismo pozo para ese sorteo.
- **Alcance grande, una sola etapa con muchas sub-tareas** (mismo patrón que la Etapa 32): se diseña todo el modelo ahora; cada sub-tarea se implementa y verifica de a una por turno, sin bloquear el resto del plan.
- **La ruleta solo aplica a AZAR y TICKETS** (con probabilidad ponderada por cantidad de tickets en este último caso); **RANKING no usa ruleta** — el resultado es determinístico (ordenar por la métrica elegida en el rango de fechas), el admin simplemente confirma la asignación de cada premio al puesto correspondiente del ranking.
- **"Tirar al agua" no borra el historial:** el ganador anulado queda registrado con estado `ANULADO` (transparencia — se puede ver que hubo un cambio) y se genera un nuevo sorteo/tirada para ese mismo premio.
- **El sorteo tiene un ciclo de vida explícito:** `BORRADOR` (el admin lo está armando, nadie más lo ve) → `PUBLICADO` (visible para todos, dispara notificación + anuncio + cuenta regresiva en Inicio) → `EN_CURSO` (el admin ya empezó a repartir premios, algunos con ganador y otros no) → `FINALIZADO` (todos los premios tienen un ganador válido).

**Modelo de datos propuesto** (a definir en detalle en `[36.1]`, resumen acá para que las sub-tareas siguientes no lo repitan):

- `Sorteo`: `id`, `titulo`, `descripcion` (reglas, texto libre del admin), `imagenUrl`, `tipo` (`AZAR`/`TICKETS`/`RANKING`), `estado` (`BORRADOR`/`PUBLICADO`/`EN_CURSO`/`FINALIZADO`), `fechaInicio` (cuándo el admin puede empezar a sortear), `incluirTodosLosBarcos` (bool, solo aplica a `AZAR`), `createdAt`/`updatedAt`.
- `SorteoParticipante`: `sorteoId`, `shipId` — lista explícita de barcos habilitados cuando `incluirTodosLosBarcos` es `false` (solo para `AZAR`; en `TICKETS`/`RANKING` la participación es implícita: cualquier barco con al menos 1 ticket, o cualquier barco con actividad en el rango de fechas del ranking).
- `SorteoPremio`: `id`, `sorteoId`, `nombre`, `descripcion`, `imagenUrl` opcional, `orden` (para elegir qué premio sortear primero).
- `SorteoReglaTicket`: `id`, `sorteoId`, `criterio` (`DONACION_ORO`/`DONACION_PERLAS`/`ASISTENCIA_GUERRA` — este último bloqueado en la UI por ahora), `montoPorTicket`, `fechaDesde`, `fechaHasta`. Solo aplica a `TICKETS`.
- `SorteoCriterioRanking`: `sorteoId`, `criterio` (`CANTIDAD_DONACIONES_ORO`/`CANTIDAD_DONACIONES_PERLAS`/`CANTIDAD_GUERRAS` — bloqueado), `fechaDesde`, `fechaHasta`. Solo aplica a `RANKING`.
- `SorteoGanador`: `id`, `sorteoId`, `premioId`, `shipId`, `fecha`, `estado` (`VALIDO`/`ANULADO`) — el historial completo de ganadores, incluyendo los anulados por "tirar al agua".

#### [36.1] Backend: modelo de datos y CRUD de sorteos en estado borrador
- **Estado:** [x] Hecho
- **Descripción:** agregados a `schema.prisma` los modelos `Sorteo`, `SorteoParticipante`, `SorteoPremio`, `SorteoReglaTicket`, `SorteoCriterioRanking`, `SorteoGanador` y los enums `SorteoTipo`, `SorteoEstado`, `TicketCriterio`, `RankingCriterio`, `GanadorEstado` (migración `20260728131806_add_sorteos`, puramente aditiva). Nuevo módulo `raffles` (`backend/src/raffles/`, endpoints bajo `/sorteos`) con `create`/`update`/`findOne`/`findAll`, admin-only (`JwtAuthGuard`+`ApprovedGuard`+`RolesGuard`+`@Roles(Role.ADMIN)`, mismo patrón que `donation-rules`). `update` solo permite editar mientras `estado === 'BORRADOR'`. Validación por tipo: `AZAR` exige `incluirTodosLosBarcos` o al menos un `participantesShipIds`; `TICKETS` exige al menos una `SorteoReglaTicket` (rechaza el criterio `ASISTENCIA_GUERRA`, bloqueado hasta que exista el módulo de guerras); `RANKING` exige un `criterioRanking` (rechaza `CANTIDAD_GUERRAS`, mismo bloqueo). Rangos de fecha (`fechaDesde`/`fechaHasta`) validados en reglas de ticket y criterio de ranking.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` exitoso y el backend local corriendo, se creó un sorteo real de cada tipo (`AZAR` con `incluirTodosLosBarcos`, `AZAR` con participantes explícitos, `TICKETS` con 2 reglas combinadas oro+perlas, `RANKING`) vía `curl` con un JWT de super admin real, confirmando `estado: 'BORRADOR'` en la respuesta. Se confirmó el rechazo (`400`) de `ASISTENCIA_GUERRA`/`CANTIDAD_GUERRAS` y de `RANKING` sin criterio. Se confirmó que un jugador (`JUGADOR`, no admin) recibe `403` en `GET /sorteos`. Datos de prueba borrados de la base al finalizar.
- **Prueba unitaria:** `raffles.service.spec.ts`, 15 tests — creación de cada tipo, rechazo de `AZAR` sin participantes, rechazo de `TICKETS`/`RANKING` sin su config obligatoria, rechazo de los criterios bloqueados, rechazo de rango de fechas inválido, rechazo de sorteo sin premios/título, `update` rechaza si el sorteo no está en `BORRADOR` o no existe.

#### [36.2] Backend: motor de cálculo de tickets y ranking (transparencia)
- **Estado:** [x] Hecho
- **Descripción:** `RafflesService#getParticipantes(sorteoId)` calcula el listado ordenado de participantes según el tipo: `AZAR` devuelve los barcos habilitados (todos los de usuarios aprobados si `incluirTodosLosBarcos`, o los de `SorteoParticipante` si no); `TICKETS` suma, por barco, los tickets de todas sus `SorteoReglaTicket` aplicables (`Math.floor(totalDonadoAprobado / montoPorTicket)` por regla, sumado al mismo pozo — solo aparecen barcos con ≥1 ticket, ordenados de mayor a menor); `RANKING` cuenta la cantidad de donaciones `APROBADA` de la moneda correspondiente al criterio en el rango de fechas configurado, ordenado de mayor a menor (solo barcos con valor > 0). Los criterios bloqueados (`ASISTENCIA_GUERRA`/`CANTIDAD_GUERRAS`) se ignoran en el cálculo como defensa en profundidad, aunque `[36.1]` ya los rechaza al crear el sorteo. Endpoint nuevo `GET /sorteos/:id/participantes` en `RafflesController`, con `@Roles(Role.JUGADOR, Role.ADMIN)` a nivel de método sobreescribiendo el `@Roles(Role.ADMIN)` de la clase (`Reflector.getAllAndOverride` prioriza el método, mismo patrón que `[31.2]`/`[31.4]`) — visible para cualquier usuario aprobado, no solo admin, es la transparencia pedida en el punto 5.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` exitoso y el backend local corriendo, se insertaron 2 donaciones `APROBADA` reales (oro y perlas) para un barco de prueba, se creó un sorteo `TICKETS` real con esas 2 reglas combinadas vía `curl` con JWT de super admin, y `GET /sorteos/:id/participantes` devolvió el barco con `tickets: 3` (2 de oro + 1 de perlas), confirmando la suma combinada. Se confirmó `200` al pedir ese mismo endpoint con un JWT de un jugador (`JUGADOR`, no admin) real, y `403` al pedir `GET /sorteos` (admin-only) con el mismo jugador — la transparencia funciona sin abrir el resto de la gestión. Datos de prueba borrados al finalizar.
- **Prueba unitaria:** `raffles.service.spec.ts`, 6 casos nuevos (21 en total) — `NotFoundException` si el sorteo no existe; `AZAR` con/sin `incluirTodosLosBarcos`; `TICKETS` suma tickets de reglas combinadas y descarta barcos sin tickets suficientes; `RANKING` ordena por cantidad de donaciones descendente; `RANKING` sin criterio configurado devuelve lista vacía.

#### [36.3] Backend: iniciar sorteo por azar/tickets (ruleta ponderada) y "tirar al agua"
- **Estado:** [x] Hecho
- **Descripción:** `RafflesService#sortear(sorteoId, premioId)` (endpoint `POST /sorteos/:id/premios/:premioId/sortear`, admin-only) valida que el sorteo exista, no sea `RANKING` (ese tipo usa `[36.4]`), esté `PUBLICADO`/`EN_CURSO`, que `fechaInicio` ya haya llegado, que el premio pertenezca al sorteo y que no tenga ya un `SorteoGanador` `VALIDO`; calcula las "chances" reutilizando `getParticipantes` de `[36.2]` (1 por barco en `AZAR`, cantidad de tickets en `TICKETS`), elige un ganador con selección aleatoria ponderada (`Math.random() * totalChances`, recorriendo candidatos por orden acumulado), crea el `SorteoGanador` `VALIDO` y recalcula el `estado` del sorteo (`FINALIZADO` si todos los premios ya tienen ganador vigente, `EN_CURSO` si no). `RafflesService#tirarAlAgua(sorteoId, premioId)` (endpoint `POST /sorteos/:id/premios/:premioId/tirar-al-agua`, admin-only) valida que el premio pertenezca al sorteo y tenga un ganador `VALIDO` vigente, lo marca `ANULADO` (sin borrarlo) y recalcula el `estado` del sorteo con la misma lógica (vuelve a `EN_CURSO` si el sorteo ya no tiene todos los premios cubiertos).
- **Verificación:** con `docker build --no-cache -f Dockerfile .` exitoso y el backend local corriendo, se creó un sorteo `AZAR` real (`incluirTodosLosBarcos`), se actualizó su `estado` a `PUBLICADO` a mano en la base (el endpoint de publicación es `[36.5]`, todavía pendiente) y se sorteó su único premio vía `curl` con JWT de super admin: el `SorteoGanador` quedó `VALIDO` y el sorteo pasó a `FINALIZADO` (era el único premio). Se confirmó `400` al re-sortear el mismo premio. "Tirar al agua" anuló el ganador (`estado: ANULADO`, sin borrarlo) y el sorteo volvió a `EN_CURSO`; se volvió a sortear el mismo premio con éxito (`201`, nuevo ganador `VALIDO`, sorteo `FINALIZADO` de nuevo). Confirmado con una consulta directa que quedaron los 2 registros de `SorteoGanador` (uno `ANULADO`, uno `VALIDO`) — historial completo preservado. Datos de prueba borrados al finalizar.
- **Prueba unitaria:** `raffles.service.spec.ts`, 16 casos nuevos (37 en total) — validaciones de `sortear` (sorteo inexistente, tipo `RANKING`, estado no publicado, fecha de inicio futura, premio inexistente, premio con ganador vigente, sin participantes habilitados), selección ponderada verificada mockeando `Math.random` (en `AZAR` con chances iguales y en `TICKETS` con chances proporcionales a los tickets, confirmando que un valor alto de `Math.random()` elige el candidato de menor chance cuando corresponde a su tramo), transición a `FINALIZADO`/`EN_CURSO` según queden o no premios sin ganador, y `tirarAlAgua` (premio inexistente/de otro sorteo, sin ganador vigente para anular, anula correctamente y recalcula el estado).

#### [36.4] Backend: iniciar sorteo por ranking (determinístico)
- **Estado:** [x] Hecho
- **Descripción:** `RafflesService#asignarPorRanking(sorteoId, premioId)` (endpoint `POST /sorteos/:id/premios/:premioId/asignar-por-ranking`, admin-only) valida sorteo existente, tipo `RANKING` (rechaza `AZAR`/`TICKETS`, esos usan `sortear`), `estado` `PUBLICADO`/`EN_CURSO`, `fechaInicio` alcanzada, premio perteneciente al sorteo sin ganador `VALIDO` vigente. Toma el listado ordenado de `[36.2]` (`getParticipantes`, rama `RANKING`) y asigna al **primer barco del ranking que todavía no tenga ningún `SorteoGanador` en este sorteo** (ni `VALIDO` ni `ANULADO`) — esta exclusión por historial completo, no solo por ganadores vigentes, es lo que hace que "tirar al agua" avance naturalmente al siguiente puesto del ranking en la próxima asignación, sin necesitar lógica especial en `tirarAlAgua` (se reutiliza tal cual el de `[36.3]`, genérico para los 3 tipos de sorteo).
- **Verificación:** con `docker build --no-cache -f Dockerfile .` exitoso y el backend local corriendo, se insertaron donaciones `APROBADA` reales para 3 barcos (5, 4 y 2 donaciones respectivamente) y se creó un sorteo `RANKING` real con 2 premios; se asignó el premio 1 al barco de mayor ranking y el premio 2 al segundo, confirmando el orden correcto vía `curl` con JWT de super admin. Se hizo "tirar al agua" sobre el premio 1 (anuló al primero) y se lo reasignó: el sistema saltó correctamente el barco recién anulado (ya tenía historial) y el segundo barco (ocupado por el premio 2), asignando el tercero — confirmando que "avanza al siguiente puesto" sin repetir barcos. Datos de prueba borrados al finalizar.
- **Prueba unitaria:** `raffles.service.spec.ts`, 9 casos nuevos (46 en total) — validaciones (sorteo inexistente, tipo distinto de `RANKING`, estado no publicado, fecha futura, premio inexistente, premio con ganador vigente), asignación correcta al primer puesto sin historial previo, exclusión de barcos con cualquier registro de historial en el sorteo (avanza al siguiente puesto), y rechazo cuando ya no quedan candidatos disponibles en el ranking.

#### [36.5] Backend: publicar sorteo — notificaciones y anuncio automático
- **Estado:** [x] Hecho
- **Descripción:** `RafflesService#publicar(sorteoId, autorId)` (endpoint `POST /sorteos/:id/publicar`, admin-only) valida que el sorteo exista y esté `BORRADOR` (rechaza si ya fue publicado). Calcula destinatarios: `AZAR` con `incluirTodosLosBarcos` y `TICKETS`/`RANKING` notifican a todos los jugadores aprobados (cualquiera puede llegar a calificar); `AZAR` con participantes explícitos solo notifica a los dueños de esos barcos (deduplicado por `userId`, un jugador con 2 barcos participantes recibe una sola notificación). Nuevo `NotificationType.SORTEO_PUBLICADO` (migración aditiva, `referenciaId` guarda el `sorteoId`). Se agrega `exports: [AnnouncementsService]` a `AnnouncementsModule` (no exportaba nada) para que `RafflesModule` lo importe junto con `NotificationsModule`. Crea automáticamente un `Announcement` (título + texto plano mencionando el sorteo) — se optó por no agregar un campo de link estructurado a `Announcement` todavía, ya que `[36.7]` (la pantalla a la que apuntaría) no existe aún; queda como texto simple por ahora.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` exitoso y el backend local corriendo, se creó un sorteo `AZAR` con `incluirTodosLosBarcos` y se publicó vía `curl` con JWT de super admin: `estado` pasó a `PUBLICADO`, se generaron notificaciones `SORTEO_PUBLICADO` para los 3 usuarios `APROBADO` reales de la base, y el `Announcement` se creó con el `autorId` correcto. Confirmado `400` al intentar republicar el mismo sorteo. Se creó un segundo sorteo `AZAR` con un solo barco participante explícito y se publicó: solo se generó 1 notificación, para el dueño de ese barco (no los 3 usuarios aprobados). Datos de prueba (notificaciones, anuncio, sorteos) borrados al finalizar.
- **Prueba unitaria:** `raffles.service.spec.ts`, 6 casos nuevos (52 en total) — sorteo inexistente, rechazo si no está en `BORRADOR`, `AZAR` con `incluirTodosLosBarcos` notifica a todos los aprobados, `AZAR` con participantes explícitos notifica solo a los dueños sin duplicar, `TICKETS` notifica a todos los aprobados, no falla si no hay destinatarios (igual publica el anuncio).

#### [36.6] Frontend: pantalla de administración — crear/editar sorteo
- **Estado:** [x] Hecho
- **Descripción:** nueva pantalla `/sorteos` (`RafflesPage.tsx`, admin-only vía `useCurrentUser`+`isAdminOrAbove`, mismo patrón que `DonationRulesPage`/`FinesPage`), agregada al `Sidebar` (solo `ADMIN_ITEMS`, ya que el listado de participantes para jugadores es `[36.7]`, todavía no existe). Formulario único (crear y editar) con `react-hook-form`+`zod`: título, descripción, imagen (URL de texto — no se construyó upload de archivo a Cloudinary para sorteos, ya que el backend de `[36.1]`-`[36.5]` nunca implementó un endpoint multipart para esta entidad, solo el campo `imagenUrl` como string), tipo, fecha de inicio, `premios` (`useFieldArray`, mismo patrón que `DeclareShipsPage`), y bloques condicionales por `tipo` (vía `watch('tipo')`, mismo patrón que `paraTodos` en `FinesPage`): `AZAR` (checkbox "incluir todos los barcos" + `Controller` con checkboxes de barcos si no), `TICKETS` (`useFieldArray` de reglas, criterio `ASISTENCIA_GUERRA` deshabilitado en el `<select>`), `RANKING` (criterio + rango de fechas, `CANTIDAD_GUERRAS` deshabilitado). Botón "Editar" en la tabla (solo para sorteos `BORRADOR`) precarga el formulario completo; botón "Publicar" (con `ConfirmDialog`) llama a `POST /sorteos/:id/publicar` de `[36.5]`.
- **Verificación:** `docker build --no-cache -f Dockerfile .` (frontend+backend) exitoso. Sin navegador headless disponible en este entorno, se verificó la forma exacta de los datos contra el backend real: se armó el payload tal cual lo construye `buildPayload()` del formulario (para `TICKETS` con una regla y para `AZAR` con participantes explícitos) y se envió por `curl` con JWT de admin real — ambos se crearon en `BORRADOR` con la forma exacta que espera el tipo `Sorteo` del frontend (incluyendo `montoPorTicket` serializado como string, como ya lo maneja `SorteoReglaTicket`). Se publicó uno de los sorteos de prueba y se confirmó el cambio a `PUBLICADO`. Datos de prueba borrados al finalizar.
- **Prueba unitaria:** `RafflesPage.test.tsx`, 10 casos — bloqueo a un jugador no admin; listado con tipo/estado traducidos; mensaje vacío; creación de un sorteo `AZAR` con `incluirTodosLosBarcos` por defecto; rechazo de `AZAR` sin participantes ni "incluir todos"; creación de un sorteo `TICKETS` con una regla; rechazo de `TICKETS` sin ninguna regla; edición de un sorteo en borrador (`updateSorteo`); publicación con confirmación (`ConfirmDialog` mockeado); sin acciones de editar/publicar para un sorteo ya publicado.

#### [36.7] Frontend: listado de participantes (transparencia)
- **Estado:** [x] Hecho
- **Descripción:** nueva pantalla `/sorteos/:id` (`RaffleDetailPage.tsx`), accesible para cualquier usuario aprobado (no admin-only) — muestra título, imagen, descripción/reglas, tipo y fecha de inicio del sorteo (`GET /sorteos/:id`), los premios con su ganador ya definido si existe o "Todavía sin definir" (`sorteo.ganadores`), y el listado ordenado de participantes según el tipo (`GET /sorteos/:id/participantes` de `[36.2]`: barcos para `AZAR`, barco+tickets para `TICKETS`, barco+valor para `RANKING`, ya ordenado por el backend). Ajuste de backend necesario: `RafflesService`'s `SORTEO_INCLUDE` no incluía `ganadores` — se agregó (`where: { estado: 'VALIDO' }, include: { ship: true }`), y el endpoint `GET /sorteos/:id` (antes admin-only) se abrió con `@Roles(Role.JUGADOR, Role.ADMIN)` a nivel de método, mismo patrón de override ya usado en `[36.2]`/`[31.2]`/`[31.4]`. `GET /sorteos` (listado admin, `findAll`) sigue admin-only sin cambios — un jugador llega a esta pantalla por un link directo al `id` (ej. desde "Ver participantes" en `RafflesPage.tsx`, o más adelante desde `[36.9]`), no por un listado propio.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` (frontend+backend) exitoso, se creó un sorteo real, se confirmó `GET /sorteos/:id` con `200` y `ganadores: []` para un JWT de jugador (no admin), y `403` en `GET /sorteos` (admin-only) con el mismo jugador. Se sorteó un premio y se confirmó que `ganadores[0].ship` trae `nombre`/`idCuenta` con la forma exacta que consume el frontend. Datos de prueba borrados al finalizar.
- **Prueba unitaria:** `RaffleDetailPage.test.tsx`, 6 casos — título/descripción/estado; ganador de un premio ya asignado vs. "Todavía sin definir" en el que falta; listado con tickets (`TICKETS`); listado con valor (`RANKING`); mensaje cuando no hay participantes; mensaje de error si falla la carga del sorteo.

#### [36.8] Frontend: la ruleta — animación, sonido, selección de premio y "tirar al agua"
- **Estado:** [x] Hecho
- **Descripción:** nueva pantalla `/sorteos/:id/sortear` (`RaffleDrawPage.tsx`, admin-only), accesible desde un botón "Sortear premios" en `RafflesPage.tsx` (visible para sorteos `PUBLICADO`/`EN_CURSO`). Componente `RouletteWheel.tsx` (segmentos vía CSS `conic-gradient`, tamaño proporcional al peso — 1 para `AZAR`, cantidad de tickets para `TICKETS`), con la lógica de cálculo (gradiente, ángulo de rotación final) extraída a `RouletteWheel.utils.ts` (mismo patrón que `EventCountdown`/`EventCountdown.utils.ts`) para que sea 100% testeable sin navegador. El ganador ya lo decide el backend (`POST .../sortear`); el frontend solo calcula la rotación visual para que el segmento correspondiente termine bajo el puntero. Sonido de giro **sintetizado con Web Audio API** (`lib/spinSound.ts`, oscilador con rampa de frecuencia) — no depende de ningún archivo de audio externo. Input de duración del giro (segundos), y al cumplirse esa duración se muestra un banner de celebración con el barco ganador y el premio. Para `RANKING`, en vez de ruleta se muestra un botón "Asignar premio" (llama a `[36.4]`) con la misma celebración, sin animación de giro (determinístico). "Tirar al agua" sobre un premio ya asignado, con `ConfirmDialog`.
- **Verificación:** `docker build --no-cache -f Dockerfile .` (frontend+backend) exitoso. Como esta sub-tarea no tocó el backend (los endpoints `sortear`/`tirarAlAgua`/`asignarPorRanking` ya se verificaron en vivo en `[36.3]`/`[36.4]`), se confirmó puntualmente que la respuesta cruda de esos tres endpoints (sin `ship` incluido) coincide con el tipo `SorteoGanadorRaw` que consume el frontend.
- **Prueba unitaria:** `RouletteWheel.utils.test.ts` (6 casos: gradiente proporcional al peso, repetición de paleta, rotación apuntando al punto medio del segmento ganador respetando el peso). `RaffleDrawPage.test.tsx` (7 casos, usando `vi.useFakeTimers({ shouldAdvanceTime: true })` para poder avanzar manualmente la duración del giro sin bloquear `findBy`/`waitFor`: bloqueo a un jugador no admin; premios pendientes con botón de girar; flujo completo de girar→sortear→celebración tras la duración configurada; error del backend mostrado si `sortear` falla; `RANKING` muestra "Asignar premio" sin ruleta y celebra al instante; "tirar al agua" sobre un premio asignado; mensaje cuando todos los premios ya tienen ganador). **La animación visual y el sonido en sí no son verificables con Vitest** (limitación de entorno ya documentada, sin navegador headless disponible) — cubiertos por revisión de código y la separación de la lógica pura en `RouletteWheel.utils.ts`.

#### [36.9] Frontend: integración en Inicio y Anuncios
- **Estado:** [x] Hecho
- **Descripción:** `HomePage.tsx` muestra el sorteo `PUBLICADO`/`EN_CURSO` más próximo (imagen, descripción y cuenta regresiva hasta `fechaInicio`) vía el nuevo componente `RaffleCountdown.tsx`, con la lógica de selección extraída a `RaffleCountdown.utils.ts` (mismo patrón que `EventCountdown`/`EventCountdown.utils.ts`) — reutiliza `formatRemaining` de `EventCountdown.utils.ts` en vez de duplicar el formateo de tiempo. Ajustes de backend necesarios: **(1)** nuevo endpoint `GET /sorteos/publicados` (`RafflesService#findPublicados`, `@Roles(Role.JUGADOR, Role.ADMIN)`, registrado *antes* de `GET /sorteos/:id` en el controller para que la ruta literal no quede tapada por la dinámica), ya que `findAll` (el listado completo) sigue siendo admin-only y no filtra por estado; **(2)** el anuncio automático de `[36.5]` ahora incluye un link funcional — se agregó `linkUrl String?` al modelo `Announcement` (migración aditiva) en vez de intentar parsear un link desde el texto plano del `contenido` (`AnnouncementsPage`/`HomePage.tsx` no tenían ningún renderizado de markdown/links, habría sido sobre-ingeniería), y `RafflesService#publicar` lo completa con `/sorteos/:id`. `HomePage.tsx` renderiza un link "Ver más" cuando el anuncio trae `linkUrl`.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` (frontend+backend) exitoso, se creó y publicó un sorteo real: `GET /sorteos/publicados` con un JWT de jugador devolvió exactamente ese sorteo (confirmado que un segundo sorteo en `BORRADOR` quedó excluido), y el `Announcement` generado trajo `linkUrl: /sorteos/<id>` correctamente. Datos de prueba borrados al finalizar.
- **Prueba unitaria:** `RaffleCountdown.utils.test.ts` (4 casos — ningún sorteo relevante si todos están en `BORRADOR`/`FINALIZADO`, prioriza el pendiente más próximo, cae al más antiguo si ya no queda ninguno pendiente, ignora estados no publicados). `HomePage.test.tsx` gana 3 casos (muestra el sorteo publicado con cuenta regresiva y link a su detalle; no muestra la sección si no hay ninguno; un anuncio con `linkUrl` muestra "Ver más"). `raffles.service.spec.ts` gana 2 casos (`findPublicados` filtra por `estado`/ordena por `fechaInicio`; el anuncio automático incluye el `linkUrl` correcto).
- **Con esta sub-tarea, la Etapa 36 (Sorteos del clan) queda 100% completa** — las 9 sub-tareas (`[36.1]`-`[36.9]`) están implementadas y verificadas en vivo.

**Definición de hecho de la etapa:** un admin puede crear un sorteo por azar, tickets o ranking, con premios e imagen propios; al publicarlo se notifica a los jugadores habilitados y aparece en Inicio/Anuncios; cualquier jugador puede ver en todo momento el listado ordenado de participantes según el tipo de sorteo; el admin puede iniciar el sorteo de cada premio (con ruleta animada y sonido para azar/tickets, o asignación directa para ranking) y "tirar al agua" un resultado sin perder el historial.

---

## Etapa 37 — Contador de solicitudes pendientes en el menú lateral — [x] Hecho

**Origen:** pedido explícito de la usuaria. Hoy el ítem "Solicitudes pendientes" del menú lateral (`Sidebar.tsx`, solo visible para admin) no da ninguna pista de cuántas solicitudes de ingreso están esperando revisión — el admin tiene que entrar a la pantalla para enterarse. Se pide un círculo con el número de pendientes, al lado derecho del texto del ítem.

**Diseño propuesto:**

- **Mismo patrón ya usado en `NotificationsBell.tsx`:** un `useQuery` con `refetchInterval` (polling, no WebSockets — coherente con la decisión ya documentada en `.docs/desiciones.md` de no mantener conexiones persistentes) contra el endpoint ya existente `GET /users/pending` (`fetchPendingUsers`, admin-only), mostrando `data.length` en un círculo (`<span>` con estilo de badge) al lado del label del ítem — no hace falta ningún endpoint nuevo, `GET /users/pending` ya devuelve el listado completo de solicitudes pendientes.
- **Solo se pide para "Solicitudes pendientes"** (ingreso de jugadores) — no se extiende automáticamente a otros contadores (donaciones pendientes, reclamos de diseños, etc.) a menos que la usuaria lo pida explícitamente en una etapa aparte; evita inflar el alcance de esta tarea puntual.
- **El polling solo corre para el rol admin/super admin:** `JUGADOR_ITEMS` no incluye "Solicitudes pendientes", así que el query directamente no se monta (ni se dispara ningún pedido) para un jugador — sin costo adicional para el rol que no lo necesita.
- **El badge se oculta en 0** (mismo criterio que `NotificationsBell`, que solo muestra el número cuando `unread.length > 0`) — un círculo vacío o con "0" sería ruido visual constante en el menú.

#### [37.1] Frontend: badge de solicitudes pendientes en el ítem del menú
- **Estado:** [x] Hecho
- **Descripción:** en `Sidebar.tsx`, se agregó un `useQuery` (`queryKey: ['users', 'pending', 'count']`, `queryFn: fetchPendingUsers`, `refetchInterval: 15000` — mismo intervalo que `NotificationsBell`), habilitado solo cuando `isAdminOrAbove(user?.rol)` (un jugador nunca dispara este pedido). En el `<NavLink>` de `/admin/pendientes`, se agrega un `<span className={styles.badge}>` con la cantidad, solo si es mayor a 0 (mismo criterio que `NotificationsBell`). Se ajustó `.link`/`.linkActive` en `Sidebar.module.scss` de `display: block` a `display: flex; justify-content: space-between` para acomodar el label + el badge sin romper el resto de los ítems, y se agregó la clase `.badge` (calcada de `NotificationsBell.module.scss`, adaptada a forma de píldora en vez de círculo superpuesto). El label y el badge quedan separados por un espacio de texto real (no solo `gap` de CSS) para que el nombre accesible del link sea correcto ("Solicitudes pendientes 2", no "Solicitudes pendientes2").
- **Verificación:** `docker build --no-cache -f Dockerfile .` (frontend, sin cambios de backend) exitoso. Se insertó un usuario `PENDIENTE` real en la base y se confirmó que `GET /users/pending` devuelve un array cuya forma (`.length`) coincide exactamente con lo que `Sidebar.tsx` consume para el contador. Dato de prueba borrado al finalizar.
- **Prueba unitaria:** `Sidebar.test.tsx` (nuevo, no existía) — muestra el círculo con el número correcto cuando hay pendientes; no lo muestra en 0 (pero el link sigue existiendo); un jugador no ve el ítem y no dispara `fetchPendingUsers`. Se documentó una particularidad del componente: el drawer móvil de Radix (`Dialog.Content`) mantiene montado el mismo `navContent` aunque el diálogo esté cerrado, duplicando cada link en el DOM — no es un bug de esta sub-tarea, los tests usan `findAllByRole` para tolerarlo.

**Definición de hecho de la etapa:** el ítem "Solicitudes pendientes" del menú muestra, en un círculo a su derecha, la cantidad de solicitudes de ingreso esperando revisión, actualizada automáticamente sin necesidad de recargar la página, y sin mostrarse cuando no hay ninguna pendiente.

---

## Etapa 38 — Agrupar "Donaciones" y "Retornos" en un submenú del menú lateral (COMPLETA)

**Origen:** pedido explícito de la usuaria. Hoy `Sidebar.tsx` es una lista plana de ítems (`NavItem[]`, sin ningún concepto de agrupación/submenú). Se pide agrupar "Donaciones" y "Retornos" dentro de una misma opción, **solo para admin/super admin** — un jugador nunca ve "Retornos" (no está en `JUGADOR_ITEMS`), así que para ese rol "Donaciones" debe seguir siendo un ítem suelto como hoy, sin sentido agruparlo con nada.

**Diseño propuesto:**

- **`NavItem` pasa a admitir dos formas:** un ítem simple (`{ to, label }`, como hoy) o un grupo (`{ label, children: NavItem[] }`) — cambio de tipo mínimo, sin tocar la forma de los ítems existentes que no se agrupan.
- **Submenú desplegable (acordeón), no un simple anidado siempre visible:** el grupo "Donaciones" se muestra como un ítem con una flecha/indicador, colapsado por defecto; al hacer clic despliega "Donaciones" y "Retornos" como sub-ítems indentados. Se expande automáticamente si la ruta activa es una de sus hijas (para que al entrar directo a `/retornos` el usuario vea dónde está parado en el menú). Estado del acordeón en `useState` local del componente (no persiste entre sesiones, mismo nivel de simplicidad que el resto del `Sidebar`).
- **Solo aplica a `ADMIN_ITEMS`:** en `JUGADOR_ITEMS`, "Donaciones" queda exactamente igual que hoy (ítem simple, sin agrupar) — no se toca ese array.
- **El nombre del grupo es "Donaciones"** (no "Donaciones y Retornos"), ya que dentro del submenú va a estar el ítem "Donaciones" en sí mismo junto a "Retornos" — evita la redundancia de un padre y un hijo con el mismo texto. A confirmar/ajustar el texto exacto en la implementación si la usuaria prefiere otro.
- **Mobile (`Dialog`/`drawer`) usa el mismo `navContent`,** así que el acordeón funciona igual en el menú de escritorio y en el drawer mobile sin código duplicado.

#### [38.1] Frontend: submenú "Donaciones" con "Donaciones"/"Retornos" para admin y super admin
- **Estado:** [x] Hecho
- **Descripción:** en `Sidebar.tsx`, extender el tipo `NavItem` para admitir grupos con `children`. En `ADMIN_ITEMS`, reemplazar los ítems sueltos `{ to: '/donaciones', label: 'Donaciones' }` y `{ to: '/retornos', label: 'Retornos' }` por un grupo `{ label: 'Donaciones', children: [...] }`. Renderizar el grupo como un botón expandible (acordeón) que muestra/oculta sus hijos, con la flecha/indicador de estado, y expandido automáticamente si la ruta actual (`useLocation`) es una de las rutas hijas. `JUGADOR_ITEMS` no se modifica.
- **Verificación:** como admin, confirmar que "Donaciones" y "Retornos" aparecen agrupados y colapsados por defecto; al hacer clic se despliegan; al entrar directo a `/retornos` el grupo aparece ya expandido y el sub-ítem activo resaltado. Como jugador, confirmar que "Donaciones" sigue siendo un ítem suelto, sin ningún cambio visual.
- **Prueba unitaria:** test nuevo/actualizado en el test del `Sidebar` (crear si no existe): el grupo empieza colapsado y se expande al hacer clic; se expande automáticamente si la ruta activa es un hijo del grupo; un jugador no ve ningún grupo, solo el ítem "Donaciones" suelto.

**Definición de hecho de la etapa:** en el menú lateral de un admin o super admin, "Donaciones" y "Retornos" aparecen agrupados bajo un mismo ítem desplegable; para un jugador el menú no cambia.

---

## Etapa 39 — Formatear todos los montos con separador de miles (visualización y mientras se escribe) (COMPLETA)

**Origen:** pedido explícito de la usuaria. Hoy todos los campos de monto (donaciones, multas, reglas de donación, retornos) son `<input type="number">` planos y se muestran en tablas/listas como el número crudo (ej. `100000`), sin separador de miles. Se pide que se vea `100.000` tanto al mostrarlo como **mientras se está escribiendo** el valor en un formulario.

**Diseño propuesto:**

- **Formato es-AR:** punto como separador de miles, coma como separador decimal (`Intl.NumberFormat('es-AR')`) — consistente con el resto de los textos en español del sitio. Los montos de este dominio (oro/perlas donados) son en la práctica siempre enteros grandes (ej. "150 millones de oro"), así que el formateo no fuerza decimales; si el usuario escribe una coma, se respetan los decimales que tipee (el backend ya soporta `Decimal(12,2)`).
- **`<input type="number">` no sirve para esto** — los navegadores no aceptan `.`/`,` como caracteres válidos dentro de un `type="number"`. Se reemplaza por un componente nuevo y reutilizable, `MontoInput` (`type="text"`, `inputMode="decimal"`), que mientras el usuario escribe: quita todo lo que no sea dígito/separador decimal, formatea con separador de miles en cada tecla, y expone hacia afuera el valor numérico crudo (no el texto formateado) — mismo patrón de "input controlado + valor real separado de la representación visual" que ya usa este proyecto en otros lados (ej. fechas con `react-hook-form` + `Controller`).
- **Se integra con `react-hook-form` vía `Controller`**, no `register` directo (igual que ya se hace en `FinesPage.tsx` para la lista de barcos) — los formularios que hoy usan `register('monto', { valueAsNumber: true })` pasan a usar `<Controller name="monto" render={...}><MontoInput .../></Controller>`. El que no usa `react-hook-form` (`ReturnRowForm.tsx`, estado local con `useState`) usa `MontoInput` directo con su propio `value`/`onChange`.
- **Helper de solo-lectura `formatMonto(valor): string`** para todas las visualizaciones (columnas de `DataTable`, tarjetas, texto plano) — mismo criterio de formato que `MontoInput`, sin la lógica de edición.
- **Rollout completo en la misma etapa** (no se separa "el componente" de "aplicarlo a todos lados", ya relevado el listado completo de una vez para no dejar mitad del sitio sin formatear, mismo criterio que motivó la Etapa 29 para el sistema de botones):
  - **Inputs a migrar a `MontoInput`:** `AdminDonationForm.tsx`, `RequestDonationForm.tsx`, `FinesPage.tsx`, `DonationRulesPage.tsx` (formulario de creación de regla), `ReturnRowForm.tsx`.
  - **Visualizaciones a formatear con `formatMonto`:** `DonationsList.tsx` (columna `monto`), `MyPendingDonations.tsx` (columna `monto`), `MyDonationsPage.tsx` (columna `monto` en las 3 tablas: pendientes/aprobadas/rechazadas), `PendingDonationsReview.tsx` (`{donation.monto} {donation.moneda}`), `DonationRulesPage.tsx` (columna `montoMoneda` de la tabla de reglas), `ReturnsPage.tsx` (las 6 columnas de montos: `donadoOro`, `donadoPerlas`, `retornadoOro`, `retornadoPerlas`, `restanteOro`, `restantePerlas`).

#### [39.1] Frontend: componente `MontoInput` + helper `formatMonto`
- **Estado:** [x] Hecho
- **Descripción:** nuevo `frontend/src/components/MontoInput/MontoInput.tsx` (input de texto controlado con formateo en miles en cada tecla, expone el valor numérico crudo vía `onChange`) y `frontend/src/lib/formatMonto.ts` (o ubicación equivalente a otros helpers de `lib/`) con `formatMonto(valor: number | string): string`.
- **Verificación:** escribir `100000` en el input y confirmar que se ve `100.000` mientras se tipea (no solo al perder el foco); confirmar que el valor que llega al formulario/API sigue siendo el número `100000`, no el texto formateado. Probar borrar dígitos y seguir escribiendo sin que el cursor salte de lugar de forma rara.
- **Prueba unitaria:** tests de componente para `MontoInput` (formatea mientras se escribe, expone el valor numérico correcto, maneja borrado/edición en el medio del número) y tests unitarios para `formatMonto` (casos: entero grande, cero, con decimales).

#### [39.2] Frontend: aplicar `MontoInput`/`formatMonto` en todos los formularios y visualizaciones de montos
- **Estado:** [x] Hecho
- **Descripción:** reemplazar los `<input type="number">` de monto por `MontoInput` en los 5 formularios listados arriba, y envolver con `formatMonto` cada una de las visualizaciones de monto listadas arriba (columnas de `DataTable` y textos planos).
- **Verificación:** recorrer cada pantalla afectada (Donaciones, Multas, Reglas de donación, Retornos, Mi historial de donaciones) confirmando que todo monto se ve con separador de miles, tanto en las tablas como al escribir en cada formulario.
- **Prueba unitaria:** tests actualizados en los tests ya existentes de cada pantalla afectada (`AdminDonationForm.test.tsx`, `RequestDonationForm.test.tsx`, `DonationRulesPage.test.tsx`, `ReturnsPage.test.tsx`, `MyDonationsPage.test.tsx`, etc.) para reflejar el nuevo formato mostrado y que el envío del formulario sigue mandando el número crudo, no el texto formateado.

**Definición de hecho de la etapa:** en todas las pantallas de donaciones/multas/reglas/retornos, cualquier monto se muestra con separador de miles, y al escribir un monto en un formulario el formato en miles se aplica en tiempo real, sin afectar el valor numérico que finalmente se envía al backend.

---

## Etapa 40 — Onboarding para un jugador recién aprobado, en su primer ingreso (COMPLETA)

**Origen:** pedido explícito de la usuaria. Hoy, apenas un admin aprueba a un jugador, la próxima vez que entra cae directo a "Inicio" sin ninguna guía — nada le explica qué secciones tiene disponibles ni le indica que lo primero que tiene que hacer es declarar sus barcos (paso del que depende prácticamente todo el resto del sistema: donaciones, retornos, sorteos, etc.).

**Diseño propuesto:**

- **"Primera vez que ingresa" se define como la primera sesión autenticada después de la aprobación, no el momento de la aprobación en sí** — el admin puede aprobar a alguien y que esa persona entre recién al otro día; el onboarding tiene que dispararse cuando **el jugador** entra, no cuando el admin aprueba.
- **Flag persistente en `User`, no un chequeo heurístico:** se agrega `onboardingVisto: Boolean @default(false)`. Se marca `true` cuando el jugador completa u omite el onboarding (acción explícita del jugador, endpoint self-service) — no se reactiva automáticamente por ninguna condición (ej. no declarar barcos no lo vuelve a mostrar solo, evita que sea un recordatorio molesto en cada login).
- **Backfill para no afectar a los jugadores ya aprobados hoy:** la migración marca `onboardingVisto = true` para todos los usuarios que ya están `APROBADO` al momento de aplicarla — el onboarding es para aprobaciones **nuevas** de acá en adelante, no una sorpresa retroactiva para quien ya usa el sistema hace tiempo.
- **Disparador en el frontend:** al cargar la app autenticada (mismo lugar donde ya se resuelve `useCurrentUser`, ej. `AppLayout` o el punto donde aterriza `RoleRedirect`), si `estado === 'APROBADO'` y `!onboardingVisto`, se muestra el onboarding antes de dejar interactuar con el resto de la pantalla (overlay/modal, patrón `Dialog` ya usado en el proyecto).
- **Contenido:** recorrido corto de pantallas (Inicio, Donaciones, Eventos, Enemigos, etc., ajustado a lo que ese rol puede ver) con foco explícito y destacado en "declarar tus barcos" — el último paso del recorrido es un botón directo a `/barcos` (`DeclareShipsPage`, ya existente), no solo texto explicándolo.
- **`GET /auth/me` ya devuelve el objeto `User` completo tal cual viene de Prisma** (`AuthController#me` retorna `req.user` directo) — no hace falta tocar ese endpoint para que `onboardingVisto` viaje al frontend, alcanza con el campo nuevo en el modelo.

#### [40.1] Backend: campo `onboardingVisto` + endpoint para marcarlo
- **Estado:** [x] Hecho
- **Descripción:** agregar `onboardingVisto Boolean @default(false)` a `User` en `schema.prisma`. Migración escrita a mano (aditiva pero con backfill: `UPDATE "User" SET "onboardingVisto" = true WHERE "estado" = 'APROBADO'`, mismo criterio que otras migraciones con backfill de este proyecto). Nuevo endpoint self-service `PATCH /users/me/onboarding` (cualquier usuario autenticado y aprobado, no admin-only) que marca `onboardingVisto = true` para el usuario del token.
- **Verificación:** aplicar la migración sobre una copia de la base local y confirmar que los jugadores ya aprobados quedan con `onboardingVisto = true`, y que un jugador recién aprobado después de la migración queda en `false`. Llamar al endpoint con el JWT de un jugador y confirmar que pasa a `true`.
- **Prueba unitaria:** test de servicio para el marcado de `onboardingVisto`; test de que la migración backfillea correctamente (si el proyecto tiene precedente de testear migraciones directamente, si no, alcanza con la verificación manual documentada).

#### [40.2] Frontend: recorrido de onboarding con foco en declarar barcos
- **Estado:** [x] Hecho
- **Descripción:** componente nuevo (ej. `OnboardingModal.tsx`) con varios pasos (Radix `Dialog`, no cerrable con click afuera para asegurar que se vea al menos una vez, pero sí con un botón "Omitir" explícito) mostrando un resumen de las secciones disponibles para el rol del usuario, terminando en un paso destacado con un botón que lleva a `/barcos`. Se monta condicionalmente donde ya se resuelve el usuario actual (`AppLayout` o equivalente), evaluando `estado === 'APROBADO' && !onboardingVisto`. Al completar o al "Omitir", llama a `PATCH /users/me/onboarding` e invalida el query de `useCurrentUser` para que no se vuelva a mostrar en esa misma sesión.
- **Verificación:** como jugador recién aprobado (con `onboardingVisto: false` desde el backend), entrar a la app y confirmar que aparece el onboarding antes de poder usar el resto de la pantalla; completarlo/omitirlo y confirmar que no vuelve a aparecer al navegar ni al volver a loguearse. Como jugador ya aprobado antes de esta etapa (`onboardingVisto: true` por el backfill), confirmar que no ve nada nuevo.
- **Prueba unitaria:** test de componente para `OnboardingModal` (se muestra cuando corresponde según el usuario actual; el botón final navega a `/barcos`; completar/omitir llama al endpoint).

**Definición de hecho de la etapa:** un jugador recién aprobado ve, la primera vez que entra al sistema después de la aprobación, un recorrido breve de las secciones disponibles con un cierre que lo lleva directo a declarar sus barcos; no vuelve a verlo en logins posteriores, y ningún jugador ya aprobado antes de esta etapa lo ve retroactivamente.

---

## Etapa 41 — Progreso visible hacia el próximo ticket de un sorteo (COMPLETA)

**Origen:** propuesta de mejora de enganche/retención (a pedido de la usuaria, tras una pregunta exploratoria sobre qué agregar para que los jugadores quieran interactuar seguido con la app). Mostrar solo el total donado es un dato frío; mostrar "te faltan 12.000.000 de oro para tu próximo ticket" convierte ese número en una meta cercana y concreta — efecto de "progreso dotado" (endowed progress), uno de los gatillos de enganche más simples de implementar sobre algo que ya existe.

**Depende de la Etapa 36 (Sorteos del clan), específicamente `[36.1]`/`[36.2]`:** los tickets y sus reglas (`SorteoReglaTicket`, motor de cálculo) no existen todavía. Esta etapa no se puede implementar antes que esas dos sub-tareas — queda documentada ahora para no perder el diseño, pero su primera sub-tarea real no se puede arrancar hasta que la Etapa 36 tenga al menos el modelo de datos y el motor de cálculo de tickets funcionando.

**Diseño propuesto:**

- **Se apoya en el motor de cálculo de `[36.2]`, no lo duplica:** ese motor ya suma, por barco y por regla de ticket, cuánto donó en el rango de fechas correspondiente. Esta etapa solo agrega, para cada regla aplicable a un sorteo `TICKETS` activo, el resto hasta el próximo múltiplo del `montoPorTicket` (`montoPorTicket - (totalDonado % montoPorTicket)`).
- **Se muestra en dos lugares:** en la pantalla de participantes del sorteo (`[36.7]`, ya muestra la cantidad de tickets — se le agrega el "te falta X para el próximo") y como un widget resumen en "Donaciones"/Inicio si hay algún sorteo `TICKETS` activo en el que el jugador todavía no llegó al máximo de tickets razonable (evitar mostrar el widget si ya no tiene sentido, ej. sorteo por finalizar).
- **No se guarda nada nuevo en base de datos** — es un cálculo derivado en el mismo momento de responder el endpoint de participantes, no un valor persistido.

#### [41.1] Backend: exponer el progreso hacia el próximo ticket en el endpoint de participantes
- **Estado:** [x] Hecho
- **Descripción:** extender la respuesta de `GET /sorteos/:id/participantes` (de `[36.2]`) para sorteos `TICKETS`: por cada barco, además del total de tickets, incluir `faltanParaProximoTicket` por cada regla aplicable (moneda + monto restante).
- **Verificación:** con un sorteo de regla "150M oro = 1 ticket" y un barco que donó 200M, confirmar que el endpoint devuelve 1 ticket y "faltan 100M" para el segundo.
- **Prueba unitaria:** casos de cálculo del resto (exacto en el límite, recién empezando, con varias reglas combinadas).

#### [41.2] Frontend: mostrar el progreso hacia el próximo ticket
- **Estado:** [x] Hecho
- **Descripción:** en la pantalla de participantes del sorteo (`[36.7]`), agregar el dato "te faltan X para tu próximo ticket" junto a la cantidad de tickets del barco del jugador. Evaluar en la implementación si conviene además un widget resumen en Inicio/Donaciones.
- **Verificación:** como jugador con donaciones parciales hacia un ticket, ver el mensaje con el monto exacto restante.
- **Prueba unitaria:** test de componente para el mensaje de progreso, con distintos casos de monto restante.

**Definición de hecho de la etapa:** un jugador con un sorteo por tickets activo ve, junto a su cantidad de tickets actual, cuánto le falta donar para ganar el próximo.

---

## Etapa 42 — Racha de ingreso diario (streak) (COMPLETA)

**Origen:** propuesta de mejora de enganche/retención (misma conversación exploratoria que la Etapa 41). Un contador de días consecutivos que se rompe si el jugador no entra genera aversión a la pérdida (no querer "cortar la racha"), un gatillo de retención más fuerte que la expectativa de ganar algo nuevo.

**Diseño propuesto:**

- **Se actualiza en `GET /auth/me`, no en el login de Google:** el JWT dura 7 días (`auth.module.ts`), así que un jugador puede quedarse "logueado" varios días sin volver a pasar por el flujo de Google — si la racha se actualizara solo ahí, subestimaría el uso real. `GET /auth/me` en cambio se llama en cada carga de la app (`useCurrentUser`, usado en todas las pantallas) — es la señal más confiable de "hoy usó la app" sin agregar un endpoint ni una llamada de red nueva.
- **Campos nuevos en `User`:** `rachaActual: Int @default(0)`, `rachaMaxima: Int @default(0)`, `ultimaFechaRacha: DateTime?` (solo fecha, sin hora, para comparar días calendario). En cada `GET /auth/me`: si `ultimaFechaRacha` es hoy, no hace nada (ya contado); si es ayer, `rachaActual += 1` y actualiza `ultimaFechaRacha` a hoy; si es anterior a ayer (o `null`), `rachaActual = 1`. En todos los casos donde `rachaActual` cambia, `rachaMaxima = max(rachaMaxima, rachaActual)`.
- **Zona horaria:** a definir en la implementación (ej. UTC-3 fija, ya que el clan es de una sola zona horaria conocida) para que "un día" tenga un corte consistente y no dependa de la zona horaria del navegador de cada jugador.
- **Visualización:** un indicador chico y persistente (ej. en el `Sidebar`, junto al nombre/rol del usuario, o en `HomePage`) tipo "🔥 5 días seguidos" — visible en cada visita para reforzar el hábito, sin ser invasivo (no un modal ni una notificación, solo un dato siempre presente).
- **No aplica a jugadores `PENDIENTE`/`RECHAZADO`** — la racha solo tiene sentido para quien ya puede usar el sistema (`APROBADO`); no se cuenta actividad de alguien esperando aprobación.

#### [42.1] Backend: calcular y persistir la racha en cada `GET /auth/me`
- **Estado:** [x] Hecho
- **Descripción:** agregar `rachaActual`, `rachaMaxima`, `ultimaFechaRacha` a `User` en `schema.prisma` (migración puramente aditiva). En `AuthController#me` (o un servicio nuevo llamado desde ahí), antes de devolver el usuario, actualizar la racha según la lógica de arriba, solo si `estado === 'APROBADO'`.
- **Verificación:** simular días distintos (ajustando `ultimaFechaRacha` directo en la base) y confirmar que `GET /auth/me` incrementa, mantiene o resetea la racha según corresponda.
- **Prueba unitaria:** casos de racha (primer ingreso, día consecutivo, mismo día repetido, salto de más de un día, jugador no aprobado no cuenta).

#### [42.2] Frontend: mostrar la racha actual
- **Estado:** [x] Hecho
- **Descripción:** indicador de racha (ej. en `Sidebar.tsx`, cerca del nombre de usuario o del botón de cerrar sesión) usando `rachaActual` del `useCurrentUser` ya existente (no requiere una query nueva, el dato ya viaja en `/auth/me`).
- **Verificación:** como jugador aprobado, confirmar que el número de racha se ve y coincide con lo que devuelve el backend.
- **Prueba unitaria:** test de componente para el indicador de racha (se muestra con el valor correcto, no se muestra si es 0 o si el usuario no está aprobado).

**Definición de hecho de la etapa:** un jugador aprobado ve, en cada visita, cuántos días seguidos lleva usando la app, con el contador actualizándose automáticamente día a día sin ninguna acción explícita de su parte.

---

## Etapa 43 — Rate limiting a nivel de API (protección contra ataques básicos) — [x] Hecho

**Origen:** pregunta exploratoria de la usuaria sobre qué medidas de rate limit existen a nivel arquitectónico para evitar ataques; pidió implementarlo de inmediato, con prioridad, sin esperar a las etapas anteriores agregadas en esta sesión.

**Diseño propuesto:**

- **`@nestjs/throttler`, no una solución hecha a mano:** es la librería oficial del framework, compatible con Nest 11 (ya usado en este proyecto), se integra como un `Guard` global sin tocar la lógica de cada controller.
- **Límite global generoso por IP + límites más estrictos en endpoints sensibles:** un default (ej. 100 requests / 60s por IP) alcanza para no afectar el uso normal de un clan de pocas decenas/cientos de jugadores (criterio de escala ya documentado en `.docs/desiciones.md`), pero los endpoints de login (`/auth/google`, `/auth/google/callback`) y los self-service que un jugador podría golpear repetido (`POST /donations/request`, subida de evidencia, `POST /ships`) llevan un límite propio más ajustado vía el decorator `@Throttle(...)`.
- **Respuesta estándar `429 Too Many Requests`** al superar el límite — comportamiento por defecto de la librería, sin necesidad de manejo custom.
- **No reemplaza otras medidas de seguridad ya pendientes** (ej. `ValidationPipe` con `whitelist`, documentado como deuda técnica desde `[28.1]`) — es una capa adicional, no un sustituto.

#### [43.1] Backend: `ThrottlerModule` global + límites ajustados en endpoints sensibles
- **Estado:** [x] Hecho
- **Descripción:** instalado `@nestjs/throttler@^6.4.0`. En `app.module.ts`, agregado `ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }])` y registrado `ThrottlerGuard` como `APP_GUARD` global. En `auth.controller.ts` (`google`, `google/callback`) se aplicó `@Throttle({ default: { limit: 10, ttl: 60000 } })`; en `donations.controller.ts` (`createRequest` — `POST /donations/request` — y `attachEvidence` — `PATCH /donations/:id/evidencia`) y en `ships.controller.ts` (`create` — `POST /ships`) se aplicó `@Throttle({ default: { limit: 20, ttl: 60000 } })`.
- **Verificación:** `docker build --no-cache -f Dockerfile .` exitoso (hubo que resincronizar `package-lock.json` con `npm install` tras agregar la dependencia, porque `npm ci` fallaba en el build por lockfile desactualizado). Con el backend local corriendo, un loop de `curl` contra `GET /api` confirmó `200` en las primeras 100 requests y `429 Too Many Requests` desde la #101 (límite global). Un loop contra `GET /auth/google` confirmó `302` en las primeras 10 requests y `429` desde la #11 (límite ajustado). Uso normal no se ve afectado.
- **Prueba unitaria:** no hay test automatizado de rate limiting — el proyecto no tenía precedente de tests e2e en `backend/test/` para este tipo de comportamiento (dependiente de tiempo/ventanas), y la verificación manual documentada arriba cubre el comportamiento esperado. Los 257 tests unitarios existentes (`npx jest`) siguen pasando sin cambios.

**Definición de hecho de la etapa:** el backend responde `429 Too Many Requests` cuando se supera un límite razonable de pedidos por IP, con límites más estrictos en los endpoints de login y en los self-service más sensibles a abuso, sin afectar el uso normal del clan.

---

## Etapa 44 — Separación visual entre "Crear regla" y la tabla en "Reglas de donación" (COMPLETA)

**Origen:** pedido de la usuaria — en `DonationRulesPage.tsx`, el botón "Crear regla" queda pegado visualmente a la tabla de reglas existentes, sin espacio que separe ambos bloques.

#### [44.1] Frontend: espaciado entre el botón "Crear regla" y la tabla
- **Estado:** [x] Hecho
- **Descripción:** en `DonationRulesPage.module.scss`, agregar margen inferior al `<form>` que contiene el botón "Crear regla" (o margen superior al bloque de la `DataTable`) en `DonationRulesPage.tsx`, de forma que quede un espacio claro entre el botón/los `Alert` de resultado y la tabla que sigue. Cambio puramente visual (CSS), sin tocar lógica ni markup funcional.
- **Verificación:** capturar/revisar visualmente la pantalla "Reglas de donación" (rol admin) antes y después del cambio, confirmando que el espacio es consistente con el resto de la UI (mismo criterio de espaciado que otras pantallas con formulario + tabla, si existe un patrón ya establecido — revisar `frontend/src/pages/*/*.module.scss` de pantallas similares como `DonationsPage` antes de inventar un valor nuevo).
- **Prueba unitaria:** no aplica (cambio de CSS puro, sin lógica que testear).

**Definición de hecho de la etapa:** en "Reglas de donación", el botón "Crear regla" (y los mensajes de éxito/error que puedan aparecer debajo) quedan visualmente separados de la tabla de reglas existentes, sin superposición ni sensación de que son un mismo bloque.

---

## Etapa 45 — Permitir modificar una donación ya creada (COMPLETA)

**Origen:** pedido de la usuaria. Hoy, una vez creada una `Donation` (por cualquiera de sus vías: solicitud del jugador, carga directa del admin, o generada por una regla), solo se puede aprobar, rechazar o adjuntar evidencia (`donations.controller.ts`) — no existe ningún endpoint ni pantalla para corregir sus datos (monto, moneda, motivo, barco) si se cargó algo mal.

**Diseño propuesto:**

- **Alcance: solo admin/super admin**, igual que el resto de acciones de gestión de donaciones (`donations.controller.ts` ya usa `@Roles(Role.ADMIN)` para `create`/`findAll`/`findPending`).
- **Campos editables:** `monto`, `moneda`, `motivo` y `shipId` (reasignar la donación a otro barco, útil si se cargó mal el barco). El `tipo` (`OPCIONAL`/`OBLIGATORIA`/`MULTA`) y el `estado` no se editan desde acá — el estado ya tiene su propio flujo (`approve`/`reject`).
- **Restricción de estado:** solo se puede editar una donación en estado `PENDIENTE` — una vez `APROBADA` o `RECHAZADA` queda como registro histórico, consistente con cómo se tratan las demás entidades del sistema (ninguna transacción ya resuelta es editable hoy). Si la usuaria necesita corregir una ya aprobada/rechazada en el futuro, evaluarlo como una tarea aparte (podría requerir un registro de auditoría).
- **Reutiliza el patrón de `AdminDonationForm.tsx`** para el formulario (mismos campos, misma validación con zod) en vez de crear un componente desde cero.

#### [45.1] Backend: endpoint para editar una donación pendiente
- **Estado:** [x] Hecho
- **Descripción:** `donations.service.ts#updateDonation(id, input)` — valida que la donación exista (`NotFoundException`) y que su `estado` sea `PENDIENTE` (si no, `BadRequestException` explicando que solo se editan donaciones pendientes); si `shipId` cambia, valida que el nuevo barco exista. Actualiza `monto`/`moneda`/`motivo`/`shipId` con `prisma.donation.update`. Endpoint nuevo `PATCH /donations/:id` en `donations.controller.ts`, `@UseGuards(RolesGuard)` + `@Roles(Role.ADMIN)` (mismo patrón que `create`/`findAll`).
- **Verificación:** con `docker build --no-cache -f Dockerfile .` y el contenedor corriendo, editar una donación pendiente real (monto/motivo) vía `curl` con un JWT de admin y confirmar el cambio en la tabla `Donation` con `docker exec clanes-postgres psql ...`; confirmar que intentar editar una ya `APROBADA` devuelve el error esperado.
- **Prueba unitaria:** `donations.service.spec.ts` — edita correctamente una `PENDIENTE`; rechaza editar una `APROBADA`/`RECHAZADA`; rechaza si el barco nuevo no existe.

#### [45.2] Frontend: acción "Editar" en el listado de donaciones (`DonationsList.tsx`)
- **Estado:** [x] Hecho
- **Descripción:** en `features/donations/api.ts`, agregar `updateDonation(id, input)` (`PATCH /donations/:id`). En `DonationsList.tsx`, la columna "Acciones" gana un botón "Editar" (visible solo si `donation.estado === 'PENDIENTE'`, igual que "Aprobar"/"Rechazar") que abre un formulario (modal o fila expandible, reutilizando la estructura de campos de `AdminDonationForm.tsx`) prellenado con los datos actuales; al guardar, invalida `['donations']`/`['donations-pending']` igual que las demás mutaciones de esta pantalla.
- **Verificación:** editar una donación pendiente desde la pantalla, confirmar que la tabla refleja el cambio sin recargar. Confirmar que una donación ya aprobada/rechazada no muestra el botón "Editar".
- **Prueba unitaria:** `DonationsList.test.tsx` — el botón "Editar" aparece solo en pendientes; enviar el formulario llama a `updateDonation` con el `id` y los campos correctos; error del backend se muestra en un `Alert`.

**Definición de hecho de la etapa:** un admin puede corregir monto, moneda, motivo o barco de una donación que sigue pendiente, sin tener que rechazarla y cargarla de nuevo desde cero.

---

## Etapa 46 — Imagen de perfil por barco, visible en el listado de jugadores

**Origen:** pedido de la usuaria — cada jugador debería poder subir una imagen para cada uno de sus barcos, y esa imagen debe verse en "Jugadores" (`PlayersPage.tsx`), la pantalla que lista todos los barcos del clan.

**Diseño propuesto:**

- **Un `Ship` gana un campo `imagenUrl` opcional** (`String?` en `schema.prisma`) — migración puramente aditiva, sin backfill (barcos existentes quedan sin imagen hasta que su dueño suba una).
- **Reutiliza `CloudinaryService`**, ya integrado para evidencias de donación (`donations.controller.ts`) — mismo patrón de `FileInterceptor` + `memoryStorage` + `uploadImage`, sin credenciales ni infraestructura nueva. (Recordar deuda técnica ya documentada: las credenciales de Cloudinary en `backend/.env` solo aceptan imágenes reales, no cualquier archivo — mencionado desde `[17.2]`.)
- **Solo el dueño del barco puede subir/cambiar su imagen** — endpoint self-service bajo el mismo guard que `ships.controller.ts#updateMine` (`JwtAuthGuard`, valida `userId` del barco contra el usuario autenticado).
- **En "Jugadores" (`PlayersPage.tsx`)**, la imagen se muestra como miniatura junto al nombre del barco (columna existente `nombreBarco` o una columna nueva a la izquierda); si el barco no tiene imagen, se muestra un placeholder genérico (evitar un ícono roto).
- **Límite de tamaño/tipo de archivo** en el `FileInterceptor` del nuevo endpoint, mismo criterio (si existe) que el interceptor de evidencias de donación — revisar `donations.controller.ts` antes de definir un límite distinto sin motivo.

#### [46.1] Backend: campo `imagenUrl` en `Ship` + endpoint self-service de subida
- **Estado:** [x] Hecho
- **Descripción:** migración Prisma que agrega `imagenUrl String?` a `model Ship`. Nuevo endpoint `PATCH /ships/:id/imagen` (multipart, campo `imagen`) en `ships.controller.ts`, usando `CloudinaryService` para subir el archivo y guardar la URL resultante; valida que el `id` del barco pertenezca al usuario autenticado (`ships.service.ts#updateMine` ya tiene ese chequeo — reutilizar el mismo criterio, no duplicarlo). `GET /players` (`players.controller.ts`/`ships.service.ts`, el que alimenta `PlayersPage`) debe incluir `imagenUrl` en su resultado.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` y el contenedor corriendo, subir una imagen real a un barco de prueba vía `curl -F` (ruta relativa, no absoluta — ver nota de entorno) con un JWT del dueño, confirmar la URL en `docker exec clanes-postgres psql ...`; confirmar que otro jugador (no dueño) recibe error al intentar subir la imagen de un barco ajeno.
- **Prueba unitaria:** `ships.service.spec.ts` — sube y guarda la URL correctamente; rechaza si el usuario no es dueño del barco.

#### [46.2] Frontend: subir imagen de barco (self-service) y mostrarla en "Jugadores"
- **Estado:** [x] Hecho
- **Descripción:** en `features/ships/api.ts` (o el archivo equivalente de `ships`), agregar `uploadShipImage(shipId, file)`. En la pantalla donde el jugador ya gestiona sus barcos (`DeclareShipsPage.tsx` u otra si hay una más específica para "mis barcos" — confirmar cuál antes de asumir), agregar un control de subida de imagen por barco, reutilizando el patrón de input de archivo + preview ya usado para evidencias de donación. En `PlayersPage.tsx`, la columna `nombreBarco` (o una nueva antes de ella) muestra la miniatura de `imagenUrl` si existe, o un placeholder si no.
- **Verificación:** subir una imagen real a un barco propio desde la pantalla correspondiente, confirmar que aparece en "Jugadores" sin recargar (invalidar `['players']` al subir). Confirmar el placeholder en barcos sin imagen.
- **Prueba unitaria:** test de componente para el control de subida (llama al endpoint con el `shipId` y archivo correctos); `PlayersPage.test.tsx` — muestra la miniatura cuando `imagenUrl` existe, el placeholder cuando no.

**Definición de hecho de la etapa:** cada jugador puede subir una imagen para cada uno de sus barcos, y esa imagen aparece junto al barco correspondiente en el listado de "Jugadores", visible para todo el clan.

---

## Etapa 47 — Dashboard / estadísticas del clan

**Origen:** pregunta exploratoria de la usuaria sobre qué otras funcionalidades sumar; pidió agregar esta idea al plan.

**Nota de alcance (multi-clan a futuro):** la usuaria planea, a largo plazo, ofrecer este sistema a varios clanes con datos separados entre sí. Hoy el sistema es de un solo clan (no existe ningún modelo `Clan`/tenant en el schema; `ClanSettings` es una fila única con `id: "singleton"`). Migrar a multi-clan de verdad (tenant en cada tabla, aislamiento de cada consulta) es un cambio grande que toca todo el sistema — **no es alcance de esta etapa ni de esta sesión**, queda documentado como decisión futura en `.docs/desiciones.md`. Esta etapa se diseña sin asumir explícitamente "un solo clan" donde sea razonable y barato (ej. no hardcodear textos como si solo pudiera existir un clan), pero sin construir ningún aislamiento multi-tenant todavía.

**Diseño propuesto:**

- **Pantalla nueva "Dashboard"** (o ampliar el "Inicio" existente si ya cumple ese rol — revisar la pantalla de inicio actual antes de decidir si es una pantalla nueva o una sección agregada), visible para todos los roles con contenido ajustado: los jugadores ven su propio resumen + agregados del clan; admin/super admin ven además el detalle por barco.
- **Métricas iniciales** (todas calculables con datos que ya existen, sin modelos nuevos):
  - Total donado por período (oro/perlas), con selector de rango de fechas.
  - Ranking de aportantes (por barco), ordenado por monto donado en el período.
  - Actividad reciente: últimas N donaciones/retornos/multas aprobadas.
  - Resumen de solicitudes pendientes (reutiliza el mismo conteo que la Etapa 37, si ya está implementada para entonces).
- **Cálculo en backend, no en el frontend**: nuevo endpoint (ej. `GET /dashboard/resumen`) que agrega con Prisma (`groupBy`/`aggregate`) en vez de traer todas las donaciones al cliente y sumar ahí — evita transferir datos innecesarios a medida que crece el historial.
- **Reutiliza `DataTable`** para el ranking/actividad reciente, consistente con el resto del sistema.

#### [47.1] Backend: endpoint de resumen/estadísticas del clan
- **Estado:** [x] Hecho
- **Descripción:** nuevo módulo `dashboard` (o extender uno existente si hay un candidato más natural — revisar `clan-settings` antes de crear uno nuevo). Endpoint `GET /dashboard/resumen?desde=&hasta=` que devuelve: total donado por moneda en el rango, ranking de barcos por monto donado (top N configurable), últimos N movimientos aprobados. Todo vía `groupBy`/`aggregate`/`findMany` con `orderBy`+`take`, sin traer registros de más.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` y el contenedor corriendo, pedir el resumen vía `curl` con datos reales de prueba y confirmar que los totales/ranking coinciden con lo esperado calculado a mano.
- **Prueba unitaria:** `dashboard.service.spec.ts` — totales correctos por moneda, ranking ordenado correctamente, respeta el rango de fechas.

#### [47.2] Frontend: pantalla/sección de Dashboard
- **Estado:** [x] Hecho
- **Descripción:** nueva pantalla (o sección de "Inicio") que consume `GET /dashboard/resumen`, con selector de rango de fechas, tarjetas de totales, tabla de ranking (`DataTable`) y lista de actividad reciente. Contenido ajustado por rol (jugador ve agregados generales, admin ve el detalle completo).
- **Verificación:** revisar visualmente con datos reales de prueba que los números coinciden con el backend.
- **Prueba unitaria:** test de componente — renderiza totales/ranking/actividad a partir de datos mockeados; selector de fechas dispara un nuevo fetch con los parámetros correctos.

**Definición de hecho de la etapa:** cualquier usuario del clan puede ver, sin pedírselo al admin, cuánto se donó en un período, quién aportó más y qué movimientos ocurrieron recientemente.

---

## Etapa 48 — Notificaciones del clan vía Discord (webhook)

**Origen:** pregunta exploratoria de la usuaria sobre qué otras funcionalidades sumar; pidió agregar esta idea al plan, señalando que para un clan chico suele ser más efectivo notificar donde la gente ya está activa (Discord) que depender de que abran la app.

**Nota de alcance (multi-clan a futuro):** mismo criterio que la Etapa 47 — si en el futuro el sistema sirve a varios clanes, cada uno necesitará configurar su propia URL de webhook. Por eso el webhook se guarda como **configuración editable por el clan** (`ClanSettings`, no una variable de entorno fija), aunque hoy solo exista una fila `ClanSettings`. Esto no es "implementar multi-clan", es simplemente no tomar una decisión que sea más cara de deshacer después.

**Diseño propuesto:**

- **Dos webhooks configurables por separado, dos canales distintos posibles:**
  - **`discordWebhookUrl`** (general): eventos informativos, no necesariamente accionables — nueva donación obligatoria/multa generada (avisa al jugador afectado), sorteo publicado/finalizado si la Etapa 36 ya está implementada para ese momento.
  - **`discordWebhookAccionesUrl`** (canal de "requiere acción del administrador", pedido explícito de la usuaria): todo lo que hoy vive en una cola de revisión pendiente para un admin — **donaciones pendientes de aprobar/rechazar** (`GET /donations/pending`, las que ya tienen evidencia adjunta y esperan revisión) y **solicitudes de ingreso pendientes** (`GET /users/pending`, la pantalla "Solicitudes pendientes"). Si se agregan futuras colas de revisión admin (ej. reclamos de diseño pendientes), notifican por este mismo canal.
  - Ambos campos son opcionales e independientes: si solo se configura `discordWebhookAccionesUrl`, únicamente llegan los avisos de acción pendiente; si no se configura ninguno, no se envía nada (no es error, simplemente no hay canal de salida). No hay fallback automático de uno a otro — cada evento va únicamente a su canal correspondiente, para que el admin pueda separar "ruido informativo" de "esto necesita que yo haga algo".
  - Distintos ambos del `discordUrl` existente (que es el link de invitación al servidor, no un webhook de envío). Los tres campos se configuran en la misma pantalla donde ya se edita `ClanSettings`.
- **Eventos que disparan un mensaje a Discord** (reutilizando los mismos puntos donde hoy se crea una `Notification` interna o se lista una cola de pendientes — no duplicar la lógica de "cuándo", solo agregar un canal de salida más):
  - Canal general: nueva donación obligatoria/multa generada (mensaje genérico con el nombre del barco); sorteo publicado/finalizado (si corresponde para ese momento).
  - Canal de acciones: donación pendiente de aprobar/rechazar (al adjuntarse evidencia); solicitud de ingreso nueva.
- **Envío best-effort, no bloqueante**: si Discord no responde o el webhook correspondiente no está configurado, la acción principal (crear la donación, adjuntar evidencia, registrar la solicitud, etc.) igual se completa — el envío al webhook se hace de forma que un error ahí nunca tira abajo la operación real (try/catch alrededor de la llamada HTTP, sin relanzar).
- **No reemplaza las notificaciones internas (`Notification`)** — es un canal adicional en paralelo, mismo criterio que Etapa 43 ("capa adicional, no sustituto").

#### [48.1] Backend: servicio de envío a Discord + configuración de los dos webhooks
- **Estado:** [x] Hecho
- **Descripción:** migración que agrega `discordWebhookUrl String?` y `discordWebhookAccionesUrl String?` a `ClanSettings`. Nuevo `DiscordNotifierService` con métodos `enviarGeneral(mensaje: string)` y `enviarAccionAdmin(mensaje: string)`, cada uno hace `POST` al webhook correspondiente (si está configurado) usando `fetch`/`axios`, envueltos en try/catch que solo loguea el error sin relanzar. Se invoca `enviarGeneral` desde los mismos puntos donde ya se crea una `Notification` interna para donaciones/multas/sorteos; se invoca `enviarAccionAdmin` desde `donations.service.ts#attachEvidence` (o donde quede la evidencia lista para revisión) y desde el flujo de registro de un usuario nuevo (`users.service.ts`, alta en estado pendiente de aprobación) — revisar ambos servicios antes de decidir el mejor punto de inyección, evitar duplicar la lista de "cuándo notificar" en dos lugares distintos.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` y el contenedor corriendo, configurar ambos webhooks reales apuntando a dos canales de prueba distintos (ej. un servidor de Discord propio), disparar una donación pendiente de revisión y una solicitud de ingreso nueva, confirmar que cada una llega al canal correcto y no al otro. Confirmar que sin ningún webhook configurado el flujo normal sigue funcionando sin error.
- **Prueba unitaria:** `discord-notifier.service.spec.ts` — construye el mensaje esperado por tipo de evento; cada método llama solo a su webhook correspondiente; no lanza si el `POST` falla; no intenta enviar si el webhook correspondiente no está configurado.

#### [48.2] Frontend: campos para configurar los dos webhooks en "Configuración del clan"
- **Estado:** [x] Hecho
- **Descripción:** en la pantalla donde ya se edita `ClanSettings` (`teamspeakUrl`/`discordUrl`/etc.), agregar los campos `discordWebhookUrl` ("Webhook de Discord — avisos generales") y `discordWebhookAccionesUrl` ("Webhook de Discord — requiere tu acción"), con texto de ayuda que aclare la diferencia entre ambos. Admin/super admin only (mismo guard que el resto de esa pantalla).
- **Verificación:** configurar ambos webhooks desde la pantalla, confirmar que persisten por separado y que cada evento posterior llega al canal correcto.
- **Prueba unitaria:** test de componente — ambos campos nuevos se envían correctamente al guardar, de forma independiente.

**Definición de hecho de la etapa:** un admin puede configurar dos webhooks de Discord para el clan — uno general y uno específico para lo que requiere su acción —, y a partir de ahí las donaciones pendientes de revisión y las solicitudes de ingreso llegan al canal de "acción del administrador", mientras que avisos más generales (donaciones/multas nuevas, sorteos) llegan al canal general, sin depender de que alguien abra la app.

---

## Etapa 49 — Aviso al jugador recién logueado de que su acceso está pendiente de aprobación

**Origen:** pedido de la usuaria. Hoy, un jugador nuevo que se loguea con Google por primera vez queda en estado `PENDIENTE` (`User.estado`, default en `schema.prisma`) y el backend ya bloquea la mayoría de acciones vía `ApprovedGuard` (`Tu ingreso al clan todavía no fue aprobado por un administrador.`) — pero el frontend no distingue este caso: `RoleRedirect.tsx` redirige a `/inicio` sin mirar `estado`, y `GET /auth/me` (`AuthController#me`) no tiene `ApprovedGuard`, así que responde igual para un usuario pendiente. El jugador termina en una pantalla de inicio que no le explica nada, sin saber que tiene que avisarle a alguien.

**Diseño propuesto:**

- **`RoleRedirect.tsx` distingue `data.estado`:** si es `PENDIENTE`, en vez de navegar a `/inicio`, muestra la ventana de aviso (no navega a ninguna pantalla funcional del sistema, para no exponer secciones que de todos modos van a fallar contra el backend).
- **Ventana/modal informativo**, no descartable con una acción trivial (sin botón "cerrar" que lleve a una pantalla rota) — el único camino hacia adelante es cerrar sesión y volver a entrar una vez aprobado. Mensaje: algo como *"Tu cuenta fue creada, pero todavía no tiene acceso aprobado. Avisale a un administrador del clan para que apruebe tu ingreso."* Incluye un botón "Cerrar sesión".
- **Reutiliza el componente de diálogo existente** (Radix, mismo usado en `ConfirmDialog`) en vez de crear un sistema de modales nuevo, o una pantalla dedicada de layout simple si el patrón de `ConfirmDialog` no encaja bien para un caso "siempre abierto, sin trigger" — evaluar cuál encaja mejor al implementar.
- **No es una tarea de backend**: el bloqueo real ya existe (`ApprovedGuard`); esto es puramente UX para que el jugador entienda por qué no puede hacer nada todavía, en vez de ver una pantalla vacía o errores sueltos.

#### [49.1] Frontend: pantalla/ventana de "acceso pendiente de aprobación"
- **Estado:** [x] Hecho
- **Descripción:** `UserStatus` tiene cuatro valores (`PENDIENTE`, `APROBADO`, `RECHAZADO`, `DESACTIVADO`) — esta etapa solo cubre `PENDIENTE` (recién registrado, esperando revisión); `RECHAZADO`/`DESACTIVADO` quedan fuera de alcance (podrían necesitar su propio mensaje en una tarea aparte, no asumir el mismo texto). `RoleRedirect.tsx` verifica `data.estado === 'PENDIENTE'` y en ese caso renderiza el aviso en vez de navegar a `/inicio`. Componente nuevo (ej. `PendingApprovalNotice.tsx`) con el mensaje y un botón "Cerrar sesión" que llama a `clearToken()` y navega a `/`.
- **Verificación:** con un usuario de prueba recién creado (estado `PENDIENTE` real en la base local), loguearse con un JWT válido y confirmar que aparece el aviso en vez del inicio; confirmar que tras aprobar al usuario (`PATCH /users/:id/approve`) y volver a entrar, ya accede normalmente a `/inicio`.
- **Prueba unitaria:** `RoleRedirect.test.tsx` — con `estado: 'PENDIENTE'` muestra el aviso y no navega a `/inicio`; con `estado: 'APROBADO'` navega a `/inicio` como hoy. Test de componente para `PendingApprovalNotice` (el botón cierra sesión y redirige a `/`).

**Definición de hecho de la etapa:** un jugador que se loguea con Google por primera vez, y todavía no fue aprobado por un administrador, ve de inmediato un aviso claro pidiéndole que le avise a su administrador para que apruebe su acceso — no llega a una pantalla de inicio vacía o rota.

---

## Etapa 50 — Rediseño del ranking de sorteos: tabla ordenada, barra de progreso, visibilidad para jugadores y top 10 en Inicio

**Origen:** pedido de la usuaria. Hoy el ranking de participantes de un sorteo (`RaffleDetailPage.tsx`) se muestra como un listado (`<ol>`) simple, y el progreso hacia el próximo ticket se muestra como texto ("te faltan 9.000.000 ORO para tu próximo ticket"). Además, la pantalla de administración de sorteos (`/sorteos`) solo está en el `Sidebar` para admin/super admin — un jugador no tiene ningún punto de entrada en el menú para ver la lista de sorteos, aunque el backend (`GET /sorteos/publicados`, `GET /sorteos/:id`, `GET /sorteos/:id/participantes`) ya lo permite vía `@Roles(Role.JUGADOR, Role.ADMIN)`. Tampoco existe hoy una forma de ocultar un sorteo ya publicado de la vista de los jugadores sin tocar su `estado` (que además dispara notificaciones/anuncios si se vuelve a publicar).

**Diseño propuesto:**

- **Tabla ordenada en vez de listado:** el backend ya devuelve los participantes de tipo `TICKETS`/`RANKING` ordenados de mayor a menor (`raffles.service.ts`, `.sort((a, b) => b.tickets - a.tickets)` / `.sort((a, b) => b.valor - a.valor)`) — el cambio es puramente de presentación en el frontend, reemplazar el `<ol>` por el componente `DataTable` ya usado en el resto del sistema. `AZAR` no tiene una métrica de "quién lleva más" (es un sorteo por participación, no por puntaje), así que ese caso puede mantenerse como listado simple o como tabla sin orden de ranking — decidir al implementar cuál resulta más claro.
- **Barra de progreso en vez de texto:** en vez de "(te faltan 9.000.000 ORO para tu próximo ticket)", mostrar una barra de progreso visual con el texto "5.000.000 / 14.000.000" (formateado con `formatMonto`) dentro de la barra, representando el monto acumulado en el ciclo actual contra el monto total necesario para el próximo ticket. Esto requiere que el backend exponga el monto acumulado actual del ciclo (hoy solo devuelve lo que falta, no el total ni el acumulado) — sub-tarea de backend antes de la de frontend.
- **Visibilidad independiente del `estado` del sorteo:** nuevo campo (ej. `Sorteo.visibleParaJugadores`), por defecto `true` para no ocultar retroactivamente sorteos ya publicados. Un admin puede ocultar/mostrar un sorteo `PUBLICADO`/`EN_CURSO`/`FINALIZADO` a los jugadores sin cambiar su ciclo de vida ni volver a disparar notificaciones/anuncios (a diferencia de `publicar()`, que si se revirtiera y volviera a ejecutarse re-notificaría a todo el clan). No aplica a `BORRADOR`, que ya es invisible para jugadores por su propio estado.
- **Punto de entrada para jugadores:** nueva pantalla (o vista simplificada de la existente) listando los sorteos visibles, con un ítem nuevo en `JUGADOR_ITEMS` del `Sidebar.tsx`. Cada fila enlaza a `/sorteos/:id`, ya accesible para jugadores.
- **Top 10 en Inicio:** junto al `RaffleCountdown` ya existente (que ya elige el sorteo "vigente" más relevante vía `getRelevantSorteo`), mostrar el top 10 de participantes de ese mismo sorteo cuando sea de tipo `TICKETS`/`RANKING` (no aplica a `AZAR`), reutilizando `GET /sorteos/:id/participantes` recortado a los primeros 10.
- **Listado de participantes debe incluir absolutamente todos los barcos activos, no solo los que ya califican:** hoy `participantesTickets` (`raffles.service.ts`) excluye explícitamente a los barcos con 0 tickets (`.filter((ship) => (ticketsPorBarco.get(ship.id) ?? 0) > 0)`, con un comentario que dice literalmente "Solo participan (aparecen en el listado) barcos con al menos 1 ticket") y `participantesRanking` solo incluye barcos que tienen al menos una donación aprobada en el rango (nace de un `groupBy`, así que un barco sin ninguna donación nunca aparece). Ambos deben listar **todos** los barcos de un jugador con cuenta activa (mismo criterio ya usado en `findBarcosAprobados()`: `user.estado === 'APROBADO'`), mostrando `0` tickets/valor cuando corresponda, en vez de omitirlos. `participantesAzar` ya cumple esto cuando `incluirTodosLosBarcos` está activo, no necesita cambios.
- **Nota de alcance heredada (multi-clan):** igual que las Etapas 47/48, diseñar sin asumir "un solo clan" donde sea barato hacerlo, sin construir aislamiento multi-tenant real todavía.

#### [50.1] Backend: campo de visibilidad para jugadores, independiente del `estado` del sorteo
- **Estado:** [x] Hecho
- **Descripción:** migración que agrega `visibleParaJugadores Boolean @default(true)` a `model Sorteo`. Extender el endpoint de edición existente (`PATCH /sorteos/:id`) para aceptar el campo, o agregar uno dedicado si mezclar visibilidad con la edición completa del sorteo (premios/reglas/etc.) complica el formulario — decidir al implementar. `findPublicados()` (y cualquier otra consulta que ya filtre por `estado` para jugadores) debe filtrar también por `visibleParaJugadores: true`.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` y el contenedor corriendo, ocultar un sorteo `PUBLICADO` de prueba y confirmar que `GET /sorteos/publicados` deja de devolverlo mientras sigue apareciendo en `GET /sorteos` (admin). Confirmar que un jugador no puede leer el detalle de un sorteo oculto (`GET /sorteos/:id`) si corresponde restringirlo, o documentar explícitamente si el detalle sigue accesible por link directo aunque no liste en "publicados".
- **Prueba unitaria:** `raffles.service.spec.ts` — `findPublicados()` excluye sorteos con `visibleParaJugadores: false`; el endpoint de actualización persiste el campo correctamente.

#### [50.2] Backend: progreso completo hacia el próximo ticket (acumulado actual + total), no solo lo que falta
- **Estado:** [x] Hecho
- **Descripción:** extender `participantesTickets` (`raffles.service.ts`) para devolver, por cada regla aplicable, el monto acumulado dentro del ciclo actual y el total requerido (`montoPorTicket`) — no solo `faltanParaProximoTicket`. Mantener el dato de "falta" si sigue siendo útil, o reemplazarlo por el par actual/total (el frontend puede derivar "falta" de `total - actual` si hiciera falta en algún lado).
- **Verificación:** con datos reales de prueba, confirmar que `GET /sorteos/:id/participantes` de un sorteo `TICKETS` devuelve el acumulado y el total coincidentes con lo calculado a mano a partir de las donaciones aprobadas del barco en el rango de la regla.
- **Prueba unitaria:** `raffles.service.spec.ts` — el acumulado y el total son correctos para una regla; correctos cuando el barco combina más de una regla (ej. oro + perlas); el acumulado se resetea a 0 justo después de completar un ticket.

#### [50.3] Frontend: admin puede alternar la visibilidad de un sorteo publicado
- **Estado:** [x] Hecho
- **Descripción:** en la pantalla de administración de sorteos (`RafflesPage.tsx`), agregar un control (checkbox/toggle "Visible para jugadores") para sorteos `PUBLICADO`/`EN_CURSO`/`FINALIZADO` (no se muestra para `BORRADOR`, que ya no es visible por su propio estado). Llama al endpoint de `[50.1]`.
- **Verificación:** alternar la visibilidad desde la pantalla, confirmar que el cambio persiste al recargar y que un jugador deja de/vuelve a ver el sorteo en su listado (una vez implementado `[50.6]`).
- **Prueba unitaria:** test de componente — el control llama al endpoint con el valor correcto; refleja el estado actual del sorteo.

#### [50.4] Frontend: tabla ordenada de participantes en el detalle del sorteo
- **Estado:** [x] Hecho
- **Descripción:** en `RaffleDetailPage.tsx`, reemplazar el `<ol>` de participantes por el componente `DataTable` ya usado en el resto del sistema, con columnas barco/ID de cuenta/tickets o valor de ranking (según el tipo de sorteo). El orden descendente ya viene del backend para `TICKETS`/`RANKING`; para `AZAR` evaluar si conviene mantener el listado simple actual (sin métrica de ranking) en vez de forzar una tabla sin orden significativo.
- **Verificación:** con datos reales de prueba, confirmar visualmente (sin navegador headless disponible: verificar con tests de componente + revisión de la forma de los datos) que la tabla muestra los participantes ordenados de mayor a menor.
- **Prueba unitaria:** test de componente — la tabla renderiza los participantes en el orden recibido, con las columnas correctas según el tipo de sorteo.

#### [50.5] Frontend: barra de progreso hacia el próximo ticket
- **Estado:** [x] Hecho
- **Descripción:** reemplaza el texto "(te faltan X para tu próximo ticket)" en `RaffleDetailPage.tsx` por una barra de progreso visual (ej. un contenedor con un relleno de ancho `actual/total * 100%`) con el texto "{actual} / {total}" (`formatMonto`) dentro de la barra, usando el dato nuevo de `[50.2]`. Si un barco tiene más de una regla aplicable simultánea (ej. oro + perlas), mostrar una barra por regla, mismo criterio que el texto actual (que ya las lista separadas).
- **Verificación:** con datos reales de prueba, confirmar que el ancho relativo de la barra y el texto "actual/total" coinciden con lo esperado para distintos escenarios (recién empezado el ciclo, a mitad, a punto de completar un ticket).
- **Prueba unitaria:** test de componente — el ancho/porcentaje de la barra y el texto se calculan correctamente a partir de `actual`/`total`; se muestra una barra por cada regla aplicable.

#### [50.6] Frontend: pantalla de "Sorteos" visible para jugadores
- **Estado:** [x] Hecho
- **Descripción:** nueva entrada en `JUGADOR_ITEMS` del `Sidebar.tsx` ("Sorteos"), apuntando a una pantalla que liste los sorteos visibles para jugadores (`GET /sorteos/publicados`, ya filtrado por `estado`+`visibleParaJugadores` desde `[50.1]`). Evaluar si conviene reusar `RafflesPage.tsx` con una vista de solo lectura para jugadores (sin las acciones de administración) o crear una pantalla nueva más simple — decidir al implementar. Cada fila enlaza a `/sorteos/:id`, ya accesible para jugadores por el guard existente.
- **Verificación:** como jugador, confirmar que la pantalla nueva lista los sorteos visibles y que un sorteo oculto (`[50.3]`) no aparece.
- **Prueba unitaria:** test de componente — lista los sorteos devueltos por la API; cada fila enlaza a la ruta de detalle correcta.

#### [50.7] Frontend: top 10 del sorteo vigente visible en Inicio
- **Estado:** [x] Hecho
- **Descripción:** en `HomePage.tsx`, junto al `RaffleCountdown` existente, mostrar el top 10 de participantes del sorteo "vigente" (mismo criterio de `getRelevantSorteo` ya usado para elegir qué sorteo destacar en el countdown) cuando sea de tipo `TICKETS`/`RANKING` (no aplica a `AZAR`, que no tiene ranking). Reutiliza `GET /sorteos/:id/participantes`, recortado a los primeros 10 en el frontend (o agregar un parámetro de límite si conviene no traer la lista completa).
- **Verificación:** con un sorteo `TICKETS`/`RANKING` publicado y visible, confirmar que Inicio muestra el top 10 correcto; confirmar que no se muestra nada si el sorteo vigente es `AZAR` o no hay ninguno.
- **Prueba unitaria:** test de componente — muestra el top 10 ordenado para `TICKETS`/`RANKING`; no muestra nada para `AZAR` o sin sorteo vigente.

#### [50.8] Backend: el listado de participantes debe incluir todos los barcos con cuenta activa, no solo los que ya califican
- **Estado:** [x] Hecho
- **Descripción:** `participantesTickets` (`raffles.service.ts`) hoy filtra explícitamente los barcos con 0 tickets (`.filter((ship) => (ticketsPorBarco.get(ship.id) ?? 0) > 0)`) — quitar ese filtro y usar `findBarcosAprobados()` como base (igual que ya hace `participantesAzar`), devolviendo `tickets: 0` y `faltanParaProximoTicket`/progreso (`[50.2]`) igual para los barcos sin actividad. `participantesRanking` hoy solo incluye barcos con al menos una donación aprobada en el rango (nace del resultado de un `groupBy`, que nunca incluye un barco con 0 donaciones) — reescribir para partir también de `findBarcosAprobados()` y completar `valor: 0` para los que no tengan conteo. `participantesAzar` ya incluye todos los barcos activos cuando `incluirTodosLosBarcos` está activo, no requiere cambios. En los tres casos, "cuenta activa" es el mismo criterio ya usado en `findBarcosAprobados()`: `user.estado === 'APROBADO'`.
- **Verificación:** con datos reales de prueba, confirmar que un barco aprobado sin ninguna donación en el rango aparece igual en `GET /sorteos/:id/participantes` con `tickets: 0`/`valor: 0`, tanto para un sorteo `TICKETS` como `RANKING`.
- **Prueba unitaria:** `raffles.service.spec.ts` — un barco sin donaciones aparece en el listado con `tickets: 0` (`TICKETS`) y `valor: 0` (`RANKING`); un barco de un jugador no aprobado (`PENDIENTE`/`RECHAZADO`/`DESACTIVADO`) sigue sin aparecer.

**Definición de hecho de la etapa:** un jugador puede ver, desde el menú lateral, la lista de sorteos visibles y su detalle con un ranking en tabla que incluye a todos los barcos con cuenta activa (no solo a los que ya tienen actividad), ordenado de mayor a menor, con una barra de progreso visual hacia el próximo ticket; un admin puede ocultar/mostrar un sorteo publicado a los jugadores sin alterar su ciclo de vida ni volver a notificar al clan; el top 10 del sorteo vigente aparece directamente en Inicio.

---

## Etapa 51 — Sorteo: resultados "al agua" configurables antes del ganador real, y modal de celebración con cañones

**Origen:** pedido de la usuaria. Hoy `RaffleDrawPage.tsx` gira la ruleta una sola vez por click en "Girar la ruleta": el backend (`sortear()` en `raffles.service.ts`) elige un ganador ponderado y lo persiste directamente como `SorteoGanador` en estado `VALIDO`. Existe además un botón manual "Tirar al agua" (`tirarAlAgua()`) que anula el ganador vigente de un premio ya asignado, dejándolo disponible para volver a sortear — pero es una acción separada que el admin dispara a mano después de ver el resultado, no algo que ocurra automáticamente como parte de un mismo giro. La usuaria pide dos cosas distintas sobre este mismo flujo:
1. Poder configurar, por premio, una cantidad **N** de resultados que se descarten automáticamente antes de que el giro que sí cuenta como ganador real ocurra (ej. N=2 → 1er giro se cancela solo, 2do giro se cancela solo, 3er giro es el ganador real, todo dentro de una misma acción "Girar la ruleta").
2. Cuando la ruleta termina de girar y hay un ganador real, mostrarlo en un modal (no en el `<div>` de celebración actual) con una animación de cañones alrededor disparando balas de cañón hacia el nombre del jugador ganador.

**Diseño propuesto:**

- **Persistencia de N:** nuevo campo `SorteoPremio.cantidadAlAgua Int @default(0)`, editable desde el mismo formulario donde se definen los premios de un sorteo (`RafflesPage.tsx`, sección "Premios" del `useFieldArray`), junto a nombre/descripción/imagen. `0` (el default) preserva el comportamiento actual: un solo giro, sin descartes.
- **Reutilizar `sortear`/`tirarAlAgua`, sin nueva lógica de sorteo en el backend:** el backend ya soporta re-sortear un premio después de anular su ganador vigente (es exactamente lo que hace hoy el botón manual "Tirar al agua"). La secuencia de N descartes automáticos se orquesta en el **frontend**, en `RaffleDrawPage.tsx`: al girar un premio con `cantidadAlAgua = N`, repetir N veces el ciclo `sortear() → animar la ruleta hacia ese resultado → tirarAlAgua() sobre ese mismo resultado` (mostrando visualmente cada giro descartado, ej. con un cartel breve "¡al agua!" antes de continuar), y recién en la (N+1)-ésima vuelta hacer `sortear()` sin el `tirarAlAgua()` posterior, dejando ese resultado como el ganador real y disparando el modal de celebración de `[51.2]`. Si `cantidadAlAgua = 0`, el comportamiento es idéntico al actual (un solo giro, sin descartes).
- **Validación de N:** al menos acotar el rango en el formulario (ej. 0 a 5) para evitar configuraciones absurdas que dejen al admin esperando decenas de giros animados; no es necesario validarlo en el backend más allá de aceptar un entero `>= 0`, ya que el backend no ejecuta la secuencia, solo persiste el campo.
- **Modal de celebración con cañones:** reemplazar el `<div className={styles.celebration}>` actual (texto plano) por un modal real usando `@radix-ui/react-dialog` (ya es dependencia del frontend, hoy sin uso — `ConfirmDialog.tsx` usa `@radix-ui/react-alert-dialog`, pensado para confirmaciones con Cancelar/Aceptar, no para este caso). Dentro del modal, el nombre del barco ganador centrado, rodeado de 3-4 cañones (ilustrados con CSS/SVG simple, sin asset externo) que disparan una "bala" (un `<div>`/`<span>` animado vía CSS `@keyframes`, trasladándose desde cada cañón hacia el texto del nombre) al abrirse el modal. Mantener el cierre manual (botón "Cerrar") que ya existe hoy.
- **Nota de alcance:** la animación es puramente visual (CSS), sin dependencias nuevas (nada de librerías de animación tipo `framer-motion`) — ya existe precedente de animaciones CSS puras en el proyecto (`RouletteWheel` gira vía `transform`/`transitionDuration`).

#### [51.1] Backend + Frontend: cantidad configurable de resultados "al agua" antes del ganador real de un premio
- **Estado:** [x] Hecho
- **Descripción:** agregar `cantidadAlAgua Int @default(0)` a `model SorteoPremio` (migración puramente aditiva) y aceptarlo en la creación/edición de premios (`raffles.service.ts`/`raffles.controller.ts`, DTOs de crear/actualizar sorteo). En el formulario de `RafflesPage.tsx`, agregar un campo numérico "Cantidad a tirar al agua" por premio (default `0`, rango razonable ej. 0-5). En `RaffleDrawPage.tsx`, `girarRuleta(premioId)` debe leer `premio.cantidadAlAgua` y, si es mayor a 0, repetir automáticamente el ciclo sortear→animar→tirar al agua esa cantidad de veces antes del giro final que sí queda como ganador (que dispara el modal de `[51.2]` en vez del `tirarAlAgua` automático). Con `cantidadAlAgua = 0` el comportamiento es idéntico al actual.
- **Verificación:** con `docker build --no-cache -f Dockerfile .` y el contenedor corriendo, configurar un premio con `cantidadAlAgua = 2`, ejecutar "Girar la ruleta" y confirmar en la UI que ocurren 2 giros descartados automáticamente (sin intervención manual) antes de que el 3er giro quede persistido como `SorteoGanador` en estado `VALIDO` (confirmar también en la base que los 2 primeros quedaron en `ANULADO`). Confirmar que un premio con `cantidadAlAgua = 0` sigue funcionando igual que antes de esta etapa.
- **Prueba unitaria:** `raffles.service.spec.ts` — el campo `cantidadAlAgua` se persiste correctamente al crear/actualizar un sorteo, con default `0` si no se envía. Test de componente de `RaffleDrawPage` — con `cantidadAlAgua = 2` simulado, se disparan 3 llamadas a `sortearPremio` y 2 a `tirarAlAguaPremio` antes de mostrar la celebración; con `cantidadAlAgua = 0`, se dispara solo 1 llamada a `sortearPremio` y ninguna a `tirarAlAguaPremio` (comportamiento preexistente sin regresión).

#### [51.2] Frontend: modal de celebración del ganador con cañones disparando hacia su nombre
- **Estado:** [x] Hecho
- **Descripción:** reemplazar el bloque `celebracion` actual (texto plano) en `RaffleDrawPage.tsx` por un modal (`@radix-ui/react-dialog`), abierto automáticamente cuando se fija el ganador real (después de la secuencia de `[51.1]` si aplica). Dentro del modal: nombre del barco ganador destacado, con 3-4 cañones ilustrados por CSS alrededor disparando una animación de "bala" hacia el nombre al abrirse (CSS `@keyframes`, sin librerías de animación nuevas). Mantiene el botón "Cerrar" existente.
- **Verificación:** con datos reales de prueba, ejecutar un sorteo completo (con y sin `cantidadAlAgua`) y confirmar visualmente (revisión de la estructura del DOM/clases vía test de componente, sin navegador headless disponible) que el modal se abre con el ganador correcto y que los elementos de la animación (cañones/balas) están presentes.
- **Prueba unitaria:** test de componente — el modal se abre con el nombre de barco/idCuenta/premio correctos al fijarse el ganador; se cierra al hacer click en "Cerrar"; no se abre mientras la secuencia de `[51.1]` sigue en giros descartados.

**Definición de hecho de la etapa:** un admin puede configurar, por premio, cuántos resultados se descartan automáticamente antes del ganador real de un giro; al ejecutar el sorteo esa secuencia ocurre sola (sin clicks manuales de "tirar al agua") y el ganador real queda persistido igual que hoy; al terminar, el ganador se muestra en un modal con una animación de cañones disparando hacia su nombre, en vez del texto plano actual.

---

## Etapa 52 — Dashboard: separar el ranking de aportantes por moneda, y renombrar "Dashboard" a "Panel"

**Origen:** pedido de la usuaria. `DashboardPage.tsx` muestra hoy "Ranking de aportantes" como **una sola tabla combinada** de ORO y PERLAS, con una columna "Moneda" que distingue cada fila (`rankingRows` aplana `resumenQuery.data.rankingBarcos.ORO` y `.PERLAS` en un único array). El backend (`dashboard.service.ts#rankingBarcos`) **ya devuelve el ranking separado por moneda** (`rankingBarcos: Record<Moneda, RankingBarco[]>`, `RankingBarco` ya es solo `{ nombreBarco, monto }`-like, sin mezclar monedas) — el cambio pedido es puramente de presentación en el frontend, no requiere tocar el backend. Aparte, la usuaria pide renombrar la pantalla/entrada de menú "Dashboard" a "Panel" (`Sidebar.tsx` tiene la entrada duplicada en `ADMIN_ITEMS`/`JUGADOR_ITEMS`, ambas apuntando a `/dashboard`; `DashboardPage.tsx` tiene el `<h1>Dashboard</h1>`).

**Diseño propuesto:**

- **Dos rankings en vez de uno combinado:** en `DashboardPage.tsx`, reemplazar la tabla única `rankingRows` (con columna "Moneda") por dos tablas separadas, una para ORO y otra para PERLAS, cada una iterando directamente `resumenQuery.data.rankingBarcos.ORO` / `.PERLAS` (sin aplanar ni agregar el campo `moneda`). Cada tabla lleva su propio título (ej. "Ranking de aportantes (ORO)" / "Ranking de aportantes (PERLAS)") y solo dos columnas: nombre del barco y monto donado — se elimina la columna "Moneda", que deja de tener sentido al estar ya separada por tabla. Si una de las dos monedas no tiene aportantes en el rango de fechas filtrado, mostrar la tabla vacía o un mensaje breve (ej. "Sin aportantes en este rango"), no ocultar la sección completa.
- **Sin cambios de backend:** `dashboard.service.ts#rankingBarcos` y el contrato de `GET /dashboard/resumen` ya están separados por moneda, no requieren ninguna modificación para esta etapa.
- **Renombrar "Dashboard" a "Panel":** cambiar el label visible en `Sidebar.tsx` (ambas entradas, `ADMIN_ITEMS` y `JUGADOR_ITEMS`) de `"Dashboard"` a `"Panel"`, y el `<h1>Dashboard</h1>` de `DashboardPage.tsx` a `<h1>Panel</h1>`. Es un cambio de texto visible únicamente — la ruta (`/dashboard`), el nombre del componente (`DashboardPage`), el módulo backend (`dashboard`) y las claves de query (`['dashboard-resumen']`) quedan igual, ya que son identificadores internos sin impacto visible para la usuaria.

#### [52.1] Frontend: ranking de aportantes separado por moneda (dos tablas en vez de una combinada)
- **Estado:** [x] Hecho
- **Descripción:** en `DashboardPage.tsx`, quitar `RankingRow`/`rankingRows` (el aplanado ORO+PERLAS con columna `moneda`) y renderizar dos `<DataTable>` independientes, una por `resumenQuery.data.rankingBarcos.ORO` y otra por `.PERLAS`, cada una con solo columnas de nombre de barco y monto donado (sin columna "Moneda"). Mantener el gate `isAdmin` existente (la sección ya es solo-admin).
- **Verificación:** con datos reales de prueba (aportes en ORO y en PERLAS dentro del rango filtrado), confirmar que aparecen dos tablas separadas, cada una solo con los aportantes de su moneda y ordenada de mayor a menor monto (el orden ya viene del backend). Confirmar que un rango sin aportantes en una de las dos monedas no rompe la pantalla.
- **Prueba unitaria:** test de componente — se renderizan dos tablas, cada una con los datos de `rankingBarcos.ORO`/`.PERLAS` respectivamente, sin columna "Moneda"; una moneda sin datos no rompe el render.

#### [52.2] Frontend: renombrar "Dashboard" a "Panel" en el menú y el título de la pantalla
- **Estado:** [x] Hecho
- **Descripción:** cambiar el texto visible "Dashboard" → "Panel" en `Sidebar.tsx` (`ADMIN_ITEMS` y `JUGADOR_ITEMS`) y en el `<h1>` de `DashboardPage.tsx`. Es solo texto — la ruta `/dashboard`, el nombre de archivo/componente y los identificadores internos (query keys, endpoint) no cambian.
- **Verificación:** confirmar visualmente (o vía test de componente, sin navegador headless disponible) que el menú lateral y la pantalla muestran "Panel" en vez de "Dashboard", y que la navegación a `/dashboard` sigue funcionando igual.
- **Prueba unitaria:** test de componente — `Sidebar.test.tsx` verifica el label "Panel" en vez de "Dashboard"; `DashboardPage.test.tsx` verifica el `<h1>Panel</h1>`.

**Definición de hecho de la etapa:** el dashboard/panel muestra dos rankings de aportantes separados (uno por ORO, otro por PERLAS), cada uno solo con barco y monto; el menú lateral y el título de la pantalla dicen "Panel" en vez de "Dashboard".

---

## Etapa 53 — Reutilizar la tabla de participantes de sorteos en el top 10 de Inicio

**Origen:** pedido directo de la usuaria, implementado en el mismo turno (no siguió el patrón "agregá al plan" — se le preguntó explícitamente si prefería ejecutarlo ahora o dejarlo planificado, y eligió ejecutarlo ahora). `RaffleTopRanking.tsx` (agregado en `[50.7]`) mostraba el top 10 del sorteo vigente como un `<ol>`/`<li>` simple, distinto de la tabla (`DataTable` con columnas por tipo de sorteo, incluida la barra de progreso hacia el próximo ticket) que ya se usa en `RaffleDetailPage.tsx` para el listado completo de participantes. La usuaria pidió que Inicio use "la misma tabla" en vez de un listado aparte, recortada a los primeros 10.

**Diseño propuesto:**

- **Extraer la tabla a un componente compartido:** las columnas (`AZAR_COLUMNS`/`TICKETS_COLUMNS` con la barra de progreso/`RANKING_COLUMNS`) y la lógica de qué `DataTable` renderizar según `tipo` vivían duplicadas de hecho solo en `RaffleDetailPage.tsx` — se extraen a un componente nuevo `RaffleParticipantsTable` (`components/RaffleParticipantsTable/`) para que ambas pantallas usen exactamente la misma definición, no una copia.
- **`RaffleDetailPage.tsx`** pasa a consumir el componente compartido en vez de sus columnas locales, sin cambio de comportamiento visible.
- **`RaffleTopRanking.tsx`** reemplaza el `<ol>`/`<li>` por el mismo componente compartido, recortando `participantes` a los primeros 10 antes de pasarlos (se mantiene la tabla completa, con buscador/exportación/paginación incluidos — es literalmente "la misma tabla", no una versión reducida).

#### [53.1] Frontend: componente compartido `RaffleParticipantsTable` + reemplazo del top 10 en Inicio
- **Estado:** [x] Hecho
- **Descripción:** nuevo componente `RaffleParticipantsTable` que centraliza las columnas por tipo de sorteo (con la barra de progreso hacia el próximo ticket para `TICKETS`) y la selección de `DataTable` según `data.tipo`. `RaffleDetailPage.tsx` y `RaffleTopRanking.tsx` lo consumen ambos; `RaffleTopRanking.tsx` le pasa los participantes ya recortados a los primeros 10.
- **Verificación:** suite de componente (`RaffleParticipantsTable.test.tsx` nuevo, `RaffleDetailPage.test.tsx`/`RaffleTopRanking.test.tsx` sin regresiones) + `tsc -b --force`/`eslint`/`npm run build` limpios + `docker build --no-cache -f Dockerfile .` exitoso + frontend/backend re-verificados en vivo tras un reinicio de Docker Desktop a mitad de turno.
- **Prueba unitaria:** `RaffleParticipantsTable.test.tsx` (4 casos: columnas de `TICKETS` con progreso, `RANKING` con valor, `AZAR` solo barco/ID, mensaje vacío). 1 assertion ajustada en `RaffleTopRanking.test.tsx` (el texto "N ticket(s)" del `<ol>` anterior pasa a ser el valor crudo de la columna "Tickets").

**Definición de hecho de la etapa:** Inicio muestra el top 10 del sorteo vigente usando la misma tabla (mismas columnas, misma barra de progreso, mismo buscador/exportación) que la pantalla de detalle de un sorteo, en vez de un listado aparte.

---

## Etapa 54 — Top 10 de "por tickets" en Inicio: el progreso hacia el primer ticket debe contar para el corte, no solo los tickets ya ganados

**Origen:** pedido de la usuaria sobre la Etapa 53 recién cerrada. Hoy `participantesTickets` (`raffles.service.ts`) ordena a los barcos únicamente por `tickets` ganados (`.sort((a, b) => b.tickets - a.tickets)`), sin ningún criterio de desempate — entre barcos empatados en `0` tickets (la inmensa mayoría al principio de un sorteo), el orden que queda es el que devuelve `findBarcosAprobados()`, sin relación con qué tan cerca está cada uno de ganar su primer ticket. Como el top 10 de Inicio (`RaffleTopRanking.tsx`, `[50.7]`/`[53.1]`) es simplemente `slice(0, 10)` sobre ese arreglo, un barco con **0 tickets pero 90% de progreso** hacia el primero puede quedar afuera del top 10 mientras que otro con **0 tickets y 0% de progreso** entra, solo por el orden arbitrario de empate.

**Diseño propuesto:**

- **Desempate por progreso en el propio `participantesTickets` (backend), no un parche solo en el frontend de Inicio:** es la fuente de verdad que ya consume tanto `RaffleDetailPage.tsx` como `RaffleTopRanking.tsx` a través de `RaffleParticipantsTable` (`[53.1]`) — corregir el orden ahí beneficia a ambas pantallas con un solo cambio, en vez de reordenar de nuevo en el frontend solo para el widget de Inicio.
- **Métrica de desempate:** por barco, tomar el **mayor porcentaje de avance** (`actual / total`) entre todas las reglas de `progresoProximoTicket` aplicables (un barco puede combinar oro y perlas; usar el máximo entre monedas, no la suma, para no penalizar a quien solo dona en una). Ordenar primero por `tickets` descendente y, a igualdad de `tickets`, por ese porcentaje descendente.
- **Sin cambios de contrato:** `progresoProximoTicket` ya viaja en la respuesta (`[50.2]`), no hace falta agregar ningún campo nuevo — el cálculo del desempate se hace con datos que el frontend ya recibe, así que tampoco hace falta tocar `RaffleParticipantsTable.tsx`/`RaffleTopRanking.tsx` más allá de que el nuevo orden ya viene resuelto desde el backend.
- **Alcance:** este cambio de orden aplica al tipo `TICKETS` únicamente — `RANKING` ya ordena por un valor propio (`valor`, cantidad de donaciones) sin el concepto de "progreso hacia lo próximo", y `AZAR` no tiene ranking.

#### [54.1] Backend: `participantesTickets` desempata por progreso hacia el próximo ticket, no solo por tickets ganados
- **Estado:** [x] Hecho
- **Descripción:** en `participantesTickets` (`raffles.service.ts`), reemplazar `.sort((a, b) => b.tickets - a.tickets)` por un sort que primero compare `tickets` descendente y, en caso de empate, compare el mayor porcentaje (`actual/total`) entre las reglas de `progresoProximoTicket` de cada barco, descendente. Extraer ese cálculo de "mayor porcentaje" a una función auxiliar reutilizable (o inline si resulta más simple), evitando repetir la división en cada comparación del sort.
- **Verificación:** con datos reales de prueba, dos barcos con `0` tickets y una donación que deja a uno en ~10% de su próximo ticket y a otro en ~90%, confirmar que `GET /sorteos/:id/participantes` devuelve primero al de 90%. Confirmar que un barco con más tickets sigue apareciendo antes que uno con menos, sin importar el progreso (el desempate por progreso solo aplica a igualdad de tickets).
- **Prueba unitaria:** `raffles.service.spec.ts` — dos barcos con `0` tickets y distinto progreso quedan ordenados por progreso descendente; un barco con más tickets queda primero aunque tenga menos progreso que otro con menos tickets; con reglas combinadas oro+perlas, se usa el mayor porcentaje entre ambas monedas para el desempate.

**Definición de hecho de la etapa:** en un sorteo `TICKETS`, el top 10 de Inicio (y el listado completo de `RaffleDetailPage`) muestran primero a los barcos con más tickets y, entre empatados, a los que están más cerca de ganar su próximo ticket — un barco con progreso real hacia su primer ticket ya no queda arbitrariamente afuera del top 10 frente a otro sin ningún avance.
