# Bayzen — SaaS de Gestión de Talleres Mecánicos, Detailing y Estudio 3D

**Bayzen** es una aplicación web para talleres mecánicos, centros de *detailing* y concesionarios: gestión operativa diaria (órdenes, inventario, facturación correlativa con garantía, portal del cliente) sin backend —los datos viven en tu navegador y, si quieres, en una carpeta compartida sincronizada entre equipos— combinada con un **Estudio 3D interactivo en WebGL** y un catálogo OEM auditado de **72 marcas y 623 modelos** (**442 modelos `.GLB` 3D reales verificados**).

Se puede usar tal cual abriendo **`dist/bayzen.html`** (HTML único de ~9,5 MB, funciona en `file://`) o servido desde cualquier hosting estático como PWA.

---

## Características principales

### 1. Panel (`Panel`) — excepciones primero
- **«Requieren tu atención»**: extras DVI por aprobar (con importe), vehículos en espera de piezas, ITV caducada o por vencer, retornos en garantía de reparación e inventario bajo stock mínimo. Cada aviso abre la orden correspondiente.
- **Banda de dinero**: facturado con IVA, base imponible y **beneficio neto ya descontadas las rectificativas** (`adjustedNetProfit`); ocupación de boxes, ticket medio y listos para entrega.

### 2. Taller (`Taller`)
- **Vista operativa en 2 columnas**: cola izquierda de vehículos por matrícula, box asignado, cliente y estado (`En box`, `Faltan piezas`, `Listo`), con búsqueda rápida (`Ctrl+K`) y exportación a CSV (incluye columnas de factura, rectificativas e importe rectificado).
- **Hoja de trabajo con 3 pestañas** (con semántica de tabs y navegación por flechas):
  - **Orden y piezas**: tabla editable de recambios OEM y mano de obra con packs de mantenimiento y estados de pieza («Montada» descuenta stock automáticamente), cronómetro de box en vivo (el tick vive en un componente hoja: cero escrituras por segundo en el estado global), desglose fiscal (base imponible, IVA configurable, total) e impresión de PDF de la orden.
  - **Fotos y facturas**: subida de fotos reales con visor *lightbox* (Escape para cerrar), control de visibilidad por foto para el cliente, documentos (albaranes, ficha técnica) con importe opcional.
  - **Ficha técnica, ITV y diagnosis**: decodificador VIN con dígito de control, caducidad ITV, par de apriete y especificaciones OEM, desgaste de neumáticos (mm), pastillas de freno, códigos OBD-II (DTC) con presets, checklist de seguridad de alta tensión (EV/Híbrido) y notas internas.
- **Asistente de entrada de vehículos (4 pasos)**: marca/modelo 3D, ficha técnica con VIN, cliente, piezas a cambiar, fotos/documentos y **firma digital del cliente en canvas** (resguardo de depósito).

### 3. Facturación correlativa, garantía y rectificativas
- Al marcar una orden como pagada (**TPV o transferencia**, no con la señal) se emite el siguiente número oficial **`SERIE-AÑO-NNNN`** (serie configurable en Ajustes). El contador por serie se refuerza escaneando los números ya emitidos en las órdenes, para no duplicar entre equipos; si dos equipos emiten el mismo número sin conexión, el merge de la carpeta lo detecta como **conflicto** y nunca lo fusiona en silencio.
- **Garantía de reparación sellada al emitir**: 3 meses / +2.000 km (mínimo legal). Al volver un vehículo cubierto, el Panel lo marca como **retorno en garantía**.
- **Rectificativas parciales y múltiples** en su propia serie (`AR-2026-0001`, …) enlazadas a la factura original: importe libre hasta el máximo acreditable, con totales negativos en el PDF y en el CSV. El Panel descuenta del beneficio solo lo rectificado.
- Botón **«Emitir factura»** para órdenes ya pagadas sin número asignado.

### 4. Persistencia y sincronización entre equipos (sin backend)
- **IndexedDB** para fotos, documentos y GLB importados (referencias `idb:`); el resto en `localStorage` con guardado con debounce y volcado en `pagehide` (nada se pierde al cerrar).
- **Sincronización por carpeta compartida** (Dropbox, Drive, carpeta de red): vinculas una carpeta en Ajustes y todos los equipos leen/escriben la misma copia (`bayzen-backup.json` + `files/`), fotos incluidas.
  - Pull inicial y **merge automático 3-way por entidad** (órdenes, inventario, agenda, modelos personalizados, ajustes campo a campo, contadores por máximo) contra la última copia sincronizada de cada equipo.
  - Si ambos equipos tocaron lo mismo, **nada se sobrescribe**: Ajustes muestra el conflicto y eliges qué copia queda.
  - Escritura automática unos segundos después de cada cambio; **exportación/importación de copia JSON** como red de seguridad.
  - Nota: el selector de carpeta (`showDirectoryPicker`) requiere Chrome/Edge con gesto de usuario real; sin gesto (p. ej. Chrome headless) rechaza con `SecurityError`, que la app captura y avisa. En `file://` funciona con clic del usuario en Chrome/Edge.

### 5. Almacén (`Almacén`)
- Inventario de recambios con referencias OEM, stock y **stock mínimo con alerta**, valor total en stock y búsqueda por referencia/nombre/proveedor/ubicación.
- Alta de referencias nuevas y registro de **entradas/salidas con historial de movimientos** por pieza. Persistido entre sesiones.
- Al montar una pieza de una orden, el stock se descuenta y se registra el movimiento («Salida»).

