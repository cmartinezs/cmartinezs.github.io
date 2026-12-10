import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('.pages-build');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.txt':'text/plain','.pdf':'application/pdf','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const manifest=JSON.parse(await readFile(resolve(root,'publication.json'),'utf8'));
const server=createServer(async(req,res)=>{try{
 let p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(p!==root&&!p.startsWith(root+sep))throw Error('outside');
 if(!extname(p))p=resolve(p,'index.html');
 const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(b);
}catch{res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(await readFile(resolve(root,'404.html')))}});
await new Promise(r=>server.listen(4174,'127.0.0.1',r));const browser=await chromium.launch();
try{
 const base='http://127.0.0.1:4174';
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const paths=Object.keys(manifest.files).filter(p=>p==='index.html'||p.endsWith('/index.html')).map(p=>'/'+p.replace(/index\.html$/,''));
 for(const path of paths){const r=await page.request.get(base+path);assert.equal(r.status(),200,path);assert((await r.text()).includes('data-design-system="engineering-in-motion"'),'Legacy layout leaked: '+path);}
 const navigationAnchors={
 '/profesional/':['servicios','metodo','explorar'],'/especialidades/':['backend','arquitectura','mentoria','docencia'],'/capacidades/':['frontend','mobile','herramientas-ia'],'/trayectoria/':['experiencia','stack','certificaciones'],'/proyectos/':['casos','keygo','videojuegos'],'/recursos-contacto/':['alianzas','recursos','contacto'],'/casos/':['inicio','casos-lista','contacto'],'/frontend/':['inicio','enfoque','contacto'],'/backend/':['inicio','arquitectura','contacto'],'/mobile/':['inicio','enfoque','contacto'],'/arquitectura/':['inicio','servicios','contacto'],'/experiencia/':['inicio','historias','contacto'],'/docencia/':['inicio','metodo','cursos','contacto'],'/videojuegos/':['inicio','videojuegos','contacto'],'/mentoria/':['inicio','areas','contacto'],'/ai/':['inicio','aplicaciones','contacto'],'/certificaciones/':['inicio','destacadas','formacion','contacto'],'/recursos/':['inicio','articulos','contacto'],'/keygo/':['inicio','roadmap','aprendizajes'],'/contacto/':['inicio','canales','formulario']};
 assert.equal(paths.length,32,'Complete route inventory');
 assert.deepEqual([...paths].sort(),[...manifest.contentRoutes].sort(),'Manifest content route contract');
 const notFound=await page.request.get(base+'/__portfolio_missing_route__/');
 assert.equal(notFound.status(),404,'Missing route must return HTTP 404');
 const errorBody=await notFound.text();
 assert(errorBody.includes('data-design-system="engineering-in-motion"'),'404 must use shared shell');
 assert(errorBody.includes('noindex,nofollow'),'404 must be noindex');
 assert(errorBody.includes('Ruta no'),'Missing 404 recovery content');
 for(const [route,ids] of Object.entries(navigationAnchors)){await page.goto(base+route,{waitUntil:'domcontentloaded'});for(const id of ids)assert.equal(await page.locator('#'+id).count(),1,'Legacy anchor '+route+'#'+id);}
 const targets=new Set();
 for(const path of paths){await page.goto(base+path,{waitUntil:'domcontentloaded'});for(const href of await page.locator('a[href^="/"],a[href^="#"]').evaluateAll(els=>els.map(e=>e.getAttribute('href')))){if(href)targets.add(new URL(href,base+path).href);}}
 for(const target of targets){const url=new URL(target),fragment=url.hash.slice(1);url.hash='';const response=await page.request.get(url.href);assert.equal(response.status(),200,'Internal link '+target);if(fragment&&paths.includes(url.pathname)){await page.goto(url.href,{waitUntil:'domcontentloaded'});assert.equal(await page.locator('[id]').evaluateAll((els,id)=>els.filter(e=>e.id===id).length,decodeURIComponent(fragment)),1,'Internal fragment '+target);}}
 await page.goto(base+'/');
 for(const id of ['inicio','perfil','proyectos','experiencia','contacto'])assert.equal(await page.locator('#'+id).count(),1,'Legacy home anchor: '+id);
 await page.goto(base+'/trayectoria/');
 await page.locator('header.mast a.brand').click();
 await page.waitForURL(base+'/');
 assert.match(await page.locator('h1').innerText(),/Construir/);
 await page.getByRole('link',{name:'Explorar mi CV'}).click();
 assert(page.url().endsWith('/cv/'));
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),manifest.site+'/cv/','CV canonical origin');
 assert.equal(await page.locator('a[href="'+manifest.site+'"]').textContent(),new URL(manifest.site).hostname,'CV website label');
 const sitemap=await(await page.request.get(base+'/sitemap.xml')).text();assert(sitemap.includes(manifest.site+'/cv/'),'Release sitemap origin');assert(!sitemap.includes('/404/')&&!sitemap.includes('/404.html'),'Error page must not be indexed in sitemap');
 await page.goto(base+'/evidencia/');
 for(const id of ['trayectoria','stack','metodo','docencia','credenciales','laboratorios','ia'])assert.equal(await page.locator('#'+id).count(),1,'Evidence section '+id);
 for(const link of await page.locator('a[href^="/"]').evaluateAll(els=>els.map(e=>e.getAttribute('href')))){const r=await page.request.get(new URL(link,base).href.split('#')[0]);assert.equal(r.status(),200,'Evidence link '+link);}
 await page.goto(base+'/certificaciones/');
 assert.equal(await page.locator('[data-credential]').count(),5,'Credential inventory');assert.equal(await page.locator('[data-course]').count(),7,'Course document inventory');
 for(const a of await page.locator('.certificate-card a[href^="/certificados/"],.certificate-card img').evaluateAll(els=>els.map(e=>e.getAttribute('href')??e.getAttribute('src')))){const r=await page.request.get(base+a);assert.equal(r.status(),200,'Certificate asset '+a);}
 await page.goto(base+'/');assert.equal(await page.locator('#certificaciones [data-credential]').count(),4,'Featured credential visibility');
 await page.goto(base+'/mapa/#topic-tech-java',{waitUntil:'domcontentloaded'});await page.locator('#graph-topic').waitFor({state:'visible'});assert.equal(await page.locator('#graph-topic').inputValue(),'tech-java');assert.equal(await page.locator('[data-topic]:visible').count(),1);assert(await page.locator('#topic-tech-java .graph-evidence a[href="/certificaciones/#oracle-java"]').isVisible());await page.locator('#graph-topic').selectOption('tech-oauth2');assert(await page.locator('#topic-tech-oauth2 .graph-evidence a[href="/portfolio/salesforce-oauth2/"]').isVisible());await page.locator('#graph-topic').selectOption('tech-jwt');assert(await page.locator('#topic-tech-jwt .graph-empty').isVisible());
 await page.goto(base+'/portfolio/');
 assert.equal(await page.locator('.case-row').count(),7,'Complete professional case inventory');
 const pdf=await page.request.get(base+'/cv.pdf');assert.equal(pdf.status(),200);assert((await pdf.body()).subarray(0,4).toString()==='%PDF');
 await page.close();
 console.log('PASS: '+paths.length+' HTTP routes, five legacy anchors, unified Astro layout, CV and PDF');
}finally{await browser.close();await new Promise(r=>server.close(r))}
