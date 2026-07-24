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
- **Estado:** [ ] Pendiente
- **Descripción:** variables de entorno de producción (Google OAuth, Cloudinary, DB), dominio final, verificación de que el deploy automático desde `main` funciona.
- **Verificación:** deploy en Railway accesible públicamente, login con Google funcionando en producción, subida de imagen de evidencia llegando a Cloudinary desde el entorno productivo.
- **Prueba unitaria:** no aplica.

**Definición de hecho de la etapa:** aplicación desplegada en Railway, con dark/light funcional, vistas críticas usables en mobile, y checklist de producción completo.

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
