
## Posibles mejoras futuras

- Integrar autenticación real con OAuth de Google y verificación del correo del jugador contra el ID de cuenta del juego, para evitar suplantaciones.
- Sincronizar automáticamente el nivel de mapa y el estado de equipo (cañones/mástiles) mediante una API oficial del juego, si estuviera disponible, reduciendo el registro manual y el margen de error humano.
- Añadir notificaciones push o por correo cuando: una solicitud de ingreso es revisada, una donación es aprobada o rechazada, o se crea una multa con fecha límite próxima.
- Incorporar un panel de estadísticas del clan: total donado por periodo, ranking de aportantes, porcentaje de cumplimiento de obligatorias y multas, y evolución del nivel promedio del clan.
- Permitir múltiples niveles de administración (por ejemplo, "capitán" con permisos totales y "oficial" con permisos limitados a aprobar donaciones pero no expulsar jugadores).
- Registrar un historial de auditoría de cambios (quién modificó el nivel o los checks de un jugador y cuándo).
- Añadir recordatorios automáticos de multas próximas a vencer y bloqueo o alerta visual para jugadores con multas vencidas.
- Permitir adjuntar más de una imagen de evidencia por solicitud de donación, y previsualizarlas directamente en la revisión del admin.
- Exportar el listado de jugadores y el historial de donaciones a Excel o PDF para reportes periódicos del clan.
- Soporte multi-clan, para administradores que gestionan más de un clan del mismo juego desde una sola cuenta.
- Vincular cada diseño de evento con evidencia (captura de pantalla del premio obtenido) y permitir que el propio jugador reporte que ganó un diseño, sujeto a validación del admin, igual que con las donaciones.
- Definir automáticamente un orden de prioridad configurable para los "faltantes" de cada diseño (por antigüedad en el clan, por nivel, por rotación equitativa) en lugar de un único criterio fijo.
- Vincular el listado de enemigos con historial de enfrentamientos (victorias/derrotas) y con las guerras de clan en las que han aparecido, para tener contexto táctico además del simple registro de identidad.