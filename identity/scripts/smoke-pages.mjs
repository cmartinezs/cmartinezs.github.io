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
const routes = expected.contentRoutes;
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
    assert.deepEqual(actual.redirectRoutes,expected.redirectRoutes,'Public redirect contract mismatch');
    assert.equal(actual.publicationFramework,'astro');
    const pdf = Buffer.from(await (await get('/cv.pdf')).arrayBuffer());
    assert.equal(hash(pdf), expected.files['cv.pdf'], 'PDF integrity mismatch');
    const verificationFile='googlef1ca2ae48769ff3c.html';
    const verification=Buffer.from(await (await get('/'+verificationFile)).arrayBuffer());
    assert.equal(hash(verification),expected.files[verificationFile],'Search Console verification file integrity mismatch');
    for(const asset of ['sitemap.xml','social-card.png']){
      const response=await get('/'+asset);const bytes=Buffer.from(await response.arrayBuffer());
      assert.equal(hash(bytes),expected.files[asset],'Public asset integrity '+asset);
    }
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
  const html=await response.text();
  assert(html.includes('index,follow'),'Missing release snapshot indexing policy '+route);
  if(!preview)assert(!/\bnoindex\b/i.test(response.headers.get('x-robots-tag')??''),'Production X-Robots-Tag blocks indexing '+route);
  checks.push({ route, status: 200 });
}
assert.deepEqual([...routes].sort(),[...expected.contentRoutes].sort(),'Public content route inventory');
const redirects=[];
for(const [route,rule] of Object.entries(expected.redirectRoutes)){const response=await get(route);const body=await response.text();assert(body.includes('noindex,follow')&&body.includes('data-legacy-redirect'), 'Missing redirect document '+route);assert(body.includes(rule.to),'Wrong redirect destination '+route);redirects.push({route,to:rule.to});}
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
const robots=await(await get('/robots.txt')).text();
assert(robots.includes('Sitemap: '+expected.site+'/sitemap.xml'),'Missing sitemap declaration');

mkdirSync('release-evidence', { recursive: true });
writeFileSync('release-evidence/smoke.json', JSON.stringify({
  source: expected.source, origin, checks, redirects, pdf: 'sha256 PASS', searchConsoleVerification: 'HTTP 200 / sha256 PASS', sitemap: 'HTTP 200 / sha256 PASS', socialCard: 'HTTP 200 / sha256 PASS', errorPage: 'HTTP 404 / shared shell PASS',
}, null, 2));
console.log('PASS ' + checks.length + ' canonical public routes, '+redirects.length+' redirect documents, exact CV PDF, manifest and sitemap: ' + origin);
