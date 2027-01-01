# Bayzen — SaaS de Gestión de Talleres Mecánicos, Detailing y Estudio 3D

**Bayzen** es una aplicación web para talleres mecánicos, centros de *detailing* y concesionarios: gestión operativa diaria (órdenes, inventario, facturación correlativa con garantía, portal del cliente) sin backend —los datos viven en tu navegador y, si quieres, en una carpeta compartida sincronizada entre equipos— combinada con un **Estudio 3D interactivo en WebGL**, una **página global por marca** con fotos reales de concesionario/salón, especificaciones y kit de reparaciones por coche, y un catálogo OEM auditado de **72 marcas y 623 modelos** (**443 modelos `.GLB` 3D reales verificados**; el resto, siluetas honestas a escala).

Se puede usar tal cual abriendo **`dist/bayzen.html`** (HTML único de ~9,5 MB, funciona en `file://`) o servido desde cualquier hosting estático como PWA.

---

## Características principales

### 1. Panel (`Panel`) — flujo del taller
- **«Flujo del taller»**: cada coche en box con su progreso y el botón de **siguiente acción**; los retornos en garantía y los avisos urgentes quedan destacados. Cada tarjeta abre la orden correspondiente.
- **Línea de dinero** con contadores animados: facturado con IVA, base imponible y **beneficio neto ya descontadas las rectificativas** (`adjustedNetProfit`); ocupación de boxes, ticket medio y listos para entrega.
- **Rejilla de marcas** con los 72 logos oficiales (con nombre): al pulsar una marca se abre su **página global** (no el Estudio 3D), con foto real de cada modelo, especificaciones y el kit de reparaciones dentro de cada tarjeta (con alta de piezas propias persistentes por coche). Al pulsar la foto o el título de un coche se abre su **ficha técnica avanzada** en un pop-up grande (dimensiones, variantes con prestaciones, datos OEM de taller, colores, kit y enlaces oficiales del fabricante).

### 2. Taller (`Taller`)
- **Vista operativa en 2 columnas**: cola izquierda de vehículos por matrícula, box asignado, cliente y estado (`En box`, `Faltan piezas`, `Listo`), con búsqueda rápida (`Ctrl+K`) y exportación a CSV (incluye columnas de factura, rectificativas e importe rectificado).
- **Hoja de trabajo con 3 pestañas** (con semántica de tabs y navegación por flechas):
  - **Orden y piezas**: tabla editable de recambios OEM y mano de obra con packs de mantenimiento y estados de pieza («Montada» descuenta stock automáticamente), cronómetro de box en vivo (el tick vive en un componente hoja: cero escrituras por segundo en el estado global), desglose fiscal (base imponible, IVA configurable, total) e impresión de PDF de la orden.
  - **Fotos y facturas**: subida de fotos reales con visor *lightbox* navegable por flechas y vista en **carrusel** cuando hay más de una (Escape para cerrar), reordenables por arrastre o botones, control de visibilidad por foto para el cliente, documentos (albaranes, ficha técnica) con importe opcional.
  - **Ficha técnica, ITV y diagnosis**: decodificador VIN con dígito de control, caducidad ITV, par de apriete y especificaciones OEM, desgaste de neumáticos (mm), pastillas de freno, códigos OBD-II (DTC) con presets, checklist de seguridad de alta tensión (EV/Híbrido) y notas internas.
- **Asistente de entrada de vehículos (4 pasos)**: marca/modelo 3D, ficha técnica con VIN, cliente, piezas a cambiar, fotos/documentos y **firma digital del cliente en canvas** (resguardo de depósito).

### 3. Facturación correlativa, garantía y rectificativas
- Al marcar una orden como pagada (**TPV o transferencia**, no con la señal) se emite el siguiente número oficial **`SERIE-AÑO-NNNN`** (serie configurable en Ajustes). El contador por serie se refuerza escaneando los números ya emitidos en las órdenes, para no duplicar entre equipos; si dos equipos emiten el mismo número sin conexión, el merge de la carpeta lo detecta como **conflicto** y nunca lo fusiona en silencio.
- **Garantía de reparación sellada al emitir**: 3 meses / +2.000 km (mínimo legal). Al volver un vehículo cubierto, el Panel lo marca como **retorno en garantía**.
- **Rectificativas parciales y múltiples** en su propia serie (`AR-2026-0001`, …) enlazadas a la factura original: importe libre hasta el máximo acreditable, con totales negativos en el PDF y en el CSV. El Panel descuenta del beneficio solo lo rectificado.
- Botón **«Emitir factura»** para órdenes ya pagadas sin número asignado.
- **Presupuestos correlativos (serie P)**: primer presupuesto asigna `P-AÑO-NNNN` reutilizable en reimpresiones; el cliente puede aprobarlo desde el portal y la aceptación queda registrada en la orden.
- **Envío por email**: botón que abre el correo del cliente con asunto y resumen localizados (factura o presupuesto).

