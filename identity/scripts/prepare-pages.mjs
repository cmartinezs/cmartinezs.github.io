import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync,lstatSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd(),modern=resolve(root,'identity/dist'),stage=resolve(root,'.pages-build');
const redirects=JSON.parse(readFileSync('identity/src/data/redirects.json','utf8'));
const canonical=["","certificaciones","contacto","cv","portfolio","portfolio/fulfillment","portfolio/technical-leadership","portfolio/applied-ai","portfolio/reliquidacion-tarifaria","portfolio/mediciones-operacionales","portfolio/portabilidad-financiera","portfolio/salesforce-oauth2","evidencia","mapa"];
const legacy=Object.keys(redirects);
const url=r=>'/'+(r?r+'/':'');
for(const route of [...canonical,...legacy])assert(existsSync(join(modern,route,'index.html')),'Missing route: '+url(route));
assert(readFileSync(join(modern,'cv.pdf')).subarray(0,4).toString()==='%PDF','Missing verified PDF');
rmSync(stage,{recursive:true,force:true});mkdirSync(stage,{recursive:true});cpSync(modern,stage,{recursive:true});
assert.equal(readFileSync(join(stage,'googlef1ca2ae48769ff3c.html'),'utf8'),"google-site-verification: googlef1ca2ae48769ff3c.html",'Search Console ownership verification file must retain exact bytes');
if(!existsSync(join(stage,'favicon.ico')))cpSync(join(root,'src/app/favicon.ico'),join(stage,'favicon.ico'));
const errorHtml=readFileSync(join(stage,'404.html'),'utf8');
assert(errorHtml.includes('data-design-system="engineering-in-motion"')&&errorHtml.includes('noindex,nofollow'),'Invalid 404');
for(const route of canonical){const file=join(stage,route,'index.html'),html=readFileSync(file,'utf8');assert(html.includes('noindex,nofollow'),'Expected preview policy '+route);writeFileSync(file,html.replace('noindex,nofollow','index,follow'));}
for(const route of legacy){const html=readFileSync(join(stage,route,'index.html'),'utf8');assert(html.includes('noindex,follow')&&html.includes('data-legacy-redirect'),'Invalid redirect '+route);}
const site=new URL(process.env.PUBLIC_SITE_URL??'https://cmartinezs.github.io').origin;
writeFileSync(join(stage,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+canonical.map(r=>'<url><loc>'+site+url(r)+'</loc></url>').join('')+'</urlset>\n');
cpSync(join(stage,'sitemap.xml'),join(stage,'sitemap-0.xml'));
writeFileSync(join(stage,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n');writeFileSync(join(stage,'.nojekyll'),'');
function walk(dir){return readdirSync(dir).sort().flatMap(name=>{const p=join(dir,name),s=lstatSync(p);assert(!s.isSymbolicLink(),'Unexpected symlink '+p);return s.isDirectory()?walk(p):[p];});}
const files=Object.fromEntries(walk(stage).map(p=>[relative(stage,p),createHash('sha256').update(readFileSync(p)).digest('hex')]));
assert(!Object.keys(files).some(f=>f.startsWith('_next/')||f.split('/').some(s=>s.startsWith('__next.'))||f.split('/').at(-1)==='index.txt'||/^(_not-found|404)\//.test(f)||f==='_not-found.html'),'Next.js generated artifacts must not be published');
const actual=Object.keys(files).filter(f=>f==='index.html'||f.endsWith('/index.html')).map(f=>f.replace(/\/?index\.html$/,'')).sort();
assert.deepEqual(actual,[...canonical,...legacy].sort(),'Unexpected route inventory');
assert(Object.keys(files).length<=20000,'Asset count limit');for(const p of Object.keys(files))assert(lstatSync(join(stage,p)).size<=25*1024*1024,'Asset too large '+p);
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const redirectRoutes=Object.fromEntries(Object.entries(redirects).map(([slug,rule])=>[url(slug),rule]));
writeFileSync(join(stage,'publication.json'),JSON.stringify({source,site,publicationFramework:'astro',legacyRoutes:21,astroRoutes:actual.length,contentRoutes:canonical.map(url),redirectRoutes,errorPage:'404.html',files},null,2)+'\n');
console.log('PASS '+canonical.length+' canonical routes, '+legacy.length+' compatibility redirects, '+Object.keys(files).length+' Astro-only files; source '+source);
