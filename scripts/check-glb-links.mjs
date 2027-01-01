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
let skipped = 0;
const failures = [];
// Some CDNs (Poly Pizza/Cloudflare) 403 datacenter IPs on both HEAD and GET
// while serving browsers fine — report those as SKIP, not failures.
const SKIP_HOSTS = ['static.poly.pizza'];
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  Accept: '*/*',
};
async function worker() {
  while (cursor < list.length) {
    const url = list[cursor++];
    try {
      const res = await fetch(url, { method: 'HEAD', headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (res.ok) {
        ok++;
      } else {
        // Some CDNs reject HEAD (403/405) while serving GET fine — the
        // viewer only ever GETs, so verify with a 1-byte range request.
        const ranged = await fetch(url, {
          method: 'GET',
          headers: { ...HEADERS, Range: 'bytes=0-0' },
          redirect: 'follow',
          signal: AbortSignal.timeout(15000),
        });
        if (ranged.ok || ranged.status === 206) ok++;
        else if (SKIP_HOSTS.some((h) => url.includes(h)) && res.status === 403 && ranged.status === 403) {
          skipped++;
          console.log(`SKIP (bot-blocked host) ${url}`);
        } else failures.push(`${res.status}/${ranged.status} ${url}`);
        await ranged.body?.cancel().catch(() => undefined);
      }
    } catch (e) {
      failures.push(`ERR ${e?.cause?.code ?? e?.name ?? 'fetch'} ${url}`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(concurrency, list.length) }, worker));
console.log(`OK ${ok}/${list.length}${skipped ? ` (skipped ${skipped})` : ''}`);
for (const f of failures) console.log('FAIL', f);
process.exit(failures.length ? 1 : 0);