### 6. Catálogo OEM (`Recambios OEM`)
- **72 marcas** con las 20 más habituales en taller primero; variantes de serie (Standard/Comfort/Premium/Performance) con potencia, 0–100, consumo WLTP y PVP orientativo.
- Especificaciones de fábrica (aceite/refrigerante, par de apriete, neumáticos), colores OEM aplicables al 3D y tabla de recambios con enlaces oficiales y alta en 1 clic a la orden activa.

### 7. Estudio 3D (`Estudio 3D`)
- **Motor Three.js / WebGL fotorrealista**: entorno PMREM tipo túnel de luz, iluminación de 4 puntos con contraluz, teleobjetivo 32°, sombras suaves 2048², AO de contacto y suelos PBR procedurales (Showroom, Detailing LED, Box Taller).
- Acabados PBR con *clearcoat* (Brillo, Metalizado, Satinado, Mate, Cromo), colores OEM, tintado de cristales IR, llantas y pinzas configurables, elevador hidráulico y suspensión coilovizada animados, **pines de daño 3D** aprobables como extras, presets de cámara, rotación 360° y vista de chasis X-Ray.
- **Catálogo auditado**: 442 modelos con `.GLB` real verificado; las escenas rotas detectadas en navegador (relojes de producto, silos, dioramas, explotados…) y los 181 modelos sin GLB libre se muestran **honestamente como silueta a escala real en mm**, con importación de `.GLB` propio (se guarda en IndexedDB, sobrevive recargas y viaja en la copia sincronizada).
- **9 modelos de España servidos embebidos** (Draco, ~0,5 MB c/u) para que el HTML único funcione también en `file://`.
- Carga diferida del chunk del Estudio (solo al abrir la pestaña), precarga Draco y pausa de frames en idle.

### 8. Portal del cliente y WhatsApp
- Resumen compartible de la orden con fotos visibles para el cliente, aprobación de extras y **valoración por estrellas**.
- Enlace directo a WhatsApp del cliente con el detalle de la orden.

### 9. Agenda (`Agenda`)
- Citas por box y hora; alta rápida de huecos y salto a la orden del vehículo desde la agenda.

### 10. Temas, acabado y accesibilidad
- **Estilo único shadcn** (zinc neutro, bordes finos, radios contenidos) sobre la base tonal de la app. Tipografía IBM Plex Sans/Mono, rejilla de 8 pt, sombras ambientales, fílm grain al 2%.
- Accesibilidad auditada: skip-link «Saltar al contenido», modales con trampa de foco y Escape, lightbox cerrable con Escape, landmarks etiquetados, `aria-pressed` en toggles, `aria-live` en avisos, contraste **AA verificado en los 3 temas**, `prefers-reduced-motion`, iconos decorativos ocultos a lectores de pantalla y **0 campos sin etiqueta** (escáner automatizado en CI local de desarrollo).

---

## Atribuciones de modelos 3D (CC BY)

- Tesla Model Y 2025 — joyemeng (Sketchfab), CC BY 4.0, vía omribenami/ha-tesla-dashboard.
- Vía cadusr/obd-car-models: Audi A5 (Unn Tech), Mercedes-Benz GLA (ItsDiyor), Peugeot 2008 (David_Holiday), Peugeot 308 (kevin), Renault Captur y Citroën C3 (tonielpro520), Kia Sorento (twr422), Chevrolet Chevette (Laerte.Hubaleque).
- Mercedes-Benz Vito — Open3DWorld (voitures-france), CC BY 4.0.
- Vía Cdevida (vehiculos-3D-españa, CC BY 4.0), comprimidos con Draco para el bundle: Dacia Sandero II Stepway, Citroën Jumper, SEAT Ibiza IV, SEAT León III, SEAT Ateca, SEAT Arona, Škoda Octavia IV, Renault ZOE R135 y Citroën Berlingo.

Solo se integran GLB con licencia comercialmente utilizable (CC BY/CC0 o equivalente). Las escenas rotas o sin licencia viable se degradan a silueta.

---

## Stack tecnológico

- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **3D / WebGL**: Three.js (`GLTFLoader`, `DRACOLoader`, `MeshoptDecoder`, `OrbitControls`, `PMREMGenerator`)
- **Iconografía**: Lucide React
- **Tests**: Vitest · **Lint**: oxlint · **PWA**: manifest + HTML único (`vite-plugin-singlefile`)

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo Vite |
| `npm test` | Tests Vitest (84 casos: finanzas, VIN, ITV/garantía, CSV/PDF, saneadores, merge de sync, contadores) |
| `npm run lint` | oxlint |
| `npm run build` | `tsc -b` + build dividido (con chequeo de tipos) |
| `npm run build:single` | Solo HTML único (`dist/index.html` autónomo) |
| `npm run build:all` | Build dividido + single-file copiado a `dist/bayzen.html` |
| `npm run preview` | Previsualizar el build |

## Desarrollo local

```bash
npm install
npm run dev        # desarrollo
npm test           # verificar (84 tests)
npm run lint
npm run build      # tipos + build
npm run build:all  # genera dist/bayzen.html listo para abrir en file://
```

## Estructura principal

```text
src/
├── App.tsx                        # Shell, navegación, temas, facturación, sync y persistencia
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
│   ├── SecondaryViews.tsx         # Panel de excepciones, órdenes e ITV, agenda
│   ├── WorkshopSettingsModal.tsx  # Datos fiscales, serie de factura, tema y sincronización
│   ├── ErrorBoundary.tsx          # Fronteras de error con reintento por vista
│   └── ResolvedImage.tsx          # Imágenes con resolución idb:
├── data/                          # 72 marcas, 623 modelos, OEM, inventario y seeds
│   └── localGlbEmbeds.ts          # Los 9 GLB de España embebidos para file://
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
- 181 de 623 modelos se muestran como silueta a escala por no existir GLB con licencia libre utilizable.
