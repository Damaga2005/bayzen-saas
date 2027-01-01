# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).
Las versiones se numera por tandas de trabajo; ver `git log` para el detalle por commit.

## [Sin publicar]

### Añadido
- Traducción completa de la interfaz ES/EN/CA (cabecera, Panel, Taller, Almacén, Agenda, Recambios OEM, página de marca, Estudio 3D, modal de alta, Ajustes, portal del cliente, diagnósticos, PDF y mensajes WhatsApp por idioma).
- Presupuestos con numeración correlativa serie P reutilizable y aceptación desde el portal (`quoteAcceptedAt`).
- Detección de huecos de numeración al importar copias.
- Atajos de teclado: Alt+N (nueva entrada) y Alt+←/→ (historial), con guarda en campos de texto.
- Chip de rendimiento en el Estudio 3D (Hz detectados y ms de frame) y visualizador de bundle como artefacto de CI.
- Fuzz determinista de saneadores y tests de PDF/WhatsApp por idioma (suite: 130 tests).

- Presupuestos con numeración serie P y aceptación desde el portal; envío por email (mailto) de factura/presupuesto.
- Atajos Alt+N y Alt+←/→; reordenar fotos por arrastre; gráfico mensual de facturación.
- Animaciones de entrada aplicadas a todos los modales (backdrop + diálogo) y fundido de imágenes.

- Fotos en carrusel (dossier y portal) con navegación en el lightbox, reordenación por botones en táctil y fundido de entrada en imágenes y logos.
- Aceptación del presupuesto desde el portal del cliente y vigencia de 30 días con badge.

- Estudio 3D con resolución adaptativa a los Hz reales de pantalla (hasta 300 Hz) y chip de rendimiento Hz/ms en el viewport.

- Comparador de dos variantes en Recambios OEM (potencia, 0–100, WLTP y PVP con diferencias resaltadas).
- Multimoneda de visualización: moneda (EUR/USD/GBP/CHF/JPY/MXN/BRL/CLP/COP/ARS/PEN) y tipo de cambio desde EUR en Ajustes; los importes se siguen guardando en EUR y se muestran convertidos (Panel, Taller, Almacén, OEM, marca, portal, PDF, WhatsApp y email) vía `Intl.NumberFormat`.

### Rendimiento
- Render y sombras bajo demanda en el Estudio 3D; resolución adaptativa al refresco real (hasta 300 Hz) con suelo de escala en paneles rápidos; damping independiente de los Hz.
- Listas virtualizadas: modelos del Estudio (17 filas montadas de 443) y cola del Taller (15 de 60).
- Precarga GLB al pasar el ratón, búsqueda diferida en Estudio y Taller, imágenes con prioridad solo sobre el pliegue y caché de fotos persistente.

### Accesibilidad
- Contraste AA en textos secundarios claros (medido: 4,37→5,47 sobre `#F5F3EF`).
- Dianas táctiles de 44px en controles icono; foco restaurado al cerrar modales; errores de campo con `aria-describedby` en el alta.
- Responsive sin desborde horizontal en 390–1920px (medido por CDP en todas las vistas) y layout del Estudio reordenado en móvil (canvas primero).

## [1.0.0] — 2026-12-31

- Primera publicación: SaaS de taller sin backend (órdenes, Almacén por compatibilidad, facturación correlativa con garantía y rectificativas, sincronización por carpeta con merge 3-way, portal del cliente, página de marca con fotos reales de concesionario y Estudio 3D con 72 marcas / 623 modelos / 443 GLB verificados).
