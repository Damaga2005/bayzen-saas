# Sobre Bayzen

**Bayzen** es una aplicación web de gestión para talleres mecánicos, centros
de *detailing* y concesionarios, desarrollada como proyecto en
[github.com/Damaga2005/bayzen-saas](https://github.com/Damaga2005/bayzen-saas)
(autor: Damaga2005).

## Qué hace

- Gestión diaria del taller: Panel con el flujo de boxes, Taller (órdenes,
  piezas, fotos, documentos, ficha técnica), Almacén por compatibilidad,
  Agenda, catálogo OEM y portal del cliente.
- Facturación correlativa por series (`A`, rectificativas `AR` y
  presupuestos `P`) con garantía sellada de 3 meses / +2.000 km, PDF,
  WhatsApp y envío por email.
- Estudio 3D en WebGL (Three.js) con 72 marcas / 623 modelos: 443 GLB reales
  verificados con licencia utilizable y 180 siluetas honestas a escala.
- Página de marca con ficha técnica avanzada en pop-up al pulsar un coche
  (dimensiones, prestaciones por variante, datos OEM de taller, colores,
  kit con alta a la orden y enlaces oficiales del fabricante) y kit de
  reparaciones por coche con **piezas propias** persistentes.
- Interfaz completa en **ES/EN/CA**, iconos **HugeIcons**, multimoneda de
  visualización (los datos se guardan en EUR) y tema único shadcn.

## Cómo guarda los datos

Sin backend: los datos viven en el navegador de cada equipo y pueden
compartirse entre equipos con una carpeta sincronizada (merge 3-way).
Las piezas propias del kit de cada coche son la excepción: se guardan solo
en ese navegador y no viajan ni en la carpeta ni en la copia JSON.
Detalle completo en [`docs/sincronizacion.md`](sincronizacion.md).

## Formas de uso

- **HTML único**: `dist/bayzen.html` (≈9–10 MB) se abre directamente en el
  navegador (`file://`), sin servidor.
- **Hosting estático / PWA**: build dividido servido desde cualquier hosting
  (cabeceras recomendadas en [`docs/hosting.md`](hosting.md)).

## Stack

React 19 + TypeScript + Vite 8 + Tailwind CSS v4 · Three.js · HugeIcons ·
Vitest (147 tests) · oxlint · GitHub Actions (tests/lint/build + Lighthouse)
y auditoría semanal de enlaces GLB.

## Documentación del repo

| Documento | Contenido |
|---|---|
| [`README.md`](../README.md) | Visión general, características y scripts |
| [`docs/sincronizacion.md`](sincronizacion.md) | Datos locales vs remotos: modos, carpeta compartida y conflictos |
| [`docs/hosting.md`](hosting.md) | Cabeceras para servir la app en hosting estático |
| [`docs/mejoras-200.md`](mejoras-200.md) | Roadmap de mejoras por tandas, con verificación |
| [`docs/sketchfab-coverage.md`](sketchfab-coverage.md) | Cobertura GLB localizados en Sketchfab (licencias/uids) |
| [`docs/react-bits-estudio.md`](react-bits-estudio.md) | Estudio de patrones de animación aplicados |
