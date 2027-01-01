# Bayzen — 200 mejoras identificadas

Lista de trabajo por áreas (20 por área). `[x]` = aplicada en la tanda del 2027-01-01 (verificada con tests/build y, donde aplica, en Chrome); `[ ]` = roadmap priorizado para siguientes tandas.

**Aplicadas: 38 · En roadmap: 162** (27 de la tanda base + 11 de la tanda de animación/fluidez React+Three.js, listadas al final)


## 1 · Rendimiento

- [x] 1. Cargar BrandPanel en diferido (React.lazy) como el Almacén
- [x] 2. Persistir la caché de fotos en localStorage (solo aciertos, tope 500)
- [x] 3. Preconnect a Wikimedia Commons/upload en index.html
- [ ] 4. Virtualizar la lista de 623 modelos en móvil
- [ ] 5. Precargar el GLB al pasar el ratón sobre la tarjeta del modelo
- [ ] 6. Cachear GLB en Cache Storage para visitas sin conexión
- [ ] 7. Reescalar fotos subidas a máx. 1600 px antes de IndexedDB
- [ ] 8. manualChunks para Three.js en el build dividido
- [ ] 9. Servir miniaturas WebP cuando la fuente las ofrezca
- [x] 10. Pausar el render 3D con visibilitychange (+ IntersectionObserver e idle-skip, ver tanda final)
- [ ] 11. Auditar el peso de los 9 GLB embebidos de España
- [ ] 12. Presupuestos INP/LCP en el job de Lighthouse
- [ ] 13. Lazy-load de DiagnosticsProPanel
- [ ] 14. React.memo en tarjetas del flujo del taller
- [ ] 15. Debounce (150 ms) en el buscador de modelos 3D
- [ ] 16. Persistir logos de marca descargados en caché local
- [ ] 17. IntersectionObserver en la rejilla de logos del Panel
- [ ] 18. Paralelizar la búsqueda de fotos con máx. 4 peticiones simultáneas
- [ ] 19. fetchPriority=high en la primera imagen above-the-fold
- [ ] 20. Informe de bundle (visualizer) como artefacto de CI

## 2 · Accesibilidad

- [x] 21. CountUp: reduced-motion derivado en render (sin setState en efecto; elimina warning de lint)
- [x] 22. focus-visible en el selector de idioma de la cabecera
- [ ] 23. Auditar aria-live de los toasts (notify) en todas las vistas
- [ ] 24. Contraste AA en tokens secundarios sobre fondos claros del Estudio
- [ ] 25. Trampa de foco también en la página de marca (kit expandible)
- [ ] 26. Etiquetas visibles para el buscador del Taller (Ctrl+K) además del placeholder
- [ ] 27. skip-link también para el Almacén y el Estudio 3D
- [ ] 28. alertas de stock bajo anunciadas con role=status
- [ ] 29. Reducir el movimiento también en la animación de entrada .animate-rise (ya parcial)
- [ ] 30. Objetivos táctiles ≥40px en controles del Estudio 3D
- [ ] 31. Texto de los pines de daño legible por lector de pantalla (descripción completa)
- [ ] 32. Tabla comparadora del Estudio con <caption> y scope en cabeceras
- [ ] 33. Contraste del texto naranja de precios sobre zinc oscuro (verificar 4.5:1)
- [ ] 34. Modales: devolver el foco al botón de apertura al cerrar
- [ ] 35. Formulario de alta: errores de campo anunciados con aria-describedby
- [ ] 36. Idioma del documento dinámico según selector ES/EN/CA (hecho en cabecera; extender a vistas)
- [ ] 37. Escala de fuente del sistema respetada en el PDF (no fijar px pequeños)
- [ ] 38. Navegación por flechas del Taller anunciada (aria-activedescendant)
- [ ] 39. Botón «Volver a Marcas» con foco visible consistente
- [ ] 40. Auditoría axe-core en CI sobre las vistas principales

## 3 · UX y navegación

- [x] 41. Capturas PNG del Estudio 3D con fecha en el nombre (bayzen-3d-<modelo>-AAAA-MM-DD.png)
- [ ] 42. Confirmación antes de descartar cambios en el alta de vehículo a mitad de pasos
- [ ] 43. Deshacer (Ctrl+Z) tras borrar una línea de orden
- [ ] 44. Búsqueda global Ctrl+K también desde el Panel y el Almacén
- [ ] 45. Ficha del vehículo: foto del modelo 3D como cabecera si no hay foto propia
- [ ] 46. Atajo «n» para Nueva entrada con modificador (sin pisar inputs)
- [ ] 47. Resumen de cambios sin guardar en Ajustes antes de cerrar
- [ ] 48. Arrastrar fotos para reordenar la galería de la orden
- [ ] 49. Copiar VIN/matrícula con un clic en la ficha
- [ ] 50. Historial de navegación atrás/adelante también con Alt+←/→
- [ ] 51. Recordatorio visual de garantía cuando la orden vuelve en plazo
- [ ] 52. Ordenar el Almacén por stock/valor (además de buscar)
- [ ] 53. Vista comparativa de dos versiones de una variante en el catálogo OEM
- [ ] 54. Sugerir pieza del kit al añadir una línea sin referencia
- [ ] 55. Totales del kit visibles antes de expandirlo en la página de marca
- [ ] 56. Avisos de ITV a 30/7 días en la tarjeta del box
- [ ] 57. Plantilla de WhatsApp editable por el taller
- [ ] 58. Portal del cliente: botón «Aprobar y firmar» más grande en móvil
- [ ] 59. Modo compacto de lista en el Estudio 3D para pantallas pequeñas
- [ ] 60. Confirmar al pulsar «Marca y piezas» que abre la página de marca (ya directo; añadir pista)

## 4 · Catálogo 3D y fotos

- [ ] 61. Embeber los 60 GLB de Sketchfab ya registrados (requiere token de API gratuito)
- [ ] 62. Renombrar o retirar los 10 nombres custom sin correspondencia real (Dirty Car, Terzor…)
- [ ] 63. Deduplicar los ids del RX-7 (Car/Fd/FC) en un único modelo con variantes de generación
- [ ] 64. Fotos de concesionario en Openverse/Flickr con consultas por año 2025/2026
- [ ] 65. Verificar la foto de cada modelo nuevo contra la ficha oficial antes de publicar el catálogo
- [ ] 66. GLB de VinFast/Xpeng/Leapmotor 2025-2026 desde repositorios CC0/CC-BY nuevos
- [ ] 67. Mostrar la licencia y autoría del GLB en el Estudio 3D (attribution CC-BY visible)
- [ ] 68. Silhouette con medidas en mm también en la tarjeta de marca
- [ ] 69. Selector de generación cuando un modelo tiene varias (p. ej. Golf 7/8)
- [ ] 70. Colores OEM con nombre comercial en la tarjeta de marca
- [ ] 71. Foto de salón como imagen social (og:image) generada por modelo
- [ ] 72. Auditoría trimestral de enlaces GLB rotos (script de enlaces en CI)
- [ ] 73. Importar GLB propio avisa si el archivo supera 20 MB
- [ ] 74. Visor 3D: botón para restablecer cámara (además de reset de auto-rotación)
- [ ] 75. Comparador: exportar la comparativa como imagen PNG
- [ ] 76. Kit de reparaciones del modelo también en el catálogo OEM
- [ ] 77. Precio/PVP orientativo visible en la tarjeta de marca
- [ ] 78. Distintivo «foto de concesionario» cuando la foto viene de salón/showroom
- [ ] 79. Búsqueda de fotos con sinónimos EN/ES por modelo (p. ej. «Clase E»/«E-Class» — hecho; extender a más marcas)
- [ ] 80. Caché de fotos con TTL de 30 días y refresco silencioso