### 4. Datos locales y sincronización remota por carpeta (sin backend)

Bayzen no tiene servidor: los datos viven en el navegador de cada equipo y, si quieres compartirlos entre equipos, en **una carpeta común sincronizada**. Detalle completo en [`docs/sincronizacion.md`](docs/sincronizacion.md).

- **Modo local (sin carpeta vinculada, el predeterminado)**:
  - **IndexedDB** para fotos, documentos y GLB importados (referencias `idb:`); el resto (órdenes, inventario, agenda, ajustes, contadores, idioma) en `localStorage`, con guardado con debounce y volcado en `pagehide` (nada se pierde al cerrar). Ahí viven también las **piezas propias del kit de cada coche** (`bayzen_custom_kit_v1`): son solo locales — no viajan ni con la carpeta sincronizada ni con la copia JSON exportada.
  - Un navegador por equipo y por origen: cambiar de dominio/puerto presenta una base vacía (los datos no viajan entre orígenes). Sirve la app desde un único origen estable por equipo.
  - **Exportar/importar copia JSON** como migración manual entre equipos y red de seguridad; al importar se detectan huecos de numeración de factura.
- **Modo remoto/compartido (carpeta vinculada en Ajustes)**:
  - Vinculas una carpeta compartida (carpeta de red, Dropbox, Drive de escritorio…) y todos los equipos leen/escriben la misma copia: `bayzen-backup.json` + `files/` (fotos incluidas).
  - **Pull inicial + merge automático 3-way por entidad** (órdenes, inventario, agenda, modelos personalizados, ajustes campo a campo, contadores por máximo) contra la última copia sincronizada de cada equipo, con **escritura automática** unos segundos después de cada cambio.
  - Si ambos equipos tocaron lo mismo, **nada se sobrescribe**: Ajustes muestra el conflicto y eliges qué copia queda. Una **factura duplicada offline es siempre conflicto manual**, nunca fusión silenciosa.
  - Nota: el selector de carpeta (`showDirectoryPicker`) requiere Chrome/Edge con gesto de usuario real y contexto seguro (`https`/`localhost`; en `file://` funciona con clic del usuario en Chrome/Edge); sin gesto (p. ej. Chrome headless) rechaza con `SecurityError`, que la app captura y avisa. No edites `bayzen-backup.json` a mano: romperías la base del merge.

### 5. Almacén (`Almacén`) — por compatibilidad
- Inventario organizado **por compatibilidad**: cada referencia declara para qué coche sirve (etiquetas «Marca Modelo» o «Universal») y el filtro **«Para qué coche»** muestra las piezas de un modelo concreto, universales incluidas.
- Referencias OEM con stock y **stock mínimo con alerta**, valor total en stock y búsqueda por referencia/nombre/proveedor/ubicación.
- Alta de referencias nuevas (con compatibilidad) y registro de **entradas/salidas con historial de movimientos** por pieza. Persistido entre sesiones.
- Al montar una pieza de una orden, el stock se descuenta y se registra el movimiento («Salida»).

### 6. Catálogo OEM (`Recambios OEM`)
- **72 marcas** con las 20 más habituales en taller primero; variantes de serie (Standard/Comfort/Premium/Performance) con potencia, 0–100, consumo WLTP y PVP orientativo.
- Especificaciones de fábrica (aceite/refrigerante, par de apriete, neumáticos), colores OEM aplicables al 3D y tabla de recambios con enlaces oficiales y alta en 1 clic a la orden activa, y comparador de dos variantes con diferencias resaltadas.

