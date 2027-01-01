# Estudio: react-bits (DavidHDev/react-bits) aplicado a Bayzen

Fecha: 2026-12-31 · Repo: https://github.com/DavidHDev/react-bits (55.9k★, JS/TS+CSS/Tailwind)
Licencia: MIT + Commons Clause — este estudio implementa equivalentes propios ligeros de los patrones, sin copiar código de la librería.

## Qué es

La mayor librería abierta de componentes animados para React (220+): cada componente existe en 4 sabores (JS/TS × CSS/Tailwind) con demo en vivo. Categorías relevantes: Text Animations (33), Animations (39), Components y Backgrounds.

## Candidatos evaluados para una herramienta profesional de taller

| Componente react-bits | Veredicto | Motivo |
|---|---|---|
| **CountUp** | ✅ Implementado (`src/components/CountUp.tsx`) | Contadores de dinero que suben con easing en el Panel (facturación, beneficio neto, sin cobrar). rAF + respeta `prefers-reduced-motion`. |
| **SpotlightCard** | ✅ Implementado (`spotlight-card` en CSS + `onSpotlightMove`) | Halo que sigue al puntero en tarjetas de coche de la página de marca. |
| **AnimatedList / FadeContent** | ✅ Implementado (`.animate-rise` escalonado por índice) | Entrada de filas del flujo del taller, rejilla de marcas y tarjetas de modelos (delay 45ms×índice, desactivado con reduced-motion). |
| Magnet / PixelMagnet | ❌ Descartado | Botones imantados: gesto decorativo en una herramienta de trabajo diario; friction sin beneficio. |
| TiltedCard (tilt 3D) | ❌ Descartado | Inclinación 3D en tarjetas de datos: distracción y mareo; choca con el estilo sobrio shadcn. |
| CircularText / DecryptedText / SplitText / BlurText | ❌ Descartado | Efectos tipográficos de landing page; en paneles operativos restan legibilidad. |
| Dock (morphing) | ❌ Descartado | Navegación tipo dock de macOS: la app ya tiene navegación por pestañas clara. |
| ShinyText / GradientText | ⚠️ Parcial | El brillo *animado* se descartó (ruido frente a datos financieros); sí se usa texto con degradado estático (`text-shine-gradient`) en las cifras clave del Panel. |
| Backgrounds (ASCII, plasma, waves…) | ❌ Descartado | Fondos animados permanentes compiten con el contenido; se probaron como variantes y ganaron los fondos tranquilos. |

## Resultado aplicado

- Panel: cifras con CountUp, filas del flujo con entrada escalonada.
- Página de marca: tarjetas de coche con spotlight + entrada escalonada, contadores de modelos/3D/en taller animados.
- CSS: `@keyframes bayzen-rise`, `.spotlight-card::before` con variables `--spot-x/y`, todo anulado con `prefers-reduced-motion: reduce`.

## Nota

Los patrones se han reimplementado de forma nativa (sin dependencia nueva ni código copiado), coherente con el estilo único shadcn de la app.