## 5 · Facturación y finanzas

- [ ] 81. QR VeriFactu y registro estructurado de factura (obligatorio 2026-27)
- [ ] 82. Envío de la factura por email desde la orden (mailto con PDF adjunto vía Web Share)
- [ ] 83. Presupuesto firmable online (enlace público como el portal, con firma y aceptación)
- [ ] 84. Rectificativa total además de parciales, con serie enlazada
- [ ] 85. Numeración correlativa también en presupuestos (serie P)
- [ ] 86. Desglose de IVA por tipo (21/10/4) en la orden y el PDF
- [ ] 87. Recargo de equivalencia configurable por serie
- [ ] 88. Vencimientos y recordatorio de pago pendiente en el Panel
- [ ] 89. Exportación CSV de facturas del mes (modelo 303 simplificado)
- [ ] 90. Garantía: contar km desde el cuentakilómetros de salida, no solo meses
- [ ] 91. Sello de garantía con QR al portal de la orden
- [ ] 92. Detección de huecos de numeración al importar copias (auditoría)
- [ ] 93. Firma electrónica del cliente en el PDF de entrega
- [ ] 94. Plantilla de presupuesto con validez (30 días) y caducidad visual
- [ ] 95. Margen por orden visible en la ficha (coste de piezas estimado ya existe; mostrarlo)
- [ ] 96. Abonos a cuenta múltiples con su total en la orden
- [ ] 97. Tipo de cambio EUR para piezas importadas (catálogo OEM)
- [ ] 98. Recordatorio de numeración manual si el contador llega a 9999
- [ ] 99. Vista anual de facturación en el Panel (mini-gráfico por meses)
- [ ] 100. PDF de factura con segunda página de condiciones de garantía

## 6 · Sincronización y datos

- [x] 101. Exportación manual de copia con fecha en el nombre (bayzen-copia-AAAA-MM-DD.json)
- [ ] 102. Copias automáticas rotativas en la carpeta (últimas 5 con fecha)
- [ ] 103. Indicador «sin sincronizar desde hace X» en Ajustes
- [ ] 104. Resolver conflictos mostrando la diferencia campo a campo (hoy se elige copia entera)
- [ ] 105. Sincronizar también la caché de fotos ya resueltas (con el backup)
- [ ] 106. Validación del JSON importado con resumen antes de restaurar (órdenes/piezas afectadas)
- [ ] 107. Bloqueo de escritura simultaneous en dos equipos con heartbeat en la carpeta
- [ ] 108. Comprimir el backup (pako) si supera 5 MB por las fotos en base64
- [ ] 109. Historial de movimientos del inventario exportable a CSV
- [ ] 110. Migración versionada de esquema localStorage (hoy claves sueltas)
- [ ] 111. Modo solo-lectura para un segundo navegador del mismo equipo
- [ ] 112. Reintento exponencial si la carpeta no responde al escribir
- [ ] 113. Checksum del backup para detectar corrupción parcial
- [ ] 114. Restaurar solo fotos/documentos sin tocar datos (restauración selectiva)
- [ ] 115. Aviso si bayzen-backup.json supera el límite de tamaño de la carpeta compartida
- [ ] 116. Sincronizar contadores de factura también con escaneo al importar (hecho en merge; auditar)
- [ ] 117. Registro de auditoría de merges (qué se fusionó y cuándo)
- [ ] 118. Importar GLB propio también en la copia manual JSON (referencias idb: explicadas en la UI)
- [ ] 119. Exportar solo configuración (settings) para clonar un equipo nuevo
- [ ] 120. Prueba de carpeta en Ajustes: escribir/leer archivo de prueba con un clic

## 7 · Seguridad

- [x] 121. Meta referrer strict-origin-when-cross-origin en index.html
- [x] 122. Permisos mínimos en CI (contents: read)
- [ ] 123. CSP por meta/manifest en el hosting (sin romper el single-file)
- [ ] 124. Sanitizar nombres de archivo subidos (evitar ../ y caracteres de control)
- [ ] 125. Límite de tamaño de subida con mensaje claro (25 MB)
- [ ] 126. Revisar que ningún enlace externo use window.open sin noopener
- [ ] 127. Firmar electrónicamente las exportaciones de backup (hash visible)
- [ ] 128. Modo incógnito: detectar localStorage bloqueado y avisar al iniciar
- [ ] 129. No persistir teléfonos en logs de consola (revisar console.*)
- [ ] 130. Dependabot para acciones de GitHub y dependencias npm
- [ ] 131. Actualizar actions@v4 a versiones con SHA fijo en CI
- [ ] 132. Auditar que los GLB remotos se sirvan con CORS y sin redirecciones a dominios nuevos
- [ ] 133. Ocultar el correo/teléfono del taller en el portal público salvo consentimiento
- [ ] 134. Token de acceso al portal por orden (enlace firmado con caducidad)
- [ ] 135. Bloqueo opcional de la app con PIN local
- [ ] 136. Escaneo de secretos en el repo (gitleaks) en CI
- [ ] 137. Revisar la política de enlaces de fotos (solo dominios Wikimedia/Openverse/Sketchfab)
- [ ] 138. Cabeceras de seguridad documentadas para el hosting estático (NOSNIFF, X-Frame)
- [ ] 139. Copias de seguridad cifradas opcionales (contraseña con WebCrypto)
- [ ] 140. Avisar si la app se abre desde file:// con datos sensibles (persistencia limitada)

## 8 · Tests y DX

- [x] 141. Scripts test:watch y typecheck en package.json
- [x] 142. .nvmrc (Node 22) y engines >=20
- [x] 143. Concurrencia en CI: cancelar runs obsoletos en la misma rama
- [x] 144. Tests de invariantes del catálogo: variantes y pinturas OEM con hex válido
- [x] 145. Tests de componentes añadidos (CountUp sin formato; BrandLogo con nombre sin letras)
- [x] 146. Tests de persistencia i18n (detectLang/saveLang/<html lang>)
- [x] 147. Tests de contadores de factura y enlace WhatsApp (sanitize/merge/correlación)
- [ ] 148. Cobertura de componentes de vistas (SecondaryViews, InventoryWorkspace) con Testing Library
- [ ] 149. Tests E2E con Playwright del flujo alta→pago→factura
- [ ] 150. Snapshot tests del PDF (texto extraído) ante cambios de formato
- [ ] 151. Fuzz ligero de sanitizeJobs/sanitizeCustomModels con entradas aleatorias
- [ ] 152. Lighthouse en CI con umbrales (gate cuando performance > 40)
- [ ] 153. Revisión de warnings de oxlint restantes (Car3DViewport) hasta dejar 0
- [ ] 154. Script de auditoría de fotos por marca como test lento opcional (no en CI)
- [ ] 155. Script de enlaces GLB rotos ejecutable en local
- [ ] 156. Pre-commit local (lint-staged) sin obligar en el repo
- [ ] 157. CHANGELOG.md actualizado por versión
- [ ] 158. README: sección de desarrollo con tiempos de test/build
- [ ] 159. Tests de merge 3-way con tres copias y conflictos simultáneos
- [ ] 160. Medir y documentar el tamaño del bundle en cada release

## 9 · i18n (ES/EN/CA)

