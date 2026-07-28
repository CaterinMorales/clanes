## Decisiones tomadas

### Arquitectura

- **Un solo servicio desplegado en Railway**: NestJS expone la API y además sirve el build estático del frontend (React/Vite). Se evita separar frontend y backend en dos servicios para no duplicar el costo de cómputo facturable.
- **Despliegue del frontend integrado al backend, no en un hosting estático aparte**: se descarta desplegar el frontend en un servicio externo (Vercel/Netlify/Cloudflare Pages), aun siendo más barato, porque el requerimiento es que todo el sistema esté en Railway. NestJS sirve el `dist` de Vite mediante `@nestjs/serve-static` bajo el mismo dominio y servicio que la API.
- **Base de datos como plugin dentro del mismo proyecto Railway**: PostgreSQL se agrega como addon del proyecto, sin contratar un servicio de base de datos gestionado aparte.
- **Notificaciones por polling, no WebSockets**: el módulo de notificaciones persiste registros en tabla y el frontend consulta periódicamente. Se descarta mantener conexiones persistentes por el bajo volumen de usuarios esperado (un clan) y el consumo de recursos constante que implicarían.
- **Imágenes fuera de la base de datos**: las evidencias de donación no se guardan como binario en Postgres ni en disco del servidor; se suben a un storage externo y solo se persiste la URL resultante.

### Diseño

- **SASS puro como sistema de estilos**, sin librerías de UI con estilos propios (se descarta Material UI/Ant u otras que impongan su propio motor visual).
- **Modo dark/light mediante CSS Custom Properties**, alternado con un atributo en el `<html>` (`data-theme`), evitando duplicar reglas SASS por tema.
- **Mobile-first / responsive con mixins SASS** de breakpoints, priorizando las vistas más densas (tabla de jugadores, tabla de donaciones) como caso crítico de adaptación.
- **Componentes headless (Radix UI) solo donde hay lógica de accesibilidad compleja** (modales, dropdowns), dejando el 100% del aspecto visual a cargo de SASS propio.
- **Paleta de color con temática pirata/naval**, definida como tokens (CSS Custom Properties) para reutilizarse consistentemente en ambos modos y componentes:

  | Rol | Nombre del color | Código HEX | Concepto visual |
  |---|---|---|---|
  | Fondo Principal | Abismo Marino | `#0D1B2A` | Azul muy oscuro, evoca la noche profunda en el mar. |
  | Fondo Secundario | Madera de Caoba | `#1B263B` | Tono navío oscuro para tarjetas, paneles y barras laterales. |
  | Superficie / Lectura | Pergamino Viejo | `#EAE0D5` | Fondo claro para zonas de texto denso o listas de inventario. |
  | Acento Primario (CTA) | Oro de Doblón | `#C68B59` | Dorado mate/cálido para botones de acción principal e hitos. |
  | Acento Secundario | Rojo Bóveda / Banderola | `#A72636` | Rojo intenso para avisos, combate, salud o barras críticas. |
  | Texto Principal | Marfil Navío | `#F4F1DE` | Blanco cálido para alta legibilidad sobre fondos oscuros. |
  | Texto Secundario | Arena de Isla | `#A39A8B` | Gris/arena apagado para subtítulos, fechas o etiquetas secundarias. |
  | Peligro / Error | Fuego de Cañón | `#E63946` | Rojo encendido para confirmaciones destructivas o errores. |
  | Éxito / Recompensa | Esmeralda de Botín | `#2A9D8F` | Verde místico para confirmaciones, tesoros hallados o salud. |

- **DataTable estandarizado para toda tabla del sistema**: se define un componente único de tabla que todas las vistas tabulares (jugadores, donaciones, barcos, multas, enemigos, etc.) deben usar, con estas capacidades habilitadas por defecto en todas sus columnas:
  - Ordenamiento (ascendente/descendente) por columna.
  - Búsqueda por texto libre que filtra sobre todas las columnas visibles, no solo una.
  - Exportar a Excel (`.xlsx`).
  - Exportar a PDF.

  Se evita reimplementar estas capacidades por pantalla; cualquier tabla nueva debe construirse sobre el componente DataTable común en lugar de un `<table>` ad-hoc.

- **Confirmación obligatoria para acciones destructivas o de cambio de estado**: toda acción de activar/desactivar o eliminar (jugadores, barcos, reglas, multas, enemigos, etc.) debe mostrar un modal de confirmación de seguridad antes de ejecutarse, pidiendo al usuario confirmar que está seguro de realizar la acción. Se implementa como un único componente de diálogo de confirmación reutilizable (sobre Radix UI), en lugar de confirmaciones ad-hoc por pantalla.

