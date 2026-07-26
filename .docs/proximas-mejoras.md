
## Posibles mejoras futuras

- Integrar verificación del correo del jugador contra el ID de cuenta del juego, para evitar suplantaciones (la autenticación en sí ya es real, vía Google OAuth2 + JWT).
- Sincronizar automáticamente el nivel de mapa y el estado de equipo (cañones/mástiles) mediante una API oficial del juego, si estuviera disponible, reduciendo el registro manual y el margen de error humano.
- Añadir notificaciones push o por correo (hoy solo existe un centro de notificaciones dentro de la propia plataforma) cuando: una solicitud de ingreso es revisada, una donación es aprobada o rechazada, o se crea una multa con fecha límite próxima.
- Incorporar un panel de estadísticas del clan: total donado por periodo, ranking de aportantes, porcentaje de cumplimiento de obligatorias y multas, y evolución del nivel promedio del clan.
- Permitir múltiples niveles de administración (por ejemplo, "capitán" con permisos totales y "oficial" con permisos limitados a aprobar donaciones pero no expulsar jugadores).
- Registrar un historial de auditoría de cambios (quién modificó el nivel o los checks de un jugador y cuándo, quién desactivó una cuenta, quién editó las fechas de un evento, quién resolvió un turno de la cola de un diseño) — cada vez más relevante a medida que se agregan acciones administrativas sensibles.
- Añadir recordatorios automáticos de multas próximas a vencer y bloqueo o alerta visual para jugadores con multas vencidas.
- Permitir adjuntar más de una imagen de evidencia por solicitud de donación, y previsualizarlas directamente en la revisión del admin.
- Soporte multi-clan, para administradores que gestionan más de un clan del mismo juego desde una sola cuenta.
- Permitir que el propio jugador se sume o se retire de la cola de turnos de un diseño (hoy solo el admin arma y resuelve la cola — ver Etapa 22), y que pueda reportar que ganó un diseño sujeto a validación del admin, igual que con las donaciones.
- Definir automáticamente un orden de prioridad configurable para la cola de turnos de cada diseño (por antigüedad en el clan, por nivel, por rotación equitativa) en lugar de que el admin la arme siempre a mano (la cola manual ya existe desde la Etapa 22; esto sería automatizar el criterio de orden).
- Permitir editar o eliminar un diseño ya creado dentro de un evento (hoy solo se pueden agregar diseños nuevos; editar el evento en sí — nombre y fechas — ya es posible desde la Etapa 24).
- Permitir que un jugador corrija o elimine una cuenta (barco) declarada por error, sin depender de un admin (relevante ahora que cada cuenta gana diseños de forma independiente — Etapa 23).
- Vincular el listado de enemigos con historial de enfrentamientos (victorias/derrotas) y con las guerras de clan en las que han aparecido, para tener contexto táctico además del simple registro de identidad.
- Completar el rollout del sistema de botones/alertas del rediseño visual (Etapa 25) a las pantallas que todavía no lo usan (`FinesPage`, `DonationsPage`, `DonationRulesPage`, `EnemiesPage`, `PendingUsersPage`, `MyDonationsPage`, entre otras) para que todo el sitio se vea consistente, no solo las pantallas representativas migradas primero.
- Sumar un favicon y un logo propios con la identidad visual pirata ya definida (paleta, imagen de fondo), para completar el rediseño más allá de botones/alertas/colores.