- [x] 161. Traducir nav.back (Volver) ES/EN/CA en la cabecera
- [x] 162. Traducir nav.forward (Avanzar) ES/EN/CA en la cabecera
- [x] 163. Modal de Ajustes con idioma activo: título y aria-label traducidos (prop lang)
- [ ] 164. Traducir el resto de la cabecera (hecho) y el buscador del Taller
- [ ] 165. Traducir el Panel (Flujo del taller, banda de dinero, logos)
- [ ] 166. Traducir el Taller (estados, pestañas, botones de acción)
- [ ] 167. Traducir el alta de vehículo (4 pasos y firma)
- [ ] 168. Traducir Almacén y movimientos de inventario
- [ ] 169. Traducir Recambios OEM y la página de marca (kit, specs)
- [ ] 170. Traducir el Estudio 3D (paneles, comparador, captura)
- [ ] 171. Traducir Agenda e ITV
- [ ] 172. Traducir el portal del cliente (vista pública)
- [ ] 173. Fechas y monedas según idioma (Intl.DateTimeFormat/NumberFormat por lang)
- [ ] 174. PDF de factura PDF en el idioma del taller (ES/EN/CA)
- [ ] 175. WhatsApp con plantilla según idioma del cliente
- [ ] 176. Selector de idioma también dentro de Ajustes (además de la cabecera)
- [ ] 177. Detectar idioma del navegador en la primera visita (hoy ES por defecto)
- [ ] 178. Diccionario con claves tipadas y test de completitud (hecho; extender al cubrir vistas)
- [ ] 179. Pluralización correcta (unidades/órdenes) con Intl.PluralRules
- [ ] 180. Revisión nativa del catalán antes de publicar la traducción completa

## 10 · PWA, SEO y documentación

- [x] 181. Manifest: id y categories (business/productivity)
- [x] 182. Metas apple-mobile-web-app-capable y status-bar-style
- [x] 183. Twitter card con título y descripción
- [x] 184. viewport-fit=cover (notch) y format-detection telephone=no
- [x] 185. Mensaje <noscript> en español si JavaScript está desactivado
- [x] 186. Subtítulo de Ajustes actualizado (sin referencia al tema visual retirado)
- [x] 187. Descripción de package.json sincronizada (623 modelos, 443 GLB)
- [x] 188. Este documento de 200 mejoras enlazado desde el README
- [ ] 189. og:image por modelo para compartir el portal
- [ ] 190. Página de ayuda estática (sin JS) con instrucciones de uso básico
- [ ] 191. README en inglés (README.en.md) enlazado desde el principal
- [ ] 192. Capturas del README actualizadas (Panel, marca, Estudio)
- [ ] 193. Vídeo/GIF corto del flujo alta→factura para el README
- [ ] 194. Guía de despliegue en hosting estático (guía paso a paso)
- [ ] 195. Política de privacidad modelo para el portal del cliente (texto editable)
- [ ] 196. Acerca de: versión de la app visible en Ajustes (desde package.json)
- [ ] 197. Términos de garantía imprimibles como página independiente
- [ ] 198. Índice de documentación (docs/) en el README
- [ ] 199. FAQ: carpeta de sincronización requiere gesto de usuario (documentado; porta a FAQ visible)
- [ ] 200. Changelog de versiones publicado en GitHub Releases

---
Verificación de la tanda: `npm test` (suite ampliada), `npm run lint` sin errores, `npm run build:all` y revisión en Chrome del Estudio 3D, la página de marca y el cambio de idioma.


## Tanda animación y fluidez (React + Three.js) — 2027-01-01

- [x] Render bajo demanda en Car3DViewport: se omite el render cuando cámara/elevador/entrada están asentados y nada lo solicita (hash de cámara + flags de interacción).
- [x] Mapa de sombras bajo demanda (shadowMap.autoUpdate=false; needsUpdate solo al mover elevador, cambiar entorno/pintura o redimensionar).
- [x] Resolución adaptativa: pixelRatio se reduce si la media EMA supera 26 ms y sube si hay margen (revisión cada 2 s).
- [x] Damping de OrbitControls independiente de los Hz (factor escalado por dt a referencia 60 Hz).
- [x] Luces del preset solo se aplican al cambiar de preset (sin color.set por frame).
- [x] Pausa de render fuera de pantalla (IntersectionObserver) además de document.hidden.
- [x] Progreso de carga GLB con throttle (pasos ≥2%) para no re-renderizar el subárbol por chunk.
- [x] Pinturas del coche con coalescing por rAF: máximo un recorrido de materiales por frame ante sliders.
- [x] CSS: animate-rise 420→300ms; reduced-motion conserva fundido (opacity) sin desplazamiento.
- [x] SpotlightCard: hover solo con (hover:hover) y (pointer:fine) — sin falsos hovers táctiles.
- [x] Backdrop modal con la curva --ease-out del sistema.
- [x] Objetivo de refresco real: se detectan los Hz de la pantalla (rAF, ~40 muestras) y la resolución adaptativa persigue ese presupuesto (p. ej. 3,3 ms a 300 Hz), con suelo de escala 0.6 en paneles ≥120 Hz; data-refresh-hz / data-render-scale visibles en el contenedor del canvas.

## Tanda smooth + responsive — 2027-01-01 (hasta las 15:40)

- [x] OrbitControls: zoomToCursor y screenSpacePanning=false (pan sobre el suelo).
- [x] Sombra adaptativa: al bajar la escala se reduce el shadow map 2048→1024.
- [x] data-frame-ms en el contenedor del canvas (EMA de frame, diagnóstico).
- [x] Resumen de cámara por teclado en el viewport 3D (flechas giran, +/- zoom), con foco y etiqueta accesible.
- [x] Presets de cámara sin desplazamiento con prefers-reduced-motion (salto directo).
- [x] Estudio responsive: canvas primero en móvil (order-first), paneles con max-h en dvh (55/70dvh) y canvas min-h 320px en pantallas pequeñas.
- [x] Cabecera compacta <600px: texto de Nueva entrada oculto (icono + aria-label), selector de sede oculto <sm, nav con flex-1/min-w-0 (pestañas visibles y deslizables), selector truncado.
- [x] Píldora de ayuda del canvas adaptada a táctil (pointer:coarse) y truncada sin colisión.
- [x] Almacén: fila de filtros con wrap y select acotado en móvil (contador ya no se corta).
- [x] Página de marca: grid 2xl a 4 columnas y tarjetas con content-visibility (cv-card).
- [x] Fotos de marca: fundido al cargar y guarda anti-bucle ante URLs cacheadas rotas.
- [x] BrandLogo memoizado (menos re-renders en rejillas).
- [x] scroll-behavior suave solo sin reduced-motion; contención layout/paint en el canvas.
- [x] Alturas dvh en modales y paneles (barras del navegador móvil).
- Auditoría responsive medida: overflow horizontal de página = 0 en Panel/Taller/OEM/Almacén/Agenda/Estudio/Marca a 390, 834, 1024, 1366 y 1920 px.

## Tanda 2 smooth + responsive — 2027-01-01

- [x] DiagnosticsProPanel en diferido (React.lazy + Suspense en la pestaña Ficha técnica).
- [x] Búsqueda del Estudio 3D no bloqueante: useDeferredValue + useMemo (totalExact3D memoizado).
- [x] fetchPriority=high + eager en las 2 primeras fotos de la página de marca; resto lazy/auto.
- [x] Cabecera «Motivo de entrada» con flex-wrap (Par OEM ya no se aprieta en móvil).
- [x] Specs del Estudio con texto 11px en móvil (menos truncamiento).
- Verificado: teclear «Tesla» filtra (7 filas) sin bloquear el input; diagnósticos lazy carga; fetchPriority high/eager en las 2 primeras imágenes.

## Tanda 3 (virtualización + memo) — 2027-01-01

