import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, lstatSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const root = process.cwd();
const legacy = resolve(root, 'out');
const modern = resolve(root, 'identity/dist');
const stage = resolve(root, '.pages-build');
const routes = ['', 'ai', 'arquitectura', 'backend', 'capacidades', 'casos', 'certificaciones', 'contacto', 'docencia', 'especialidades', 'experiencia', 'frontend', 'keygo', 'mentoria', 'mobile', 'profesional', 'proyectos', 'recursos-contacto', 'recursos', 'trayectoria', 'videojuegos'];
const newRoutes = [...routes.filter(Boolean), '', 'cv', 'portfolio', 'portfolio/fulfillment', 'portfolio/technical-leadership', 'portfolio/applied-ai', 'portfolio/reliquidacion-tarifaria', 'portfolio/mediciones-operacionales', 'portfolio/portabilidad-financiera', 'portfolio/salesforce-oauth2', 'evidencia','mapa'];
for (const route of routes) assert(existsSync(join(legacy, route, 'index.html')), 'Missing legacy route: /'+route);
for (const route of newRoutes) assert(existsSync(join(modern, route, 'index.html')), 'Missing Astro route: /'+route);
assert(readFileSync(join(modern,'cv.pdf')).subarray(0,4).toString()==='%PDF','Missing verified PDF');
rmSync(stage,{recursive:true,force:true}); mkdirSync(stage,{recursive:true});
cpSync(legacy,stage,{recursive:true}); cpSync(modern,stage,{recursive:true});
// Astro emits the host-level 404.html. Next's directory-form error pages
// are generated internals, not portfolio routes, and must not shadow it.
const errorPage=join(modern,'404.html');
assert(existsSync(errorPage),'Missing Astro 404.html');
const errorHtml=readFileSync(errorPage,'utf8');
assert(errorHtml.includes('data-design-system="engineering-in-motion"'),'404 must use shared shell');
assert(errorHtml.includes('noindex,nofollow'),'404 must remain noindex');
for(const generated of ['404','_not-found','_not-found.html'])rmSync(join(stage,generated),{recursive:true,force:true});
writeFileSync(join(stage,'404.html'),errorHtml);
for (const route of newRoutes) {
  const file=join(stage,route,'index.html');
  const html=readFileSync(file,'utf8');
  assert(html.includes('noindex,nofollow'),'Expected preview robots policy: '+route);
  writeFileSync(file,html.replace('noindex,nofollow','index,follow'));
}
const paths=[...new Set([...routes,...newRoutes])];
const site=new URL(process.env.PUBLIC_SITE_URL ?? 'https://cmartinezs.github.io').origin;
writeFileSync(join(stage,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(r=>'<url><loc>'+site+'/'+(r?r+'/':'')+'</loc></url>').join('')+'</urlset>\n');
writeFileSync(join(stage,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+site+'/sitemap.xml\n');
writeFileSync(join(stage,'.nojekyll'),'');
function walk(dir){return readdirSync(dir).sort().flatMap(name=>{const p=join(dir,name),s=lstatSync(p);assert(!s.isSymbolicLink(),'Unexpected symlink '+p);return s.isDirectory()?walk(p):[p];});}
const files=Object.fromEntries(walk(stage).map(p=>[relative(stage,p).split('\\').join('/'),createHash('sha256').update(readFileSync(p)).digest('hex')]));
const actualRoutes=Object.keys(files).filter(f=>f==='index.html'||f.endsWith('/index.html')).map(f=>f.replace(/\/?index\.html$/,'')).sort();
assert.deepEqual(actualRoutes,[...paths].sort(),'Unexpected or missing content routes in staged export');
assert(Object.keys(files).length <= 20000,'Cloudflare free asset count limit exceeded');
for(const p of Object.keys(files))assert(lstatSync(join(stage,p)).size <= 25*1024*1024,'Cloudflare asset too large: '+p);
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
writeFileSync(join(stage,'publication.json'),JSON.stringify({source,site,legacyRoutes:routes.length,astroRoutes:newRoutes.length,contentRoutes:paths.map(r=>'/'+(r?r+'/':'')),errorPage:'404.html',files},null,2)+'\n');
console.log('PASS: '+paths.length+' unique routes, verified PDF, static publication snapshot; source '+source);
