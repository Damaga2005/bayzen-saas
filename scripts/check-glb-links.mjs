#!/usr/bin/env node
/**
 * Audits remote GLB links referenced from src/data (HEAD requests, bounded
 * concurrency). Usage: node scripts/check-glb-links.mjs [--limit N] [--concurrency N]
 * Exits non-zero when any checked link fails.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const limitIdx = args.indexOf('--limit');
const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : Infinity;
const concIdx = args.indexOf('--concurrency');
const concurrency = concIdx >= 0 ? Math.max(1, Number(args[concIdx + 1]) || 8) : 8;

const dataDir = new URL('../src/data', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const urls = new Set();
for (const file of readdirSync(dataDir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))) {
  const text = readFileSync(join(dataDir, file), 'utf8');
  for (const m of text.matchAll(/https:\/\/[^\s"'`)\\]+\.glb/gi)) urls.add(m[0]);
}
// Catalog GLBs are mostly CDN-base + manifest filename; resolve those too.
const builder = readFileSync(join(dataDir, 'oemModelBuilder.ts'), 'utf8');
const cdn = builder.match(/CARROS_CDN\s*=\s*'([^']+)'/)?.[1];
if (cdn) {
  const manifest = readFileSync(join(dataDir, 'generatedRealGlbManifest.ts'), 'utf8');
  for (const m of manifest.matchAll(/"file":\s*"([^"]+\.glb)"/g)) urls.add(`${cdn}/${m[1]}`);
}
const list = [...urls].slice(0, limit);
console.log(`Checking ${list.length} unique GLB urls (concurrency ${concurrency})...`);

let cursor = 0;
let ok = 0;
const failures = [];
async function worker() {
  while (cursor < list.length) {
    const url = list[cursor++];
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (res.ok) {
        ok++;
      } else {
        // Some CDNs reject HEAD (403/405) while serving GET fine — the
        // viewer only ever GETs, so verify with a 1-byte range request.
        const ranged = await fetch(url, {
          method: 'GET',
          headers: { Range: 'bytes=0-0' },
          redirect: 'follow',
          signal: AbortSignal.timeout(15000),
        });
        if (ranged.ok || ranged.status === 206) ok++;
        else failures.push(`${res.status}/${ranged.status} ${url}`);
        await ranged.body?.cancel().catch(() => undefined);
      }
    } catch (e) {
      failures.push(`ERR ${e?.cause?.code ?? e?.name ?? 'fetch'} ${url}`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(concurrency, list.length) }, worker));
console.log(`OK ${ok}/${list.length}`);
for (const f of failures) console.log('FAIL', f);
process.exit(failures.length ? 1 : 0);