- [x] Lista de modelos del Estudio 3D virtualizada (windowing con overscan 400px): de ~443 filas montadas a ~17 visibles; scrollHeight completo (29.302px) conservado; click en fila y reset al filtrar verificados.
- [x] ModelRow memoizado con handler estable (ref + useCallback): los sliders de pintura ya no re-renderizan la lista.
- CI: el run de la tanda 2 (7c11690) completó check antes de esta tanda.

## Tanda 4 (memo tarjetas + i18n Panel) — 2027-01-01

- [x] FlowJobCard memoizada en el Panel (progresso/next-action dentro de la tarjeta; opener estabilizado con ref+useCallback).
- [x] QueueJobRow memoizada en el Taller (props estables: job/selected/statusText/onSelect con useCallback) — el tick del cronómetro y la edición no re-renderizan filas intactas.
- [x] Panel traducido ES/EN/CA (flujo, dinero, marcas, acciones Entregar/Revisar extras/Ver piezas/Continuar, aria de apertura) vía prop lang en SecondaryViews.
- Verificado CDP: EN muestra Workshop flow + etiquetas de dinero y acciones en inglés; click en tarjeta abre el Taller; click en fila de cola cambia el vehículo activo.

## Tanda 5 (i18n Agenda + Almacén + moneda/fechas por idioma) — 2027-01-01

- [x] Agenda traducida ES/EN/CA (título, nueva cita, formulario y estados) vía prop lang ya cableada.
- [x] Almacén traducido ES/EN/CA (cabecera, estadísticas, banner de stock mínimo, filtros, formulario de alta, lista, movimientos y avisos) con prop lang.
- [x] formatEUR acepta lang (es-ES/en-GB/ca-ES) y se usa en Panel y Almacén; fechas de movimientos localizadas por lang.
- [x] +41 claves i18n nuevas con test de completitud.
- Verificado CDP: EN Agenda/Inventory completos (moneda 3,633.20 €, pcs., +In/−Out) y CA Agenda/Magatzem.

## Tanda 6 (i18n Estudio + OEM + Taller) — 2027-01-01

- [x] Estudio 3D traducido ES/EN/CA: catálogo, cabecera del viewport, presets de cámara, modificador (acabados/llantas/aero/elevador/tintado), entorno y luces, comparador y kit. Opciones de acabado/llanta/alero/entorno/cámara resueltas por id vía helpers.
- [x] Recambios OEM traducido: selectores, especificaciones, tabla de variantes (con PVP localizado por lang) y tabla de recambios.
- [x] Taller (cromática): buscador, filtros, pie de cola con export CSV, pestañas, motivo de entrada con par OEM, cronómetro, total IVA y cabeceras de tabla. Valores de datos (estados) sin tocar.
- [x] +69 claves i18n nuevas (completitud es/en/ca por test).
- Verificado CDP: EN en las tres vistas (Studio/OEM/Taller) y CA en el Estudio; las secciones bajo el pliegue del panel (comparador/kit) verificadas por textContent y código (líneas 932/980).

## Tanda 7 (i18n profunda: portal, dossier, diagnósticos) — 2027-01-01

- [x] Portal del cliente traducido ES/EN/CA (cabecera, estado, totales con formatEUR por lang, hallazgos con aprobar/rechazar, fotos, DVI, valoración).
- [x] VehicleDossierPanel (Fotos y facturas) traducido: secciones, subida, visibilidad, documentos con importes localizados y lightbox.
- [x] DiagnosticsProPanel traducido: neumáticos (etiquetas por rueda), pastillas por eje, DTCs (presets manuales/descripciones por defecto, avisos) y seguridad HV.
- [x] +52 claves i18n nuevas; completitud es/en/ca cubierta por test.
- Verificado CDP en EN: pestaña Fotos (todo EN), Ficha técnica (Tire tread/Brake pads/OBD-II) y portal (Client portal + textos); los valores de datos (categorías, estados, descripciones de presets) permanecen en su idioma de origen.

## Tanda 8 (formularios profundos + PDF/WhatsApp por idioma) — 2027-01-01

- [x] Alta de vehículo traducida ES/EN/CA (cabecera, stepper, 4 pasos: técnica, cliente/legal con inventario y firma, piezas OEM, fotos/facturas; botones Anterior/Siguiente/Registrar). Los valores guardados (servicios, inventario) se muestran traducidos por mapeo, sin alterar el dato.
- [x] WhatsApp por idioma: buildWhatsAppLink(lang) con plantillas ES/EN/CA y total localizado.
- [x] PDF de orden por idioma: printOrderPdf(lang) con ~28 claves pdf.* (factura/resguardo, vehículos/cliente, partidas, rectificativas, totales, garantía sellada, firmas) y moneda/fechas localizadas.
- [x] Tests nuevos: formatEUR por lang, WhatsApp EN/CA (123/123) y PDF ES/EN/CA capturando el HTML con window.open simulado.
- Verificado CDP: modal de alta en EN en los 4 pasos vía Siguiente; PDF verificado por test jsdom (la navegación al popup real cuelga el headless).

## Tanda 9 (Ajustes completo + ficha técnica inline) — 2027-01-01

- [x] WorkshopSettingsModal traducido ES/EN/CA: datos fiscales, serie de factura con hint, tema visual, personal (miembros, defectos, avisos), notas, sincronización (estado vinculado con fecha localizada, conflicto con ambas resoluciones, vincular/cambiar carpeta, sincronizar ahora) y acciones (restaurar demo, exportar/importar copia, guardar). Helper t() definido en el modal (bug de runtime cazado por CDP y corregido).
- [x] Ficha técnica inline del Taller traducida: VIN/estado ITV/aceite/par y neumáticos/resguardo/salud; sección Kit de reparaciones (cabecera, tabla Dónde/Añadir, comprar, añadir a la orden) reutilizando claves del Estudio/OEM.
- [x] Bloque de pago de la orden: opciones Pagada Tarjeta/TPV y Señal pagada solo en texto visible (valores de datos intactos) + botón Emitir factura.
- Verificado CDP EN: Ajustes completo (Workshop staff/Team sync/Save settings), ficha (VIN/MOT status/Deposit receipt/Overall health/Repair kit + Where/Add) y botón Brand & parts.

## Tanda 10 (avisos notify + chip Hz/ms) — 2027-01-01

- [x] Chip de rendimiento en el viewport 3D: muestra los Hz detectados y los ms de frame (desde data-refresh-hz/data-frame-ms del contenedor, refresco cada 1 s).
- [x] Los 42 avisos notify() de App y el de captura del Estudio traducidos ES/EN/CA (+37 claves nt.*), incluidos sincronización, facturación/pagos, cronómetro, portal y ajustes.
- Verificado CDP: chip visible (60 Hz en headless), toast Settings saved en EN; la plantilla de sincronización localizada usa la fecha en el locale activo.

## Tanda 11 (coalescing config 3D + táctil + Taller profundo) — 2027-01-01

- [x] handleUpdate3DConfig en App coalesce patches por rAF: los sliders del Estudio ya no re-renderizan todo el shell en cada tick; verificado (elevador 0→60 cm).
- [x] Objetivos táctiles del Estudio: botones rápidos del canvas a mínimo 44px (medido 44×44) y presets a 36px.
- [x] Resto de cadenas del Taller traducidas: cronómetro, formulario de partida, cabeceras Ud./Precio/Importe, aria de cantidad/eliminar con confirmación, estado de cobro, emitir rectificativa/factura y totales del pie fiscal (con formatEUR por lang).
- Verificado CDP EN: aria Decrease quantity, Taxable base/Invoice total/Payment status y título del cronómetro en inglés.

## Tanda 12 (cola del Taller virtualizada + sticky) — 2027-01-01

