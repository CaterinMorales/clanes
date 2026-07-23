## Funcionalidades del prototipo

**1. Autenticación con Google.** Pantalla de acceso con botón "Continuar con Google"; en el prototipo se simula con selección de cuentas de ejemplo.

**2 y 3. Registro de barco(s).** Tras iniciar sesión por primera vez, el jugador declara uno o varios ID de cuenta del juego, indicando el nombre del barco asociado a cada ID. El formulario permite agregar o quitar filas dinámicamente.

**4. Aprobación de ingreso al clan.** Pantalla exclusiva de administración con el listado de solicitudes pendientes (nombre, correo, barcos declarados) y acciones de aceptar o rechazar. Al aceptar, el jugador pasa a estado "aprobado" y desbloquea el resto de la interfaz.

**5. Listado y administración de jugadores.** Tabla con nombre del jugador, nombre del barco, ID de barco, nivel de mapa (editable por admin), y checks de "full cañones" y "full mástiles" (editables por admin, de solo lectura para jugadores).

**6. Listado de donaciones del clan.** Vista tabular con monto, moneda, fecha, motivo, tipo (opcional/obligatoria/multa) y estado (pendiente/aprobada/rechazada), con filtros por tipo y estado.

**7. Solicitud de donación.** Los administradores pueden registrar una donación ya comprobada (queda aprobada automáticamente). Los jugadores solicitan una donación adjuntando una imagen como evidencia; queda en estado pendiente hasta revisión.

**8. Aprobación o rechazo de solicitudes.** Pantalla de revisión donde el admin ve las solicitudes de jugadores con su evidencia y puede aprobar o rechazar; el rechazo exige ingresar un motivo, visible luego para el jugador.

**9. Donaciones obligatorias y multas.**
- *Obligatoria por nivel:* el admin define monto, moneda, motivo y una condición de nivel de mapa (mayor o igual, menor o igual, igual a). Al crear la regla, se generan automáticamente solicitudes para los jugadores que cumplen la condición.
- *Multa:* el admin define monto, moneda, motivo y fecha límite de pago, y la asigna a todos los jugadores o a una selección específica.

**10. Historial personal de donaciones.** Cada jugador visualiza todas sus donaciones (de cualquier estado), junto con comentarios de administración y el motivo de rechazo cuando aplica.

**11. Eventos y diseños.** Los administradores pueden crear eventos periódicos (torneos, temporadas especiales, etc.), cada uno con uno o más diseños/skins como recompensa. Por cada diseño se puede marcar qué jugadores ya lo ganaron; el sistema calcula automáticamente el listado de jugadores que aún faltan por ganarlo, ordenado por nivel de mapa para facilitar la priorización en el próximo evento.

**12. Listado de enemigos.** Registro de jugadores rivales identificados (nombre, ID de jugador, clan al que pertenecen y notas de observación), útil para reconocerlos en guerras de clan o eventos PvP. Los administradores pueden agregar o quitar registros; los jugadores tienen acceso de solo lectura.