### Rediseño visual — validación de paleta, botones y alertas (pendiente de implementar)

Trabajo de diseño solicitado explícitamente por la usuaria: revisar la paleta bajo criterio profesional para un sitio de temática pirata, y resolver dos deudas visuales concretas detectadas en el producto actual — los botones son controles nativos sin estilo propio consistente entre pantallas, y los mensajes de éxito/error de casi cualquier formulario (13 pantallas relevadas) se muestran como texto plano de color (`<span>`/`<p>` con solo `color` + `font-size`), sin jerarquía visual, sin ícono, sin fondo ni borde que los distinga del resto del contenido.

#### 1. Validación de la paleta pirata/naval existente

La paleta definida arriba (Abismo Marino / Madera de Caoba / Pergamino Viejo / Oro de Doblón / Rojo Bóveda / Esmeralda de Botín) **se valida y se mantiene** — es la combinación estándar de la ambientación "pirata/naval premium" que usan referentes del género (paletas oscuras de azul profundo + dorado envejecido + acentos rojo sangre/verde esmeralda, en vez de la opción "de disfraz" de marrón+rojo+amarillo plano, que se ve genérica y menos legible). Motivos concretos para mantenerla en vez de reemplazarla:

- **Contraste**: `#F4F1DE` (Marfil Navío) sobre `#0D1B2A` (Abismo Marino) da un ratio de contraste ≈ 15.3:1 — muy por encima del mínimo WCAG AA (4.5:1) y AAA (7:1) para texto normal. El tema claro (`#0D1B2A` sobre `#EAE0D5`) da un ratio equivalente por ser la misma pareja invertida.
- **Diferenciación semántica**: los tres colores de estado (`--color-accent` dorado, `--color-danger` rojo, `--color-success` verde esmeralda) están suficientemente separados en tono como para no confundirse entre sí ni con el acento primario, incluso para deuteranopía/protanopía parcial (dorado vs. verde vs. rojo mantienen diferencia de luminosidad, no solo de matiz).
- **Coherencia temática**: cada color tiene un anclaje narrativo pirata explícito (doblón, pergamino, cañón, botín) en vez de ser una paleta corporativa genérica reetiquetada — esto es justamente lo que distingue a un sitio "con tema" de uno con colores decorativos sueltos.

**Ajuste que sí se agrega** (no cambia ningún HEX existente, solo completa la escala para que botones/alertas tengan superficies intermedias donde apoyarse):

