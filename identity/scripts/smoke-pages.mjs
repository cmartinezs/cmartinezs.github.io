import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

const expected = JSON.parse(readFileSync('.pages-build/publication.json', 'utf8'));
const preview = process.argv.includes('--preview')
  ? JSON.parse(readFileSync('release-evidence/preview.json', 'utf8'))
  : undefined;
if (preview) assert.equal(preview.source, expected.source, 'Preview must match the validated snapshot');
const origin = preview?.origin ?? expected.site;
const routes = Object.keys(expected.files)
  .filter(file => file === 'index.html' || file.endsWith('/index.html'))
  .map(file => '/' + file.replace(/index\.html$/, ''));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function get(path) {
  const response = await fetch(origin + path, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    headers: { 'Cache-Control': 'no-cache' },
  });
  assert.equal(response.status, 200, path);
  assert.equal(new URL(response.url).origin, origin, 'Unexpected redirect ' + path);
  return response;
}

const attempts = preview ? 12 : 24;
for (let attempt = 1; attempt <= attempts; attempt++) {
  try {
    const actual = await (await get('/publication.json')).json();
    assert.equal(actual.source, expected.source, 'Public deployment is still serving a different source');
    assert.deepEqual(actual.files, expected.files, 'Public manifest mismatch');
    const pdf = Buffer.from(await (await get('/cv.pdf')).arrayBuffer());
    assert.equal(hash(pdf), expected.files['cv.pdf'], 'PDF integrity mismatch');
    break;
  } catch (error) {
    if (attempt === attempts) throw error;
    await sleep(5000);
  }
}

const checks = [];
for (const route of routes) {
  const response = await get(route);
  assert((response.headers.get('content-type') ?? '').includes('text/html'), 'Expected HTML ' + route);
  if (preview) assert.match(response.headers.get('x-robots-tag') ?? '', /\bnoindex\b/i, 'Preview must not be indexed');
  checks.push({ route, status: 200 });
}
assert.deepEqual([...routes].sort(),[...expected.contentRoutes].sort(),'Public content route inventory');
const missing=await fetch(origin+'/__portfolio_missing_route__/',{cache:'no-store',signal:AbortSignal.timeout(10000)});
assert.equal(missing.status,404,'Missing public route must return HTTP 404');
assert((await missing.text()).includes('data-design-system="engineering-in-motion"'),'Public 404 must use shared shell');
const home = await (await get('/')).text();
assert(home.includes('Construir') && home.includes('/cv/'), 'Wrong home');
const cv = await (await get('/cv/')).text();
assert(cv.includes('/cv.pdf'), 'Missing PDF link');
assert(cv.includes(expected.site + '/cv/'), 'Missing CV canonical URL');
const sitemap = await (await get('/sitemap.xml')).text();
assert(sitemap.includes(expected.site + '/cv/'), 'Incorrect sitemap origin');

mkdirSync('release-evidence', { recursive: true });
writeFileSync('release-evidence/smoke.json', JSON.stringify({
  source: expected.source, origin, checks, pdf: 'sha256 PASS', sitemap: 'PASS', errorPage: 'HTTP 404 / shared shell PASS',
}, null, 2));
console.log('PASS ' + checks.length + ' public routes, exact CV PDF, manifest and sitemap: ' + origin);
