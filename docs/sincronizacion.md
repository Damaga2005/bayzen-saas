# Datos locales y sincronización remota por carpeta

Bayzen **no tiene backend**: no hay servidor, cuentas ni base de datos central.
Los datos viven en el navegador de cada equipo y, si se desea trabajar en
varios equipos, se comparten mediante **una carpeta común sincronizada**
(la carpeta de red, Dropbox, Google Drive de escritorio u otra carpeta
compartida). Este documento describe los dos modos y sus diferencias.

## Modo local (sin carpeta vinculada)

Es el modo por defecto al abrir la aplicación.

- **Dónde viven los datos**: en el propio navegador, por origen (dominio/puerto):
  - `localStorage`: órdenes, inventario, agenda, ajustes (incluida la moneda
    de visualización y su tipo de cambio), contadores de facturación, idioma,
    la copia «base» de sincronización (`bayzen_sync_base_v1`), el marcador de
    conflictos (`bayzen_sync_dirty_v1`) y las **piezas propias del kit de
    cada coche** (`bayzen_custom_kit_v1`).
  - IndexedDB (`idb:`): fotos, documentos y GLB importados por el usuario.
- **Guardado**: automático, con debounce al cambiar y volcado en `pagehide`
  (al cerrar o recargar la pestaña no se pierden los últimos cambios).
- **Alcance**: un solo navegador por equipo. Borrar los datos del navegador o
  cambiar de dominio/puerto presenta una base vacía: los datos **no viajan
  entre orígenes**.
- **Copia manual**: «Exportar copia (JSON)» descarga una copia completa
  (datos + referencias a ficheros) que puede importarse en otro equipo con
  «Importar copia». Al importar se detectan **huecos de numeración** de
  factura y la app avisa. La copia incluye órdenes, ajustes, agenda,
  inventario, modelos personalizados, contadores y ficheros — pero **no**
  las piezas propias del kit, que son solo locales de este navegador.

### Uso local con el HTML único (`dist/bayzen.html`)

`npm run build:all` genera `dist/bayzen.html`, un único fichero autónomo
(~9–10 MB, con 9 GLB de España embebidos) que se abre directamente en el
navegador (`file://`) sin servidor. Funciona en **modo local** (datos en ese
navegador/perfil); la sincronización por carpeta necesita además contexto
seguro o clic real en Chrome/Edge, como se indica abajo. Para publicar en
internet usa el build dividido desde un hosting estático
(ver [`docs/hosting.md`](hosting.md)).

## Modo remoto / compartido (carpeta vinculada)

En Ajustes → Sincronización se vincula una carpeta con el selector del
navegador (`showDirectoryPicker`, requiere Chrome/Edge, gesto de clic real y
contexto seguro: `https`, `localhost` — en `file://` funciona con clic en
Chrome/Edge). Todos los equipos vinculados a la **misma carpeta** se leen y
escriben sobre la misma copia:

```text
<carpeta compartida>/
├── bayzen-backup.json   # copia completa (órdenes, inventario, ajustes, contadores…)
└── files/               # fotos, documentos y GLB (mismos ficheros que IndexedDB)
```

- **Pull inicial**: al vincular o arrancar con cambios remotos, la copia de la
  carpeta entra en el equipo.
- **Merge 3-way por entidad** (`mergeBackupData` en `src/utils/syncFolder.ts`):
  cada equipo compara su estado local con la última copia sincronizada que
  conoce (su «base», guardada en su `localStorage`):
  - Si solo cambió un lado, gana ese lado sin tocar el otro.
  - Órdenes, inventario, agenda, modelos personalizados y ajustes se fusionan
    entidad a entidad (ajustes campo a campo); los contadores de series
    (A, AR, P) se fusionan por el máximo + escaneo de números ya emitidos.
  - **Escritura automática** unos segundos después de cada cambio local.
- **Conflictos**: si ambos equipos tocaron la misma entidad, **nada se
  sobrescribe en silencio**: Ajustes muestra el conflicto (local/remoto) y el
  usuario elige qué copia queda con «Quedarse con la mía» / «Quedarse con la
  remota» (guardado en su navegador como `bayzen_sync_dirty_v1`).
- **Facturas duplicadas = conflicto, nunca fusión**: si dos equipos emiten el
  mismo número de factura sin conexión, el merge lo detecta como conflicto
  manual para que se resuelva a mano (rectificativa, reasignar, etc.).

### Puesta en marcha en varios equipos

1. Elige una carpeta compartida estable (red local o carpeta sincronizada por
   Dropbox/Drive de escritorio) y vincúlala en Ajustes en **el primer equipo**.
2. Deja que la app escriba `bayzen-backup.json` + `files/` (escritura
   automática tras los primeros cambios).
3. En el resto de equipos, vincula **la misma carpeta**: harán el pull inicial
   automáticamente.
4. Trabaja normalmente; la escritura es automática y el merge resuelve los
   cambios que no colisionan.

## Qué NO es

- **No hay multiusuario en tiempo real**: es sincronización por fichero
  compartido (pull/merge al arrancar y tras escribir), no edición simultánea.
  La «autoridad» de contadores es por escaneo + máximo en el merge, no central.
- **El portal del cliente no devuelve datos al taller**: el enlace compartido
  es de solo lectura salvo en la sesión del taller (donde sí se registra la
  aceptación de presupuesto/pines). Sin backend no hay canal de retorno.
- **No edites `bayzen-backup.json` a mano**: perderías la base 3-way y
  producirías conflictos o pérdidas. Para migrar equipos usa vincular la
  carpeta o exportar/importar JSON.
- Cada equipo necesita su propio navegador/perfil: los datos locales se
  guardan **por origen**, así que sirve la app desde un único origen estable
  por equipo (ver `docs/hosting.md`).

## Resumen rápido

| | Local (sin carpeta) | Remoto (carpeta vinculada) |
|---|---|---|
| Datos en | Navegador (localStorage + IndexedDB) | La misma copia + carpeta compartida |
| Equipos | 1 | Varios, sobre la misma carpeta |
| Sincronización | — | Pull inicial + merge 3-way + escritura automática |
| Conflictos | — | Manuales en Ajustes; nunca se fusionan en silencio |
| Factura duplicada offline | — | Conflicto manual (nunca fusión silenciosa) |
| Copia manual | Exportar/importar JSON | Exportar/importar JSON (red de seguridad) |
| Piezas propias del kit por coche | Guardadas en este navegador | **No se sincronizan ni se exportan** (solo locales) |
