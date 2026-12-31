// Locally extracted GLBs (Cdevida España pack, CC BY 4.0), Draco-compressed and
// bundled as assets so they also load from the all-in-one file:// build (where
// fetch() of sibling files is blocked). In split builds Vite emits them as
// regular asset files. Attribution: Cdevida (vehiculos-3D-españa), CC BY 4.0.
import berlingo from '../assets/glb-es/citroen-berlingo-lod2.glb?url';
import jumper from '../assets/glb-es/citroen-jumper-camper-lod2.glb?url';
import sandero from '../assets/glb-es/dacia-sandero-ii-stepway-lod2.glb?url';
import zoe from '../assets/glb-es/renault-zoe-lod2.glb?url';
import arona from '../assets/glb-es/seat-arona-lod2.glb?url';
import ateca from '../assets/glb-es/seat-ateca-lod2.glb?url';
import ibiza from '../assets/glb-es/seat-ibiza-iv-lod2.glb?url';
import leon from '../assets/glb-es/seat-leon-iii-lod2.glb?url';
import octavia from '../assets/glb-es/skoda-octavia-iv-lod2.glb?url';

export const LOCAL_GLB_URLS: Record<string, string> = {
  'citroen-berlingo-lod2.glb': berlingo,
  'citroen-jumper-camper-lod2.glb': jumper,
  'dacia-sandero-ii-stepway-lod2.glb': sandero,
  'renault-zoe-lod2.glb': zoe,
  'seat-arona-lod2.glb': arona,
  'seat-ateca-lod2.glb': ateca,
  'seat-ibiza-iv-lod2.glb': ibiza,
  'seat-leon-iii-lod2.glb': leon,
  'skoda-octavia-iv-lod2.glb': octavia,
};

/** Maps './glb-es/<file>' references to the bundled asset URL when available. */
export function resolveLocalGlbUrl(url: string): string {
  if (!url.startsWith('./glb-es/')) return url;
  const file = url.split('/').pop() ?? '';
  return LOCAL_GLB_URLS[file] ?? url;
}
