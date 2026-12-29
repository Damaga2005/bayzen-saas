# Bayzen — SaaS de Gestión de Talleres Mecánicos, Detailing y Estudio 3D

**Bayzen** es una aplicación web SaaS diseñada para talleres mecánicos, centros de *detailing* y concesionarios que combina una interfaz operativa rápida para el mecánico de barrio con un **Estudio 3D interactivo en WebGL** y un catálogo OEM auditado de **56 marcas y 569 modelos** (**451 modelos `.GLB` 3D reales verificados**).

---

## Características principales

### 1. Gestión diaria de Taller (`Taller`)
- **Vista operativa en 2 columnas**: cola izquierda de vehículos por matrícula (`IBM Plex Mono`), box asignado, cliente y estado (`En box`, `Faltan piezas`, `Listo`), con búsqueda rápida (`Ctrl+K`) y exportación a CSV.
- **Hoja de trabajo con 3 pestañas planas (sin sub-pestañas anidadas)**:
  - **Orden y piezas**: tabla editable de recambios OEM y mano de obra, packs de mantenimiento, estados de pieza, cronómetro de box en vivo, desglose fiscal (Base imponible, IVA configurable y total factura), estado de cobro e impresión de PDF.
  - **Fotos y facturas**: subida de fotos reales del coche/piezas con visor *lightbox* y control de visibilidad para el cliente, junto a facturas, albaranes y ficha técnica en PDF/imagen.
  - **Ficha técnica, ITV y diagnosis**: decodificador VIN, control de caducidad ITV, par de apriete y especificaciones de aceite/refrigerante OEM, desgaste de neumáticos (4 ruedas en mm), pastillas de freno, registro de códigos OBD-II (DTC), checklist de seguridad Alta Tensión (EV/Híbrido) y notas internas.
- **Asistente de entrada de vehículos (4 pasos)**: selección de marca/modelo, ficha técnica con decodificador VIN, subida inicial de fotos/documentos y firma digital del cliente en canvas.
- **Portal cliente y aviso por WhatsApp**: resumen compartible con aprobación de extras e integración directa con WhatsApp.

### 2. Catálogo OEM y Variantes de Fábrica (`Recambios OEM`)
- **56 marcas** ordenadas con las 20 marcas más habituales en taller en primer lugar.
- Variantes de serie (*Standard / Comfort / Premium / Performance*) con potencia, aceleración `0–100`, consumo/autonomía WLTP y PVP orientativo.
- Especificaciones de fábrica (aceite/refrigerante, par de apriete, neumáticos, intervalos), códigos de pintura oficiales y tabla de recambios OEM con enlaces a portales oficiales y adición en 1 clic a la orden activa.

### 3. Estudio 3D Interactivo (`Estudio 3D`)
- **Motor Three.js / WebGL fotorrealista**:
  - Entorno de estudio fotográfico tipo túnel de luz (`PMREMGenerator`), iluminación de 4 puntos con contraluz (*rim light*) y lente teleobjetivo (`32°`).
  - Sombras suaves `2048×2048`, sombra de contacto AO en 3 capas y suelos PBR procedurales (`Showroom`, `Detailing LED`, `Box Taller`).
  - Materiales PBR con filtrado anisotrópico, *clearcoat* configurable (Brillo, Metalizado, Satinado, Mate, Cromo), tintado de cristales, elevador hidráulico animado en tiempo real y pines de inspección 3D sobre la carrocería.
  - Bucle de renderizado fluido (`dt`-damped) sin re-renders innecesarios de React.
- **Catálogo 3D auditado**:
  - **451 modelos `.GLB` reales verificados** (`HTTP 200`, relación 1:1 con marca/modelo, sin duplicados ni mallas *low-poly* de juguete).
  - **118 modelos sin `.GLB` público libre** mostrados honestamente como silueta a escala real en mm, con botón de importación `.GLB`/`.GLTF` local y búsqueda directa.

### 4. Sistema de Temas y Acabado Visual
- **Selector de tema en vivo** (`Tema` en la barra superior, persistido en `localStorage`):
  - **3 superficies con *tonal layering***: `Obsidiana`, `Grafito` y `Taller Día` (modo claro de alto contraste).
  - **5 acentos de color**: `Azul Cobalto`, `Verde Motorsport`, `Cian Eléctrico`, `Rojo Brembo` y `Plata Titanio`.
- Tipografía **IBM Plex Sans** + **IBM Plex Mono**, retícula de 8 puntos, bordes especulares superiores, sombras ambientales, cuadrícula Bento, físicas *spring*, *scroll parallax* y textura *film grain* al 2%.

---

## Stack tecnológico

- **Frontend**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4
- **3D / WebGL**: Three.js (`GLTFLoader`, `DRACOLoader`, `MeshoptDecoder`, `OrbitControls`, `PMREMGenerator`)
- **Iconografía**: Lucide React

---

## Desarrollo local

```bash
# Instalar dependencias
npm install

# Arrancar servidor de desarrollo
npm run dev

# Comprobar tipos y compilar producción
npm run build
```

## Estructura principal

```text
src/
├── App.tsx                       # Navegación, gestor de temas y vista principal de Taller
├── index.css                     # Tokens de temas, tonal layering, Bento, spring y film grain
├── components/
│   ├── Car3DViewport.tsx         # Motor WebGL / Three.js fotorrealista
│   ├── Studio3DWorkspace.tsx     # Estudio 3D interactivo y personalizador
│   ├── OemPartsWorkspace.tsx     # Catálogo OEM de marcas, variantes y recambios
│   ├── VehicleDossierPanel.tsx   # Fotos reales, facturas y albaranes
│   ├── DiagnosticsProPanel.tsx   # Neumáticos, frenos, OBD-II y seguridad HV
│   ├── AddVehicleModal.tsx       # Recepción de vehículos (4 pasos + firma digital)
│   ├── ClientPortalModal.tsx     # Vista compartible para el cliente
│   ├── SecondaryViews.tsx        # Agenda de boxes
│   └── WorkshopSettingsModal.tsx # Configuración de taller y catálogo de mejoras
├── data/                         # 56 marcas, 569 modelos, variantes y datos iniciales
├── types/workshop.ts             # Tipos TypeScript del dominio de taller
└── utils/workshopUtils.ts        # Decodificador VIN, IVA, PDF, CSV, ITV y WhatsApp
```