| Token nuevo | Dark | Light | Uso |
|---|---|---|---|
| `--color-surface-raised` | `#243B55` | `#FFFFFF` | Fondo de tarjetas/botones en estado hover, un escalón más claro que `--color-surface`. |
| `--color-accent-hover` | `#D9A06B` | `#8F5730` | Hover/active del acento primario (dorado), sin recalcular en cada componente. |
| `--color-accent-2-hover` | `#8C1F2C` | `#8C1F2C` | Hover/active del acento secundario (rojo). |
| `--color-success-hover` | `#238277` | `#195f58` | Hover/active de acciones de éxito/confirmación positiva. |
| `--color-danger-bg` | `rgba(230, 57, 70, 0.14)` | `rgba(184, 35, 47, 0.10)` | Fondo tenue de alertas de error (nunca el rojo sólido detrás de texto largo, ilegible). |
| `--color-success-bg` | `rgba(42, 157, 143, 0.16)` | `rgba(31, 122, 112, 0.10)` | Fondo tenue de alertas de éxito. |
| `--color-accent-bg` | `rgba(198, 139, 89, 0.16)` | `rgba(169, 104, 59, 0.10)` | Fondo tenue de alertas informativas/neutras. |
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.35)` | `0 1px 2px rgba(13,27,42,0.10)` | Elevación sutil de botones/tarjetas. |
| `--shadow-md` | `0 4px 12px rgba(0,0,0,0.45)` | `0 4px 12px rgba(13,27,42,0.14)` | Elevación de modales/alertas flotantes. |
| `--radius-sm` | `4px` | — | Inputs, badges pequeños (ya en uso implícito, se formaliza). |
| `--radius-md` | `6px` | — | Botones, campos, la mayoría de los controles (ya es el valor dominante: 44 de 59 usos actuales de `border-radius` en el código). |
| `--radius-lg` | `8px` | — | Tarjetas, contenedores, alertas. |
| `--radius-pill` | `999px` | — | Badges de estado (ya en uso: `estadoBadge`, etc.). |

Se descarta introducir una paleta nueva desde cero: reemplazar HEX ya usados en producción por otros similares no aporta valor y arriesga inconsistencias (algún componente quedaría con el valor viejo hardcodeado en vez del token). El trabajo real está en construir **botones y alertas como componentes con estado**, no en cambiar de paleta.

#### 2. Sistema de botones

Hoy los botones son `<button>` nativos con estilos declarados manualmente y duplicados en cada `*.module.scss` (fondo `--color-accent`, texto `--color-bg`, `border-radius: 6px`, `:disabled { opacity: 0.6 }` repetido en al menos 8 archivos distintos, cada uno con leves diferencias de padding/font-weight). Se reemplaza por una escala de variantes definida una sola vez en SASS (mixins, no un componente React nuevo — se mantiene la decisión ya tomada de "SASS puro, sin librería de UI") y consumida vía clases utilitarias:

| Variante | Uso | Fondo | Texto | Borde |
|---|---|---|---|---|
| `.btn-primary` | Acción principal de una pantalla/formulario (crear, guardar, confirmar) | `--color-accent` | `--color-bg` | ninguno |
| `.btn-secondary` | Acción alternativa no destructiva (cancelar, ver más, alternar vista) | transparente | `--color-text` | `--color-border` |
| `.btn-danger` | Acción destructiva confirmada dentro de un `ConfirmDialog` (eliminar, desactivar, quitar de la cola) | `--color-danger` | `--color-text` (marfil, no negro — mejor contraste sobre rojo) | ninguno |
| `.btn-ghost` | Acciones de bajo énfasis dentro de listas/tablas (toggles "ver pendientes", "editar") | transparente | `--color-text-muted` | ninguno, solo `background` en hover |

Estados obligatorios para las 4 variantes (hoy solo existe `:disabled` con opacidad, sin `:hover`/`:focus-visible` diferenciado):

- **Hover**: usa el token `*-hover` correspondiente (fondo más claro/oscuro un escalón, `--shadow-sm` nuevo).
- **Focus-visible**: `outline: 2px solid var(--color-accent); outline-offset: 2px` — hoy no hay ningún estilo de foco visible propio, se depende del outline por defecto del navegador (inconsistente entre Chrome/Firefox y a veces invisible sobre fondos oscuros). Es una mejora de accesibilidad, no solo estética.
- **Active/pressed**: `transform: translateY(1px)` + remueve `--shadow-sm`, para dar sensación táctil de "botón de madera/metal presionado".
- **Disabled**: se mantiene `opacity: 0.6; cursor: not-allowed`, ya validado y consistente en todo el código actual.

No se introduce iconografía en los botones en esta etapa (no hay un set de íconos pirata elegido todavía) — queda fuera de alcance salvo que la usuaria lo pida explícitamente.

#### 3. Sistema de alertas (reemplaza el texto plano de éxito/error)

Se reemplaza el patrón actual —

```tsx
{mutation.isError && (
  <span className={styles.error}>{mensaje}</span>
)}
```

— por un componente **`Alert`** (`frontend/src/components/Alert/Alert.tsx`), reutilizable en las 13 pantallas relevadas, con esta forma:

| Variante | Fondo | Borde izq. | Ícono (texto/unicode, sin librería de íconos nueva) | Uso |
|---|---|---|---|---|
| `success` | `--color-success-bg` | `--color-success` (4px sólido) | ✓ | Confirmaciones de guardado/creación exitosa. |
| `error` | `--color-danger-bg` | `--color-danger` (4px sólido) | ⚠ | Errores de validación o de servidor (reemplaza todos los `ApiError` mostrados hoy como texto suelto). |
| `info` | `--color-accent-bg` | `--color-accent` (4px sólido) | ⚓ | Avisos neutros (ej. "ya existe una cola, se reemplazará"). |

Reglas de diseño:

- Caja con `border-radius: var(--radius-lg)`, `padding: 0.75rem 1rem`, borde izquierdo grueso (4px) como acento de color — patrón "banda de aviso", no un simple cambio de color de texto.
- El ícono va en un `<span>` aparte con `aria-hidden="true"`; el mensaje real para lectores de pantalla se mantiene como texto plano dentro del componente (no depende del ícono para transmitir significado).
- Reemplaza **todas** las apariciones actuales de `styles.error`/`styles.success` como texto suelto (`DesignItem.tsx`, `EventsPage.tsx`, `EventEditForm.tsx`, `EventDesigns.tsx`, `DeclareShipsPage.tsx`, `HomePage.tsx`, `PlayersPage.tsx`, `ReturnsPage.tsx`, `DonationRulesPage.tsx`, `PendingUsersPage.tsx`, `EnemiesPage.tsx`, `ReturnRowForm.tsx`, `DonationsPage`), sin cambiar la lógica de qué mutación dispara qué mensaje — es un cambio de presentación, no de comportamiento.
- Las clases sueltas `.error`/`.success` de cada `*.module.scss` se eliminan a medida que cada pantalla migra a `<Alert>`, para no dejar dos sistemas de aviso conviviendo indefinidamente.

**Esto queda documentado como decisión de diseño; la implementación (tokens nuevos en `_tokens.scss`, mixins de botón, componente `Alert` y migración de las 13 pantallas) es la tarea siguiente, a ejecutar cuando la usuaria lo confirme.**

### Negocio

- **Costo mínimo por sobre escalabilidad**: todas las decisiones de infraestructura priorizan planes gratuitos o de menor costo posible, asumiendo el volumen de uso de un clan (decenas/pocos cientos de jugadores), no de una aplicación masiva.
- **Se acepta degradación antes que sobrecosto**: para el storage de imágenes se prefiere un proveedor que bloquee el servicio al superar la cuota gratuita (Cloudinary) antes que uno que facture automáticamente por excedente (Google Cloud Storage / AWS S3), para evitar facturas inesperadas sin monitoreo activo.
- **Notificaciones limitadas al interior de la plataforma, con una excepción: Discord vía webhook** (Etapa 48, planificada): para un clan chico, avisar donde la gente ya está activa (su servidor de Discord) suele ser más efectivo que depender de que abran la app. Se implementa como canal adicional en paralelo al centro de notificaciones interno, no como reemplazo, y de forma best-effort (nunca bloquea la operación principal si Discord falla). Sigue sin contemplarse email/SMS/push mobile.
- **Multi-clan (varios clanes con datos separados) es una migración arquitectónica futura, no alcance actual**: el sistema hoy es de un solo clan — no existe ningún modelo `Clan`/tenant en el schema, `ClanSettings` es una fila única (`id: "singleton"`). La usuaria planea, a largo plazo, ofrecer este sistema a varios clanes con aislamiento de datos entre sí, pero eso implica agregar un tenant a cada tabla y aislar cada consulta — un cambio grande que toca todo el sistema. Las funcionalidades nuevas se diseñan sin asumir explícitamente "un solo clan" donde sea razonable y barato (ej. guardar configuración editable en vez de hardcodear), pero no se construye ningún aislamiento multi-tenant hasta que se planifique esa migración como su propia iniciativa explícita.

### Tecnologías

| Tecnología | Responsabilidad |
|---|---|
| **NestJS** | Backend: API REST, autenticación, validación de datos (DTOs), reglas de negocio de donaciones/eventos/enemigos, servir el build estático del frontend. |
| **Prisma** | ORM: definición de esquema, migraciones de base de datos y acceso tipado a Postgres desde NestJS. |
| **PostgreSQL (plugin Railway)** | Persistencia principal: jugadores, barcos, donaciones, reglas, multas, eventos, diseños, enemigos y notificaciones. |
| **Passport + Google OAuth2 + JWT** | Autenticación exclusiva vía cuenta de Google y manejo de sesión sin estado (sin almacenar sesiones en servidor). |
| **Cloudinary (free tier)** | Almacenamiento y entrega (CDN) de las imágenes de evidencia adjuntadas en solicitudes de donación. |
| **React + Vite** | Frontend: interfaz de usuario como build estático, sin necesidad de servidor de renderizado. |
| **SASS + CSS Custom Properties** | Sistema de estilos, responsive (mixins de breakpoints) y soporte de modo dark/light. |
| **Radix UI** | Accesibilidad y comportamiento de componentes complejos (modales, dropdowns) sin imponer estilos visuales. |
| **TanStack Query** | Manejo de estado del servidor en el frontend: cache, reintentos, y mecanismo de polling para notificaciones. |
| **React Hook Form + Zod** | Formularios dinámicos (alta de barcos, reglas de donación, multas) y validación en el cliente, alineada con las validaciones del backend. |
| **TanStack Table** | Componente headless base del DataTable común: ordenamiento por columna y búsqueda de texto global sobre todas las columnas. |
| **SheetJS (xlsx)** | Exportación de las DataTable a formato Excel (`.xlsx`) desde el cliente. |
| **jsPDF + jspdf-autotable** | Exportación de las DataTable a PDF desde el cliente. |
| **Railway** | Hosting único de backend + frontend + base de datos, con despliegue automático desde el repositorio de GitHub. |
