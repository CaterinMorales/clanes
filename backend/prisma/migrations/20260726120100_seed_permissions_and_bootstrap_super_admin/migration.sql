-- Seed del catálogo de permisos: una fila por cada acción que hoy exige
-- @Roles(Role.ADMIN) en el código (relevado con `grep -rn "@Roles(Role.ADMIN)"`
-- sobre backend/src), para que el estado inicial de RolePermission reproduzca
-- 1:1 el comportamiento actual (todo lo que hoy es admin-only sigue siéndolo).
INSERT INTO "Permission" ("id", "clave", "etiqueta", "descripcion") VALUES
  (gen_random_uuid()::text, 'usuarios.pendientes.ver', 'Ver solicitudes de ingreso pendientes', 'GET /users/pending'),
  (gen_random_uuid()::text, 'usuarios.aprobar', 'Aprobar solicitud de ingreso', 'PATCH /users/:id/approve'),
  (gen_random_uuid()::text, 'usuarios.rechazar', 'Rechazar solicitud de ingreso', 'PATCH /users/:id/reject'),
  (gen_random_uuid()::text, 'usuarios.desactivar', 'Desactivar jugador', 'PATCH /users/:id/deactivate'),
  (gen_random_uuid()::text, 'usuarios.activar', 'Reactivar jugador', 'PATCH /users/:id/activate'),
  (gen_random_uuid()::text, 'enemigos.crear', 'Crear enemigo', 'POST /enemies'),
  (gen_random_uuid()::text, 'enemigos.editar', 'Editar enemigo', 'PATCH /enemies/:id'),
  (gen_random_uuid()::text, 'enemigos.eliminar', 'Eliminar enemigo', 'DELETE /enemies/:id'),
  (gen_random_uuid()::text, 'anuncios.crear', 'Crear anuncio', 'POST /announcements'),
  (gen_random_uuid()::text, 'anuncios.editar', 'Editar anuncio', 'PATCH /announcements/:id'),
  (gen_random_uuid()::text, 'anuncios.eliminar', 'Eliminar anuncio', 'DELETE /announcements/:id'),
  (gen_random_uuid()::text, 'multas.crear', 'Registrar multa', 'POST /fines'),
  (gen_random_uuid()::text, 'donaciones.crear', 'Registrar donación directa', 'POST /donations'),
  (gen_random_uuid()::text, 'donaciones.pendientes.ver', 'Ver donaciones pendientes', 'GET /donations/pending'),
  (gen_random_uuid()::text, 'donaciones.ver', 'Ver todas las donaciones', 'GET /donations'),
  (gen_random_uuid()::text, 'donaciones.aprobar', 'Aprobar donación', 'PATCH /donations/:id/approve'),
  (gen_random_uuid()::text, 'donaciones.rechazar', 'Rechazar donación', 'PATCH /donations/:id/reject'),
  (gen_random_uuid()::text, 'barcos.editar', 'Editar cualquier cuenta/barco', 'PATCH /ships/:id'),
  (gen_random_uuid()::text, 'configuracionClan.editar', 'Editar configuración del clan', 'PATCH /clan-settings'),
  (gen_random_uuid()::text, 'eventos.crear', 'Crear evento', 'POST /events'),
  (gen_random_uuid()::text, 'eventos.crearDiseno', 'Agregar diseño a un evento', 'POST /events/:id/designs'),
  (gen_random_uuid()::text, 'eventos.editar', 'Editar evento', 'PATCH /events/:id'),
  (gen_random_uuid()::text, 'reglasDonacion.ver', 'Ver reglas de donación', 'GET /donation-rules'),
  (gen_random_uuid()::text, 'reglasDonacion.crear', 'Crear regla de donación', 'POST /donation-rules'),
  (gen_random_uuid()::text, 'retornos.verResumen', 'Ver resumen de retornos', 'GET /returns/summary'),
  (gen_random_uuid()::text, 'retornos.crear', 'Registrar retorno', 'POST /returns'),
  (gen_random_uuid()::text, 'disenos.editar', 'Editar diseño', 'PATCH /designs/:id'),
  (gen_random_uuid()::text, 'disenos.eliminar', 'Eliminar diseño', 'DELETE /designs/:id'),
  (gen_random_uuid()::text, 'disenos.marcarGanadores', 'Marcar ganadores de un diseño', 'POST /designs/:id/winners'),
  (gen_random_uuid()::text, 'disenos.armarCola', 'Armar cola de turnos de un diseño', 'POST /designs/:id/queue'),
  (gen_random_uuid()::text, 'disenos.resolverTurno', 'Resolver turno de la cola', 'PATCH /designs/:id/queue/turno'),
  (gen_random_uuid()::text, 'disenos.verReclamos', 'Ver reclamos de diseños ganados', 'GET /designs/:id/winners/claims'),
  (gen_random_uuid()::text, 'disenos.resolverReclamo', 'Aprobar/rechazar reclamo de diseño ganado', 'PATCH /designs/:id/winners/claims/:claimId');

-- Réplica del estado actual: ADMIN tiene habilitados todos los permisos recién
-- creados; JUGADOR no tiene ninguno (mismo comportamiento que @Roles(Role.ADMIN) hoy).
INSERT INTO "RolePermission" ("id", "role", "permissionId")
SELECT gen_random_uuid()::text, 'ADMIN', "id" FROM "Permission";

-- Bootstrap: promueve al usuario ADMIN aprobado más antiguo a SUPER_ADMIN, para
-- que el sistema nunca quede sin ningún super administrador tras esta migración.
UPDATE "User"
SET "rol" = 'SUPER_ADMIN'
WHERE "id" = (
  SELECT "id" FROM "User"
  WHERE "rol" = 'ADMIN' AND "estado" = 'APROBADO'
  ORDER BY "createdAt" ASC
  LIMIT 1
);