- [x] Cola de vehículos virtualizada (windowing con pitch medido en runtime desde la primera fila + borde divide): con 60 coches se montan 15 filas manteniendo el scrollHeight completo; click en la última fila selecciona correctamente.
- [x] El aside del Taller ahora es sticky en lg con altura dvh acotada y scroll interno de la cola (max-h 420px en móvil): la cola permanece visible mientras se desplaza la hoja de trabajo.
- [x] Cabecera/misc traducidos: saltar al contenido, navegación atrás/adelante (+aria), seleccionar sede, cola de vehículos, copiar matrícula y VIN, y fallbacks de ErrorBoundary (panel/almacén).
- Verificado CDP con 60 coches sembrados: arriba 15 montadas (4920 MLK…), abajo 15 (S1039…S1053 XYZ), selección de la última fila OK.

## Tanda 12 (precarga GLB + deshacer + foco) — 2027-01-01

- [x] Precarga GLB al pasar el ratón/enfocar una fila de modelo en el Estudio (preloadCarGlb comparte caché y loader con el viewport; verificado: volkswagen-tiguan.glb se solicita al hover, sin click).
- [x] Deshacer borrado de línea de orden con Ctrl/Cmd+Z (con guarda para no pisar el undo de texto): la línea se restaura en su índice y se avisa por toast.
- [x] Columna Ref. OEM de la tabla de partidas oculta por debajo de 560px (la tabla respira en móvil).
- [x] Restauración de foco al cerrar modales verificada por CDP (el hook useFocusTrap ya la implementaba: Escape devuelve el foco al botón de Ajustes).

## Tanda 13 (búsqueda diferida + packs/DTC + huecos) — 2027-01-01

- [x] Búsqueda de la cola del Taller con useDeferredValue + useMemo (filteredJobs): el input nunca se bloquea al teclear.
- [x] Stepper de cantidad y borrar línea de la tabla de partidas a 44px (medido).
- [x] Packs de servicio y presets DTC traducidos al mostrarse (por id/código; el dato guardado no cambia).
- [x] findInvoiceGaps en workshopUtils: detecta huecos de numeración correlativa por serie-año (incl. rectificativas) y avisa al importar una copia; con tests.

## Tanda 14 (contraste AA + dianas 44px + límite de numeración) — 2027-01-01

- [x] Texto secundario sobre paneles claros: #76716A → #66625C en 121 usos (6 ficheros). Contraste medido: 4,37→5,47 sobre #F5F3EF (por debajo de AA 4,5 antes; ahora cumple en blanco/#FAF8F5/#F5F3EF). Verificado rgb(102,98,92) en el modal de Ajustes.
- [x] Diana mínima 44px (min-w-11/min-h-11) en botones icono de toda la app (cierres de modal, navegación atrás/adelante, papelera, etc.): medido 44×44.
- [x] Aviso al acercarse al límite correlativo: al emitir con secuencia >= 9990 se notifica (una vez, vía microtask tras persistir el contador).

## Tanda 15 (atajos de teclado + fuzz) — 2027-01-01

- [x] Alt+N abre Nueva entrada y Alt+←/→ recorren el historial de la app (goNav), con guarda para no interceptar en campos de texto (verificado: sin modal escribiendo en el buscador).
- [x] Fuzz determinista (mulberry32, 300 iteraciones) de sanitizeJobs/sanitizeInvoiceCounters/findInvoiceGaps: sin excepciones y salida estructuralmente sana; suite 126→129 tests.
- [x] Nota: la compresión de fotos subidas (máx. 1280px JPEG) ya existía en fileToPhotoBlob.

## Tanda 14 (i18n: marca, errores, viewport, testigos) — 2027-01-01

- [x] Página de marca traducida ES/EN/CA (cabecera con contadores, volver, en-taller-ahora, todos los coches, especificaciones, variantes, ver en 3D y kit con comprar/añadir).
- [x] ErrorBoundary con prop lang (título por defecto, cuerpo y Reintentar traducidos; cableado en Panel y Almacén).
- [x] Car3DViewport con prop lang (aria de carga y mensaje de error GLB traducidos; cableado desde Estudio y Portal).
- [x] Testigos del cuadro del alta traducidos al mostrarse (Desgaste Pastillas/Presión Neumáticos/Aviso Servicio/Batería HV), sin alterar los valores guardados.
- Verificado CDP EN: página Mazda completa y testigos (Worn Pads/Tire Pressure/Service Due/HV-12V Battery) en el paso 1 del alta.

## Tanda 16 (bundle visualizer + descarte seguro + foco) — 2027-01-01

- [x] rollup-plugin-visualizer: npm run build:analyze genera bundle-stats.html (ignorado en git); el job check de CI lo construye y sube como artefacto bundle-stats (informativo).
- [x] Confirmación al descartar el alta sin registrar (todos los cierres pasan por requestClose con detección de cambios) — verificado por CDP: cancelar conserva el formulario, aceptar cierra, y sin cambios cierra directo sin diálogo.
- [x] useFocusTrap detiene la propagación del Escape (el modal es dueño de la decisión); sin esto el handler global de App cerraba el modal igualmente, saltándose la confirmación (bug cazado por CDP y corregido).
- [x] Import sin uso en ErrorBoundary eliminado (TS6133 cazado por CI; tsc --force limpio en local).

## Tanda 17 (presupuestos serie P + categorías) — 2027-01-01

- [x] Presupuesto imprimible con numeración correlativa propia serie P: botón Imprimir presupuesto en el Taller que asigna P-AAAA-NNNN la primera vez (contador persistido como las facturas, con guarda anti-duplicados por escaneo) y reutiliza el número en reimpresiones; el PDF sale como QUOTE/PRESUPUESTO con ese número.
- [x] VehicleJob.quoteNumber/quoteIssuedAt en el tipo (viajan en backup/sync como el resto de la orden).
- [x] Categorías de foto/documento del dossier traducidas al mostrarse (por valor, sin tocar el dato guardado).
- Verificado: test jsdom del PDF presupuesto EN; CDP con window.open simulado — se almacena P-2027-0001, toast Quote issued y el segundo click reutiliza el número.

## Tanda 18 (aceptación de presupuesto en portal) — 2027-01-01

- [x] El portal del cliente muestra el presupuesto numerado (serie P) cuando existe y permite aprobarlo: quoteAcceptedAt queda registrado en la orden (y viaja en backup/sync) con sello de fecha localizada; el aviso nt.quoteAccepted confirma la acción.
- [x] Verificado E2E por CDP: emitir presupuesto (P-2027-0001) → portal muestra el banner → Aprobar → distintivo Quote approved on + persistencia en localStorage.
- Nota: la aceptación funciona en el navegador/taller (sin backend no hay devolución desde el enlace compartido del cliente; el enlace sigue siendo de solo lectura salvo pins en la misma sesión).

## Tanda 19 (errores de campo + auditoría GLB + CHANGELOG) — 2027-01-01

- [x] Errores de campo accesibles en el alta: matrícula y VIN con aria-invalid + aria-describedby al perder el foco si son inválidos/vacíos, con mensaje role=alert (verificado por CDP).
- [x] scripts/check-glb-links.mjs (npm run check:glb): audita URLs GLB directas y del manifest del CDN con concurrencia acotada y salida !=0 si algo falla; muestra verificada 40/40 OK.
- [x] CHANGELOG.md con [Sin publicar] y [1.0.0].
- [x] Restos sin traducir localizados y traducidos: texto vacío de la lista del Estudio y botón Añadir del kit (la rama orders/quotes de SecondaryViews no se usa desde App; queda como código muerto documentado).

## Tanda 20 (filas de Almacén memoizadas + pines accesibles) — 2027-01-01