### 7. Estudio 3D (`Estudio 3D`)
- **Motor Three.js / WebGL fotorrealista**: entorno PMREM tipo túnel de luz, iluminación de 4 puntos con contraluz, teleobjetivo 32°, sombras suaves 2048², AO de contacto y suelos PBR procedurales (Showroom, Detailing LED, Box Taller).
- Acabados PBR con *clearcoat* (Brillo, Metalizado, Satinado, Mate, Cromo), colores OEM, tintado de cristales IR, llantas y pinzas configurables, elevador hidráulico y suspensión coilovizada animados, **pines de daño 3D** aprobables como extras, presets de cámara, rotación 360° y vista de chasis X-Ray.
- **Catálogo auditado**: 443 modelos con `.GLB` real verificado (el último, un Mazda RX-7 CC-BY de Poly Pizza); las escenas rotas detectadas en navegador (relojes de producto, silos, dioramas, explotados…) y los 180 modelos sin GLB libre se muestran **honestamente como silueta a escala real en mm**, con importación de `.GLB` propio (se guarda en IndexedDB, sobrevive recargas y viaja en la copia sincronizada). **60 GLB adicionales ya localizados en Sketchfab** (registro con uid/licencia/miniatura en `docs/sketchfab-coverage.md`) esperan un token gratuito de API para embeberlos.
- **Fluidez adaptativa**: el viewport renderiza solo cuando hay cambios (cámara en movimiento, elevador o entrada), las sombras se recalculan bajo demanda y la resolución interna se adapta a los Hz reales de tu pantalla (60–300 Hz, con chip Hz/ms visible en el canvas).
- **Utilidades**: panel **«Kit de reparaciones»** del modelo activo (con «Añadir a la orden»), **comparador** de dos modelos con diferencias resaltadas y **captura PNG** del viewport.
- **Fotos de concesionario primero**: en las tarjetas de marca la foto se busca priorizando concesionario/salón/presentación sobre fotos de calle, con coincidencia estricta marca + modelo + generación (nunca la foto de otro coche ni un render GLB como «foto»).
- **9 modelos de España servidos embebidos** (Draco, ~0,5 MB c/u) para que el HTML único funcione también en `file://`.
- Carga diferida del chunk del Estudio (solo al abrir la pestaña), precarga Draco y pausa de frames en idle.

### 8. Portal del cliente y WhatsApp
- Resumen compartible de la orden con fotos visibles para el cliente, aprobación de extras y **valoración por estrellas**.
- Enlace directo a WhatsApp del cliente con el detalle de la orden.

### 9. Agenda (`Agenda`)
- Citas por box y hora; alta rápida de huecos y salto a la orden del vehículo desde la agenda.

### 10. Temas, acabado y accesibilidad
- **Estilo único shadcn** (zinc neutro, bordes finos, radios contenidos) sobre la base tonal de la app. Tipografía IBM Plex Sans/Mono, rejilla de 8 pt, sombras ambientales, fílm grain al 2%.
- Accesibilidad auditada: skip-link «Saltar al contenido», modales con trampa de foco y Escape, lightbox cerrable con Escape, landmarks etiquetados, `aria-pressed` en toggles, `aria-live` en avisos, contraste **AA** en el tema único, `prefers-reduced-motion`, iconos decorativos ocultos a lectores de pantalla y **0 campos sin etiqueta**. Lighthouse corre en CI como job informativo (artefacto): accesibilidad **100**, buenas prácticas **96**.
- **Idiomas ES/EN/CA** en la cabecera (selector persistente + `<html lang>`): toda la interfaz visible traducida (cabecera, Panel, Taller, Almacén, Agenda, OEM, marca, Estudio 3D, portal, alta, Ajustes, dossier, diagnósticos, PDF, WhatsApp y avisos), con formatos de moneda y fecha por idioma vía `Intl` (`src/i18n.ts`, con test de completitud). Los valores de datos (estados, categorías) se traducen solo al mostrarse, nunca se altera el dato guardado.

---

## Atajos de teclado

- `Alt+N`: nueva entrada de vehículo · `Alt+←/→`: historial atrás/adelante · `Ctrl+K`: buscar en el Taller · `Ctrl+Z`: deshacer borrado de línea · Flechas ←/→ en las pestañas de la ficha y en el viewport 3D (tras enfocarlo).

---

## Atribuciones de modelos 3D (CC BY)

- Tesla Model Y 2025 — joyemeng (Sketchfab), CC BY 4.0, vía omribenami/ha-tesla-dashboard.
- Mazda RX-7 — IvOfficial (Poly Pizza), CC-BY 3.0, https://poly.pizza/m/SnIoWlh7S2
- Vía cadusr/obd-car-models: Audi A5 (Unn Tech), Mercedes-Benz GLA (ItsDiyor), Peugeot 2008 (David_Holiday), Peugeot 308 (kevin), Renault Captur y Citroën C3 (tonielpro520), Kia Sorento (twr422), Chevrolet Chevette (Laerte.Hubaleque).
- Mercedes-Benz Vito — Open3DWorld (voitures-france), CC BY 4.0.
- Vía Cdevida (vehiculos-3D-españa, CC BY 4.0), comprimidos con Draco para el bundle: Dacia Sandero II Stepway, Citroën Jumper, SEAT Ibiza IV, SEAT León III, SEAT Ateca, SEAT Arona, Škoda Octavia IV, Renault ZOE R135 y Citroën Berlingo.

Solo se integran GLB con licencia comercialmente utilizable (CC BY/CC0 o equivalente). Las escenas rotas o sin licencia viable se degradan a silueta.

---

## Stack tecnológico

- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **3D / WebGL**: Three.js (`GLTFLoader`, `DRACOLoader`, `MeshoptDecoder`, `OrbitControls`, `PMREMGenerator`)
- **Iconografía**: HugeIcons (`@hugeicons/react` + `@hugeicons/core-free-icons`, trazo 1.5) vía adaptador `src/components/icons.tsx`
- **Tests**: Vitest + Testing Library (147 casos: finanzas, VIN, sync, catálogo, componentes e i18n) · **Lint**: oxlint · **CI**: GitHub Actions (test/lint/build) + Lighthouse informativo · **PWA**: manifest + HTML único (`vite-plugin-singlefile`)

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo Vite |
| `npm test` | Tests Vitest (147 casos: finanzas, VIN, ITV/garantía, CSV/PDF, saneadores, merge de sync, contadores, catálogo, componentes e i18n) |
| `npm run lint` | oxlint |
| `npm run build` | `tsc -b` + build dividido (con chequeo de tipos) |
| `npm run build:single` | Solo HTML único (`dist/index.html` autónomo) |
| `npm run build:all` | Build dividido + single-file copiado a `dist/bayzen.html` |
| `npm run preview` | Previsualizar el build |

## Desarrollo local

```bash
npm install
npm run dev        # desarrollo
npm test           # verificar (147 tests)
npm run lint
npm run build      # tipos + build
npm run build:all  # genera dist/bayzen.html listo para abrir en file://
```

## Estructura principal

```text
src/
├── App.tsx                        # Shell, navegación e i18n, facturación, sync y persistencia
├── index.css                      # Tokens de temas/motion, Bento, scrollbars, reduced-motion
├── components/
│   ├── Car3DViewport.tsx          # Motor WebGL / Three.js (caché GLB, siluetas, pins)
│   ├── Studio3DWorkspace.tsx      # Estudio 3D: catálogo, presets y personalización
│   ├── OemPartsWorkspace.tsx      # Catálogo OEM de marcas, variantes y recambios
│   ├── InventoryWorkspace.tsx     # Almacén: stock, movimientos y alertas
│   ├── VehicleDossierPanel.tsx    # Fotos reales, documentos y lightbox
│   ├── DiagnosticsProPanel.tsx    # Neumáticos, frenos, OBD-II y seguridad HV
│   ├── AddVehicleModal.tsx        # Recepción de vehículos (4 pasos + firma digital)
│   ├── ClientPortalModal.tsx      # Portal compartible del cliente
│   ├── SecondaryViews.tsx         # Panel (flujo del taller, dinero, logos), agenda e ITV
│   ├── BrandPanel.tsx             # Página global de marca: fotos reales, specs y kit por coche
│   ├── WorkshopSettingsModal.tsx  # Datos fiscales, serie de factura, personal, notas y sync
│   ├── ErrorBoundary.tsx          # Fronteras de error con reintento por vista
│   ├── icons.tsx                  # Adaptador HugeIcons (trazo 1.5, nombres estables)
│   └── ResolvedImage.tsx          # Imágenes con resolución idb:
├── data/                          # 72 marcas, 623 modelos, OEM, inventario y seeds
│   └── localGlbEmbeds.ts          # Los 9 GLB de España embebidos para file://
├── i18n.ts                        # Diccionario ES/EN/CA de la cabecera + persistencia de idioma
├── types/workshop.ts              # Tipos del dominio (órdenes, inventario, facturación)
└── utils/
    ├── workshopUtils.ts           # Finanzas, VIN, ITV/garantía, CSV/PDF, contadores, WhatsApp
    ├── syncFolder.ts              # Backup por carpeta: merge 3-way, conflictos, duplicados
    ├── idbStore.ts                # IndexedDB para fotos/documentos/GLB
    └── useResolvedFileUrl.ts      # Resolución cachéada de referencias idb:
```

## Limitaciones conocidas (sin backend)

- Un navegador por equipo: la «autoridad» de contadores es por escaneo + merge, no central. Dos equipos emitiendo el mismo número offline se detecta como conflicto manual, nunca se fusiona en silencio.
- La sincronización por carpeta es por fichero compartido (no multiusuario en tiempo real) y el picker real requiere Chrome/Edge con clic del usuario.
- 180 de 623 modelos se muestran como silueta a escala por no existir GLB con licencia libre utilizable (60 más localizados en Sketchfab a la espera de token de API).
- Sin backend/tiempo real: la carpeta compartida hace de «servidor» por fichero (ver §4 y `docs/sincronizacion.md`); el portal del cliente no devuelve datos al taller fuera de la sesión local.
- Las piezas propias del kit de cada coche se guardan solo en el navegador de ese equipo (no se sincronizan por carpeta ni van en la copia JSON exportada).
- Roadmap: **`docs/mejoras-200.md`** lista 200 mejoras identificadas por área; las aplicadas en cada tanda quedan marcadas.
- Sobre el proyecto y el resto de documentación del repo: **`docs/about.md`** (índice de docs) y **`docs/sincronizacion.md`** (datos locales vs remotos en detalle).
