# Comparativa con plataformas similares del mercado

Investigación de plataformas existentes para gestión de clanes/gremios/alianzas de videojuegos (la categoría más cercana a lo que construimos: una app propia, a medida, para administrar un clan de un juego móvil — miembros, donaciones, eventos, permisos). No se encontró una plataforma genérica "todo en uno" idéntica a la nuestra (la mayoría son bots de Discord o SaaS pensados para MMOs de PC, no para juegos móviles con mecánica de "barcos"/cuentas como la nuestra), pero varias cubren funcionalidades directamente comparables.

**Plataformas relevadas:**

- **[Guild Manager](https://guildmanager.app/features)** — plataforma de gestión de gremios "Discord-native", con permisos por rol, calendario de actividades y asistencia.
- **[GuildForger](https://guildforger.online/)** — plataforma todo-en-uno: perfiles de miembro, roles/permisos, DKP (economía virtual), asistencia, reclutamiento con aprobación, notificaciones.
- **[ClashKing](https://clashk.ing/)** ([docs](https://docs.clashk.ing/clan-and-family-commands/clan-commands)) — bot/dashboard para Clash of Clans: automatiza roles, trackea donaciones y guerras directamente desde la API del juego, genera rankings y recordatorios.
- **[Donation Tracker (top.gg)](https://top.gg/bot/427301910291415051)** — bot especializado solo en donaciones para Clash of Clans: tabla en vivo de quién dona/recibe, historial persistente aunque el jugador se vaya y vuelva al clan.
- **AllianceSync** (`alliancesync.top`, mencionada en resultados de búsqueda) — herramienta para alianzas de juegos móviles de estrategia tipo *Last War: Survival* (el género más cercano al nuestro): gestión de eventos de alianza, armado de equipos, sincronización automática de roles.

## Tabla 1 — Funcionalidades que el mercado tiene y nosotros también

| Funcionalidad | Plataformas del mercado que la tienen | Cómo la tenemos nosotros |
|---|---|---|
| Gestión de miembros / roster | Guild Manager, GuildForger, ClashKing | Listado de jugadores con barcos declarados, nivel de mapa, estado de aprobación (Etapa 1-5) |
| Roles y permisos | Guild Manager ("permission-aware"), GuildForger (oficiales/trial/exclusivo), ClashKing (roles automáticos líder/co-líder/miembro) | `Role` (Admin/Jugador) con guards por endpoint; en desarrollo un tercer nivel `SUPER_ADMIN` + catálogo de permisos configurable por base de datos (Etapa 31) |
| Seguimiento de donaciones con aprobación | ClashKing, Donation Tracker (aunque estos son automáticos desde la API del juego, no manuales) | Donaciones con evidencia adjunta, estado pendiente/aprobada/rechazada, motivo de rechazo visible al jugador (Etapa 6-10) |
| Donaciones/aportes obligatorios por condición | — (no se encontró un equivalente directo; lo más cercano es el "guild bank"/DKP de GuildForger, que es de participación, no de regla automática) | Reglas de donación obligatoria por nivel de mapa, generan solicitudes automáticamente (Etapa 9) |
| Eventos / calendario de actividades | Guild Manager (calendario compartido, cupos por rol), GuildForger (scheduling, recordatorios), AllianceSync (eventos de alianza) | Eventos con diseños/recompensas asociados, cola de turnos para reclamarlos (Etapas 11, 22, 23) |
| Notificaciones/alertas | GuildForger (alertas de eventos/logros), ClashKing (recordatorios de guerra/clan games), Donation Tracker (canal en vivo) | Notificaciones in-app (aprobación de ingreso, donación aprobada/rechazada, diseño disponible) (Etapa 20-ish) |
| Registro de rivales/enemigos | — (no se encontró un equivalente explícito; lo más cercano es el "war tracking" de ClashKing, que es sobre resultados de guerra, no fichas de jugadores rivales) | Listado de enemigos identificados con nombre, ID, clan y notas (Etapa 12) |
| Anuncios/comunicación del clan | GuildForger (mensajería, foros), Guild Manager (Discord-native) | Módulo de anuncios (crear/editar/eliminar, visible a todos) |
| Historial de rol/actividad (auditoría liviana) | Guild Manager ("member, role, activity, and loot history in one view") | Historial personal de donaciones por jugador (no hay auditoría de cambios de rol/admin todavía — ver Tabla 2) |

## Tabla 2 — Funcionalidades del mercado que no tenemos, y podríamos implementar

| Funcionalidad | Quién la tiene | Por qué podría valer la pena para nosotros |
|---|---|---|
| Ranking/leaderboard de aportes o participación | ClashKing (ranking de donaciones, loot, actividad) | Ya registramos donaciones y aprobaciones; un ranking simple (top donantes, top participación en eventos) motivaría a los jugadores sin requerir datos nuevos, solo una vista agregada sobre lo que ya existe. |
| Recordatorios automáticos por vencimiento | ClashKing (recordatorios de guerra/clan games), GuildForger (alertas de eventos) | Ya existen `fechaLimite` en donaciones/multas y fechas de eventos; hoy no se avisa proactivamente cuando se acerca el vencimiento — encajaría con el sistema de notificaciones existente (agregar un job periódico que las genere). |
| Solicitud de ingreso con formulario propio / período de prueba | GuildForger (aplicaciones con aprobación, roles de "trial") | Hoy el ingreso se aprueba/rechaza en un paso; un estado intermedio "en prueba" con visibilidad limitada podría ser útil para clanes grandes, aunque es más complejidad de la que el tamaño actual del clan justifica. |
| Auditoría de acciones administrativas | Guild Manager ("historial de rol, actividad y loot en una sola vista") | Relevante especialmente para la Etapa 31 en curso (permisos/roles): un log de "quién cambió el rol de quién y cuándo" da trazabilidad si algo se configura mal, y es una extensión natural de lo que ya se está construyendo. |
| Calendario recurrente de eventos | Guild Manager (actividades recurrentes, cupos, lista de espera) | Nuestros eventos son puntuales (fecha inicio/fin); si hay eventos que se repiten periódicamente (ej. torneos semanales), evitaría recrear el evento a mano cada vez. |
| Integración con Discord (webhooks de anuncios/donaciones) | Casi todas las plataformas relevadas son Discord-native o tienen bot | El clan ya usa Discord (link en `ClanSettings`); un webhook que publique anuncios/donaciones aprobadas ahorraría tener que revisar la app para enterarse, sin duplicar lógica de negocio. |
| Economía tipo DKP / puntos de participación | GuildForger (moneda propia canjeable) | Es un salto de complejidad grande (requiere un sistema de "tienda"/canje) — se incluye acá como referencia de mercado, no como recomendación inmediata. |

## Nota metodológica

No se encontró software específicamente diseñado para juegos de "barcos"/flotas (el género exacto del clan). La comparación se hizo contra la categoría más cercana disponible públicamente: herramientas de gestión de gremios/clanes/alianzas para MMOs y juegos móviles de estrategia (4X). Las funcionalidades de la Tabla 2 están priorizadas por qué tan directamente se apoyan en modelos/tablas que ya existen en el proyecto (bajo esfuerzo relativo), no por popularidad de mercado.

Fuentes:
- [Guild Manager — Features](https://guildmanager.app/features)
- [GuildForger](https://guildforger.online/)
- [ClashKing](https://clashk.ing/)
- [ClashKing — Clan Commands](https://docs.clashk.ing/clan-and-family-commands/clan-commands)
- [Donation Tracker (top.gg)](https://top.gg/bot/427301910291415051)