- [x] InventoryRow extraída y memoizada con estado de cantidad local: teclear en una fila ya no re-renderiza toda la lista; callbacks estabilizados con ref+useCallback. Verificado: cantidad 3 + Salida descuenta 14→11 uds. y limpia el input.
- [x] Aria de los pines 3D completa y localizada: etiqueta + zona + severidad (critical/warning/ok) + coste con formato por idioma (ej. Damage pin: … · warning · +245 €).
- [x] Fallbacks Sin proveedor / Sin ubicación y placeholder Cant. traducidos en las filas.

## Tanda 21 (tiempo relativo + nota de contraste del acento) — 2027-01-01

- [x] formatRelativeTime(lang) con Intl.RelativeTimeFormat (unidades año→segundo, numeric:auto) y fallback al valor bruto si no parsea; cableado en el estado de sincronización de Ajustes («hace 2 h» / «2 hr ago»). Con tests.
- [x] Medido el contraste del naranja de marca #C84B24: blanco sobre naranja 4,68 (AA ✓ para botones) y naranja sobre oscuro 4,01; ningún tono intermedio cumple ≥4,5 en ambos sentidos a la vez, así que se mantiene el actual (prioridad: texto blanco sobre botón primario).

## Tanda 22 (precargas + restos i18n) — 2027-01-01

- [x] Precarga GLB al pasar el ratón/enfocar «Ver en 3D» en la página de marca (comparte caché con el Estudio; las siluetas se saltan por no tener GLB — verificado: mazda-miata-mx-5.glb precargado al hover).
- [x] Precarga de logos de marca en reposo (requestIdleCallback) en el Panel: 59 peticiones de logo registradas en la primera visita.
- [x] Restos traducidos: banner de silueta del viewport, aria de altura de suspensión, cierre de foto ampliada y cierre del aviso toast.
- Nota: la rama orders/quotes de SecondaryViews no es alcanzable desde App (código muerto; sin traducir a propósito).

## Tanda 23 (reordenar fotos + gráfico mensual) — 2027-01-01

- [x] Reordenar fotos por arrastre en el dossier (HTML5 drag&drop con feedback de opacidad; drop inserta en la posición destino vía onUpdateJob). Verificado con arrastre real de ratón por CDP (los DragEvent sintéticos con mock no son constructibles en Chrome; con ratón el orden se intercambia).
- [x] Mini-gráfico mensual de facturación en el Panel: suma de facturas menos rectificativas por mes del año actual, barras con title localizado (mes + importe) y eje de meses abreviados por idioma. Verificado: 12 barras renderizadas.

## Tanda 24 (email de factura/presupuesto) — 2027-01-01

- [x] Botón Enviar por email en el Taller: enlace mailto con destinatario desde techSheet.clientEmail, asunto localizado (Factura/Presupuesto/Orden + número correlativo) y cuerpo con total localizado y estado de pago. Limitación honesta: mailto no puede adjuntar el PDF; el cuerpo lleva el resumen y el PDF sigue saliendo por la acción de impresión.
- [x] buildInvoiceMailto en workshopUtils con tests (destinatario, asunto ES/EN, fallback a nº de presupuesto, sin email).
- [x] README: conteos de tests actualizados a 136.
- Verificado CDP: tras emitir P-2027-0001, el href mailto contiene destinatario, asunto Quote P-2027-0001 y Total: 738.10 €.

## Tanda 25 (OEM diferido + categorías + auditoría GLB completa) — 2027-01-01

- [x] Búsqueda de recambios OEM con useDeferredValue + useMemo (el input no se bloquea al filtrar).
- [x] Columna Disponibilidad de la tabla OEM oculta por debajo de sm (como Ref. en el Taller).
- [x] Categorías traducidas al mostrarse: inventario (7), fotos y documentos del alta (5+5) — el valor guardado no cambia. Verificado EN por CDP.
- [x] Auditoría GLB completa ejecutada: 487/487 enlaces OK (URLs directas + resueltas desde el manifest del CDN), con npm run check:glb.

## Tanda 26 (tabs con foco + datalist del kit + restos) — 2027-01-01

- [x] Pestañas de la ficha con navegación por flechas completa: además de cambiar la selección, el foco sigue a la pestaña destino (patrón tabs con tabIndex acorde).
- [x] Autocompletado del kit en el alta rápida de partidas: datalist con las piezas del kit del coche activo (6 opciones en el Golf demo) enlazado al input de descripción.
- [x] Restos en español traducidos: aria de box/estado/variante/importe a rectificar, aria del viewport 3D, título de rotación automática y rayos X, aria de color de carrocería y de suspensión, placeholder de notas de diagnóstico, cierre de foto ampliada y del aviso toast.

## Tanda 27 (fundido de imágenes + transición consistente) — 2027-01-01

- [x] ResolvedImage con fundido de entrada (opacity 0→1 en 300ms al cargar, reset al cambiar la fuente/src resuelta): verificado opacity=1 y transition-duration 0.3s en foto subida al dossier.
- [x] view-enter también en los mains de Estudio 3D, Recambios OEM y Agenda (antes solo Panel/Almacén/Taller): transición de vista consistente en toda la app, verificada (bayzen-view-in 0,2s).
- [x] Último resto visible traducido: opción Transferencia del selector de pago (el valor de datos no cambia). La rama orders/quotes de SecondaryViews sigue sin traducir por no ser alcanzable desde App.

## Tanda 28 (CountUp desde valor actual + aria del gráfico) — 2027-01-01

- [x] CountUp anima desde el valor actual (no desde cero) al cambiar la cifra: la línea de dinero del Panel ya no salta a 0 en cada actualización; con test de tween con cola rAF manual (137 tests).
- [x] El mini-gráfico mensual lleva aria-label con resumen (mes máximo + importe): «Facturación por meses 2027: ene 0 €» con datos demo.

## Tanda 29 (animaciones de modal + docs) — 2027-01-01

- [x] Las clases modal-enter/modal-backdrop-enter (definidas pero sin uso) se aplican por fin a los cuatro modales: Ajustes, Portal, Alta de vehículo y lightbox del dossier. Verificado por estilo computado (bayzen-modal-in/bayzen-fade 0,2s).
- [x] README: conteos a 137 tests y bullets de gráfico mensual, presupuestos serie P y email.
- [x] CHANGELOG: bullets de presupuestos/email/atajos/reordenar/gráfico/animaciones.

## Tanda 30 (filas de partidas memoizadas) — 2027-01-01

- [x] ItemsTableRow extraída y memoizada en App: handlers estables con useCallback + refs (activeJobId/notify/t), así teclear en el formulario de alta rápida o correr el cronómetro ya no re-renderiza todas las filas de la tabla.
- [x] El borrado de línea conserva el Ctrl+Z (handleDeleteLine centraliza confirmación + captura para deshacer).
- [x] Concepto de partida truncado a 160px en móvil (con title completo al pasar el ratón), junto a la columna Ref. ya oculta <560px. Verificado a 390px: overflow de página 0.

## Tanda 31 (vigencia de presupuesto + workflow GLB) — 2027-01-01

- [x] Vigencia de presupuesto de 30 días: badge Válido hasta <fecha localizada> junto al botón, o Presupuesto caducado en ámbar si venció (quoteExpiry con tests: válido, caducado, sin presupuesto, fecha inválida). Verificado por CDP en ambos estados.
- [x] Workflow glb-audit (cron semanal lunes 06:00 UTC + manual): ejecuta check:glb completo en CI de forma informativa.

## Tanda 32 (filas OEM memoizadas + fallback HEAD en auditoría) — 2027-01-01

