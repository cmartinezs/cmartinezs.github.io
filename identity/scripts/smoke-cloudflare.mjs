import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
const expected=JSON.parse(readFileSync('.pages-build/publication.json','utf8'));
const origin=expected.site;
const routes=Object.keys(expected.files).filter(p=>p==='index.html'||p.endsWith('/index.html')).map(p=>'/'+p.replace(/index\.html$/,''));
const hash=b=>createHash('sha256').update(b).digest('hex');
async function get(path){const res=await fetch(origin+path,{cache:'no-store',signal:AbortSignal.timeout(20000),headers:{'Cache-Control':'no-cache'}});assert.equal(res.status,200,path);assert.equal(new URL(res.url).origin,origin,'Unexpected redirect '+path);return res;}
let last;
for(let attempt=0;attempt<12;attempt++){
 try{const actual=await(await get('/publication.json')).json();assert.equal(actual.source,expected.source,'Public deployment not current');assert.deepEqual(actual.files,expected.files,'Public manifest mismatch');last=undefined;break}catch(e){last=e;if(attempt<11)await sleep(5000);}
}
if(last)throw last;
const checks=[];
for(const route of routes){const r=await get(route);assert((r.headers.get('content-type')??'').includes('text/html'),'Not HTML '+route);checks.push({route,status:200});}
const home=await(await get('/')).text();assert(home.includes('Construir')&&home.includes('/cv/'),'Wrong home');
const cv=await(await get('/cv/')).text();assert(cv.includes('/cv.pdf'),'Missing PDF link');assert(cv.includes(origin+'/cv/'),'Missing CV canonical URL');
const pdf=Buffer.from(await(await get('/cv.pdf')).arrayBuffer());assert.equal(hash(pdf),expected.files['cv.pdf'],'PDF integrity mismatch');
const sitemap=await(await get('/sitemap.xml')).text();assert(sitemap.includes(origin+'/cv/'),'Incorrect sitemap origin');
mkdirSync('release-evidence',{recursive:true});writeFileSync('release-evidence/smoke.json',JSON.stringify({source:expected.source,origin,checks,pdf:'sha256 PASS',sitemap:'PASS'},null,2));
console.log('PASS '+checks.length+' public routes, exact CV PDF, manifest and sitemap: '+origin);