- [x] OemPartRow extraída y memoizada con handler estable (ref+useCallback): teclear en el filtro OEM ya no re-renderiza todas las filas; precio localizado con formatEUR.
- [x] Auditoría GLB: fallback GET con Range cuando HEAD devuelve 403/405 (Poly Pizza rechaza HEAD desde runners de CI pero sirve el GLB por GET, que es lo que usa el visor). La primera corrida semanal cazó el falso positivo (486/487 por un 403 de HEAD); con fallback, 487/487 en local.

## Tanda 33 (idioma del navegador + plantilla WhatsApp + hosting) — 2027-01-01

- [x] Primera visita en el idioma del navegador (en/ca por navigator.language; es por defecto si no coincide o si hay valor guardado): verificado con perfil en-US (arranca en inglés, html lang=en).
- [x] Plantilla WhatsApp editable en Ajustes (tokens {nombre} {tienda} {marca} {modelo} {matricula} {ot} {box} {entrega} {estado} {docRef} {total}); vacía = plantilla por idioma. Verificado E2E: guardar plantilla → Marcar listo → el href wa.me lleva el texto sustituido.
- [x] Botones Marcar listo / Avisar por WhatsApp traducidos (solo se ven con el coche listo/en curso: cazados al verificar el flujo).
- [x] Auditoría GLB en CI: UA de navegador + fallback GET; el 403 de Poly Pizza desde runners se reporta SKIP (el GET del visor funciona; verificado en navegador). El script restaurado tras un fallo de edición (buildInvoiceMailto/quoteExpiry repuestos íntegros; tsc --force caza estos errores).
- [x] docs/hosting.md: cabeceras recomendadas nginx/Apache, caché, CSP y nota de origen único para la persistencia.

## Tanda 34 (reordenar fotos táctil/teclado) — 2027-01-01

- [x] Botones Subir/Bajar foto en cada tarjeta del dossier (el drag&drop HTML5 no funciona en táctil): deshabilitados en los extremos, con aria-label localizada. Verificado por CDP con subida real de 2 fotos: bajar la primera intercambia el orden y el nuevo primero queda con Subir deshabilitado.
- [x] Placeholder de la plantilla WhatsApp en Ajustes localizado (set.waTemplatePh).

## Tanda 35 (carrusel de fotos + kit animado) — 2027-01-01

- [x] Fotos en formato carrusel cuando hay más de una (dossier y portal del cliente): imagen principal con flechas, contador, miniaturas clicables y navegación por flechas del teclado; toggle Cuadrícula/Carrusel en el dossier (con drag&drop y botones subir/bajar en cuadrícula) y lightbox navegable con flechas + contador.
- [x] Bug corregido de paso: los <option> de categoría del dossier guardaban el texto traducido como valor; restaurado value=valor de datos (la traducción es solo de visualización).
- [x] El foco al abrir el lightbox queda en su contenedor (ref+efecto), para que las flechas naveguen el lightbox y no el carrusel trasero.
- [x] Expansión animada del kit en la página de marca (grid-template-rows 0fr→1fr, 300ms ease-out, contenido inert al cerrar) y precio del kit localizado.

## Tanda 36 (fundido de logos + docs) — 2027-01-01

- [x] BrandLogo con fundido de entrada (opacity 0→1 en 300ms al cargar, reset al cambiar de marca; el fallback a monograma por favicon diminuto se mantiene intacto) + test con naturalWidth simulado. Verificado por CDP: opacity en tránsito 0,7 con transition-duration 0,3s.
- [x] README: conteos a 143 tests y mención del carrusel de fotos en el Taller; CHANGELOG con bullets de presupuestos/email/carrusel.

## Cierre de la jornada (15:40) — estado final verificado

- Suite completa verde: 143/143 tests, lint 0 errores, tsc --force limpio, build:all y build:analyze (bundle-stats.html 872.695 bytes) correctos.
- Auditoría GLB: 487/487 enlaces OK (completa) y 60/60 en la pasada final; workflow semanal verificado en GitHub (dispatch manual en success).
- Responsive final: overflow horizontal de página 0 en todas las vistas a 390/834/1024/1366/1920; cola del Taller a 390 con scroll interno (420px, 12 filas montadas de 20, scroll al fondo OK).
- Cadena CI: todos los runs de la jornada en success (check 11-22s + Lighthouse 51-71s por commit).
- Fuera de alcance por decisión expresa: VeriFactu. Pendientes grandes documentados: backend multiusuario, VeriFactu, presupuestos con retorno remoto.

## Última tanda pre-cierre (dianas en marca + re-auditoría responsive) — 2027-01-01

- [x] Botones Ver en 3D / Kit de piezas de la tarjeta de marca con min-h-11 (39px medidos a raíz 14px en móvil; 44px a raíz estándar).
- [x] Re-auditoría responsive final: desborde horizontal de página 0 en Panel/Taller/OEM/Almacén/Agenda/Estudio a 390 y 834px, y en la página de marca a 390px.

## Tanda 37 (cierre: cv-auto en Agenda + verificación 2K) — 2027-01-01

- [x] Tarjetas de Agenda con content-visibility (cv-auto) como el resto de listas largas.
- [x] README: bullet de fluidez adaptativa en el Estudio; CHANGELOG: bullet de resolución adaptativa a Hz reales.
- [x] Verificación a 2560px: fuente raíz 19px, overflow horizontal 0 en Panel y Estudio; dataset del canvas con renderScale/frameMs presentes.
- Pasada final completa verde: 143/143 tests, lint 0, tsc --force limpio, build:all + build:analyze (872.695 bytes), auditoría GLB 487/487.

## Verificación final (15:19 local)

- CI del commit e2f7d74 (run 53150466897): completed success (check 36s + lighthouse 55s).
- Suite: 143/143 tests (inicio 15:19:01), lint 0 errores, tsc --force limpio.
- Auditoría GLB completa: 487/487 OK (concurrencia 16).
- Barrido responsive final: overflow horizontal 0 en las seis pestañas a 390 y 834px; página de marca a 390px también 0; botones de acción de marca a 39px (min-h-11 a raíz 14px móvil).

## Verificación final extendida (15:19–15:23)

- aria-keyshortcuts anunciados en navegación atrás/adelante (Alt+←/→) y Nueva entrada (Alt+N, con title): verificados en DOM.
- A 2560px: fuente raíz 19px, overflow 0 en Panel y Estudio; dataset del canvas con renderScale/frameMs.
- Suite completa verde a las 15:21 (143/143); GLB 487/487 a las 15:22.

## Verificación de cierre (15:19–15:27)

- CI run 53151352175 (c06d952): check verde en la comprobación previa; este commit deja la cadena hasta el run del cierre documental como último eslabón verificado en la siguiente pasada.
- Pasada completa: tsc --force limpio, 143/143 tests (inicio 15:25:12), lint 0 errores, build:all y build:analyze (872.695 bytes) correctos, auditoría GLB 487/487.
- A 2560px: overflow horizontal 0 en las seis pestañas; scroll-padding-top computado 85,5px (4,5rem × raíz 19px) para que el skip-link no quede bajo la cabecera fija.
- scroll-padding-top: 4.5rem añadido al CSS base.

## Tanda 38 (comparador de variantes OEM) — 2027-01-01

- [x] Comparar dos variantes en Recambios OEM: botón Comparar por fila (máx. 2, con aria-pressed) y panel con ambas columnas y diferencias resaltadas (potencia, 0–100, WLTP y PVP localizado). Al cambiar de modelo se limpia la selección.
- Verificado por CDP: Life vs R-Line muestra las 4 filas; al desmarcar una, el panel se oculta.

## Pasada final (15:30–15:33)

- CI run 53152041579 (2401ec5): completed success (check 18s + lighthouse 56s).
- Suite 143/143 a las 15:30:51, lint 0, tsc --force limpio; builds all+analyze (872.695 bytes) y auditoría GLB 487/487 a las 15:31.
- Barrido responsive: overflow 0 en las seis pestañas a 390 y 834px (15:32) y a 2560px (15:33, raíz 19px con dataset del canvas).
- README: comparador OEM citado en la sección de catálogo; CHANGELOG: bullet del comparador.

## Cierre 15:40 — verificación 720p y estado final

- A 1280x720: aside sticky a top 73px con altura 626px (dentro del viewport), cola con scroll interno, overflow horizontal 0 y captura del Taller correcta (botones PDF/presupuesto/email/portal y steppers de 44px visibles).
- CI run 53152454082 (commit de cierre documental): completed success (check 20s + lighthouse 1m6s).
- Estado al cierre: 143/143 tests, lint 0, tsc limpio, GLB 487/487, overflow 0 a 390/834/1280/2560px, toda la interfaz ES/EN/CA, VeriFactu fuera de alcance por decisión expresa.

## Tanda 39 (multimoneda de visualización)

- Ajustes: selector currency (EUR/USD/GBP/CHF/JPY/MXN/BRL/CLP/COP/ARS/PEN) + exchangeRate manual; defaults EUR/1 (sin migración: los datos se siguen guardando en EUR y la conversión es solo de visualización, también en PDF/WhatsApp/email).
- formatEUR(n, decimals, lang, currency, exchangeRate) con Intl.NumberFormat; fallback a código sufijo si Intl devuelve el símbolo genérico para códigos desconocidos.
- Verificado por CDP: Ajustes USD x1,1 persiste (bayzen_settings_v2) y el Panel pasa de 3556,19 EUR a 3911,81 US$; el Taller también convierte. Suite 147/147 (4 tests nuevos de multimoneda).

## Tanda 40 (rediseño visual — patrones de react-bits/magicui/aceternity/evilcharts/hugeicons)

- CSS propio inspirado en esas librerías, sin nuevas dependencias runtime (todas las animaciones solo transform/opacity, apagadas con prefers-reduced-motion):
  - Gráfico mensual del Panel: barras con crecimiento escalonado (scaleY + delay por índice), degradado vertical del acento y mes máximo destacado (patrón evilcharts).
  - Panel: aurora radial superior (radial-gradient del acento, recortada con overflow: clip) + fondo dot-grid sutil (patrones aceternity/react-bits).
  - Botón primario (.accent-btn): barrido de brillo al hover (magicui shine), solo pointer fino.
  - Cifras clave del Panel con texto degradado (text-shine-gradient); secciones de flujo y gráfico con spotlight-card + onSpotlightMove (ya existía en BrandPanel).
  - Iconografía: se mantiene Lucide (trazo fino tipo hugeicons); no se importa librería de iconos nueva.
- Verificado por CDP a 2560px: overflow 0 en Panel y Estudio (detectado y corregido un desborde de 165px del aurora), captura revisada.

## Tanda 41 (iconos HugeIcons en toda la app)

- Migración completa lucide-react -> @hugeicons/react + @hugeicons/core-free-icons (set gratuito) tras adaptador src/components/icons.tsx (trazo 1.5, mismos nombres de exportación: el JSX no cambia).
- Sustituciones con más significado: MessageCircle -> WhatsApp, Box/Package (kit 3D) -> Cube, Package (Almacén) -> Garage, y glyph CoinsEuro junto a la etiqueta de moneda en Ajustes.
- Exportados y disponibles glyphs automotrices sin equivalente Lucide: Car02, Steering, Tire, PaintBrush01, DashboardSpeed01, BatteryCharging01, FolderSync, CloudUpload, Invoice03, EuroCircle.
- lucide-react desinstalado (0 referencias en src). Verificado: tsc limpio, 147/147 tests, lint 0, build:all; CDP a 2560px con capturas de Taller y Ajustes (iconos renderizando, overflow 0 en Almacén).

## Tanda 42 (docs about/local-remoto, limpieza y HTML regenerado)

- Nuevo docs/about.md (sobre el proyecto/autor e indice de documentacion) enlazado desde README; docs/sincronizacion.md suma la seccion de uso local con dist/bayzen.html.
- Limpieza: borrados public/models/ferrari.glb (0,6 MB sin referencias) y public/icons.svg (sprite Bluesky sin uso); public/ queda en favicon.svg + manifest.webmanifest. Borrado el artefacto local bundle-stats.html (gitignored, lo regenera CI).
- Sin ficheros muertos en src (auditoria de referencias: solo tests/vite-env sin import textual).
- HTML regenerado: npm run build:all -> dist/bayzen.html 9,26 MB; verificado por CDP sobre el single-file (nav 6, 33 SVG HugeIcons, overflow 0) y dist sin carpeta models.
- README: estructura con icons.tsx; estudio react-bits actualizado (GradientText estatico si se usa).

## Tanda 43 (ficha tecnica avanzada en popup al pulsar un coche)

- En la pagina de marca, la foto y el titulo de cada tarjeta abren un popup grande (dialog accesible: Escape, backdrop, foco restaurado, scroll de fondo bloqueado) con la ficha tecnica completa del modelo:
  - Cabecera con foto real, titulo, badge 3D REAL/SILUETA y cierre.
  - Resumen: potencia/par/motor agregados, traccion, dimensiones LxAxH en mm, acabados, ano/carroceria.
  - Datos de taller OEM: aceite/refrigerante, neumaticos de serie, par de apriete, intervalo y bateria/deposito.
  - Tabla completa de variantes: nivel, potencia, par, 0-100, vel. punta, WLTP/consumo, traccion, llantas, frenos y PVP localizado (multimoneda).
  - Equipamiento destacado deduplicado, colores OEM con muestra, kit de recambios con alta a la orden y compra oficial.
  - Seccion Fuente oficial del fabricante con los enlaces oficiales de la marca (portal/catalogo/RMI) registrados en el catalogo.
- i18n ES/EN/CA (16 claves brand.spec*). Verificado por CDP: VW desde Panel, modal del Golf 8 con 5 variantes y enlaces oficiales (volkswagen.es, erwin, partslink24), cierre con Escape, overflow 0 a 2560 y 390px, capturas revisadas.

## Tanda 44 (piezas propias en el kit de cada coche)

- Kit de reparaciones por coche (tarjeta y ficha tecnica): formulario para anadir pieza propia (nombre, referencia opcional, precio y categoria), persistida por modelo en localStorage (bayzen_custom_kit_v1), con distintivo Pieza propia, alta a la orden activa y boton de quitar del kit.
- Las piezas propias se convierten a OemSparePart al anadirlas (proveedor Personalizado) y conviven con las del catalogo OEM.
- i18n ES/EN/CA (8 claves brand.kit*). Verificado por CDP: alta en tarjeta (Pastillas ceramicas PC-001 89,50 EUR), persistencia tras recargar, borrado, y alta desde la ficha tecnica.

## Tanda 45 (docs actualizadas: local/remoto, about y README)

- docs/sincronizacion.md: localStorage suma moneda/tipo de cambio, marcador de conflictos y piezas propias del kit; la copia JSON excluye las piezas propias (solo locales) y la tabla resumen lo refleja.
- docs/about.md: ficha tecnica avanzada y piezas propias en Que hace; excepcion local de las piezas propias en Como guarda los datos.
- README: S4 local (piezas propias solo locales), S1 (ficha tecnica + kit propio) y Limitaciones (kit propio no sincroniza ni exporta). Verificado contra BackupData/localSnapshot: campos sincronizados = jobs, settings, schedule, inventory, customModels, invoiceCounters + files/; bayzen_custom_kit_v1 fuera de la copia.
