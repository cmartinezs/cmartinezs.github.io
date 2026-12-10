import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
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
 const paths=manifest.contentRoutes;
 assert.equal(manifest.publicationFramework,'astro');assert.equal(paths.length,14);assert.equal(Object.keys(manifest.redirectRoutes).length,18);
 assert(!Object.keys(manifest.files).some(p=>p.startsWith('_next/')||p.split('/').some(s=>s.startsWith('__next.'))||p.split('/').at(-1)==='index.txt'));
 for(const path of paths){const r=await page.request.get(base+path);assert.equal(r.status(),200,path);assert((await r.text()).includes('data-design-system="engineering-in-motion"'),'Legacy layout leaked: '+path);}
 const seo=[];
 for(const route of paths){
   await page.goto(base+route,{waitUntil:'domcontentloaded'});
   const info=await page.evaluate(()=>({
     title:document.title,description:document.querySelector('meta[name="description"]')?.content,
     canonical:document.querySelector('link[rel="canonical"]')?.href,
     robots:document.querySelector('meta[name="robots"]')?.content,
     og:Object.fromEntries(Array.from(document.querySelectorAll('meta[property^="og:"]')).map(m=>[m.getAttribute('property'),m.content])),
     twitter:document.querySelector('meta[name="twitter:card"]')?.content,
     json:Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map(s=>JSON.parse(s.textContent))
   }));
   assert(info.title&&info.description?.trim(),'Missing metadata '+route);
   assert.equal(info.canonical,manifest.site+route,'Canonical '+route);
   assert.equal(info.robots,'index,follow','Production snapshot robots '+route);
   assert.equal(info.og['og:title'],info.title);assert.equal(info.og['og:description'],info.description);
   assert.equal(info.og['og:url'],info.canonical);assert.equal(info.og['og:image'],manifest.site+'/social-card.png');
   assert.equal(info.twitter,'summary_large_image');
   if(route==='/'||route==='/cv/'){
     assert.equal(info.json.length,1);const profile=info.json[0];
     assert.equal(profile['@type'],'ProfilePage');assert.equal(profile.mainEntity['@type'],'Person');
     assert.equal(profile.mainEntity['@id'],manifest.site+'/#person');assert(profile.mainEntity.name&&profile.mainEntity.sameAs.length===2);
   }else assert.equal(info.json.length,0);
   seo.push({route,title:info.title,description:info.description});
 }
 assert.equal(new Set(seo.map(x=>x.title)).size,paths.length,'Duplicate titles');
 assert.equal(new Set(seo.map(x=>x.description)).size,paths.length,'Duplicate descriptions');
 const social=await page.request.get(base+'/social-card.png');assert.equal(social.status(),200);
 const png=await social.body();assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
 assert.equal(createHash('sha256').update(png).digest('hex'),manifest.files['social-card.png']);
 const xml=await(await page.request.get(base+'/sitemap.xml')).text();
 const parsed=await page.evaluate(xml=>{const doc=new DOMParser().parseFromString(xml,'application/xml');return {error:!!doc.querySelector('parsererror'),urls:Array.from(doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9','loc')).map(n=>n.textContent)};},xml);
 assert(!parsed.error,'Invalid sitemap XML');assert.deepEqual(parsed.urls.sort(),paths.map(p=>manifest.site+p).sort(),'Sitemap exact inventory');
 console.log('PASS '+seo.length+' unique SEO metadata records, profile JSON-LD, social image and sitemap XML');
 const navigationAnchors={'/certificaciones/':['inicio','destacadas','formacion','contacto'],'/contacto/':['inicio','canales','formulario'],'/evidencia/':['trayectoria','stack','metodo','docencia','metodo-docente','credenciales','laboratorios','ia','especialidades','backend','arquitectura','mentoria','capacidades','frontend','mobile','servicios','alianzas','recursos','articulos','keygo','aprendizajes','videojuegos','gendigital','desarrollo-independiente','base-profesional']};
 // Validate every unique destination against the actual canonical HTML before following any redirect.
 // Aggregate missing/duplicate IDs so one failure cannot conceal another.
 const destinationSources=new Map();
 for(const [legacy,rule] of Object.entries(manifest.redirectRoutes)){
   for(const [fragment,to] of [['',rule.to],...Object.entries(rule.anchors)]){
     const key=legacy+(fragment?'#'+fragment:'');
     if(!destinationSources.has(to))destinationSources.set(to,[]);
     destinationSources.get(to).push(key);
   }
 }
 const destinationFailures=[];
 const canonicalDocuments=new Map();
 for(const [to,sources] of destinationSources){
   const target=new URL(to,base);
   if(target.origin!==base||!paths.includes(target.pathname)){destinationFailures.push(sources.join(', ')+' -> noncanonical '+to);continue;}
   if(!canonicalDocuments.has(target.pathname)){
     await page.goto(base+target.pathname,{waitUntil:'domcontentloaded'});
     const ids=await page.locator('[id]').evaluateAll(els=>els.map(e=>e.id));
     canonicalDocuments.set(target.pathname,ids);
   }
   if(target.hash){
     const id=decodeURIComponent(target.hash.slice(1));
     const count=canonicalDocuments.get(target.pathname).filter(x=>x===id).length;
     if(count!==1)destinationFailures.push(sources.join(', ')+' -> '+to+' (found '+count+')');
   }
 }
 assert.deepEqual(destinationFailures,[],'All compatibility destinations must exist uniquely in canonical HTML');
 console.log('PASS '+destinationSources.size+' unique compatibility destinations checked against canonical DOM');
 for(const [legacy,rule] of Object.entries(manifest.redirectRoutes)){
   const raw=await page.request.get(base+legacy);assert.equal(raw.status(),200,legacy);const html=await raw.text();assert(html.includes('noindex,follow')&&html.includes('data-legacy-redirect'),legacy);
   for(const [fragment,to] of [['',rule.to],...Object.entries(rule.anchors),['unknown-fragment-test',rule.to]]){
     const target=new URL(to,base);assert(paths.includes(target.pathname),'Redirect must resolve to canonical content');
     target.searchParams.append('utm_source','migration-test');
     await page.goto(base+legacy+'?utm_source=migration-test'+(fragment?'#'+encodeURIComponent(fragment):''),{waitUntil:'domcontentloaded'});
     await page.waitForURL(target.href,{waitUntil:'domcontentloaded'});if(target.hash)assert.equal(await page.locator('[id]').evaluateAll((els,id)=>els.filter(e=>e.id===id).length,decodeURIComponent(target.hash.slice(1))),1,'Redirect anchor '+legacy+'#'+fragment);
   }
 }
 const noJs=await browser.newContext({javaScriptEnabled:false});try{const fallback=await noJs.newPage();await fallback.goto(base+'/backend/');await fallback.waitForURL(base+'/evidencia/#backend');}finally{await noJs.close();}
 for(const asset of ['/favicon.ico','/sitemap-0.xml'])assert.equal((await page.request.get(base+asset)).status(),200,asset);
 for(const old of ['/ai/index.txt','/ai/__next._full.txt','/_next/static/__unused__.js'])assert.equal((await page.request.get(base+old)).status(),404,old);
 const notFound=await page.request.get(base+'/__portfolio_missing_route__/');
 assert.equal(notFound.status(),404,'Missing route must return HTTP 404');
 const errorBody=await notFound.text();
 assert(errorBody.includes('data-design-system="engineering-in-motion"'),'404 must use shared shell');
 assert(errorBody.includes('noindex,nofollow'),'404 must be noindex');
 assert(errorBody.includes('Ruta no'),'Missing 404 recovery content');
 for(const [route,ids] of Object.entries(navigationAnchors)){await page.goto(base+route,{waitUntil:'domcontentloaded'});for(const id of ids)assert.equal(await page.locator('#'+id).count(),1,'Legacy anchor '+route+'#'+id);}
 const targets=new Set();
 for(const path of paths){await page.goto(base+path,{waitUntil:'domcontentloaded'});for(const href of await page.locator('a[href^="/"],a[href^="#"]').evaluateAll(els=>els.map(e=>e.getAttribute('href')))){if(href)targets.add(new URL(href,base+path).href);}}
 for(const target of targets){const url=new URL(target),fragment=url.hash.slice(1);url.hash='';assert(!Object.hasOwn(manifest.redirectRoutes,url.pathname),'Internal navigation must use canonical destination '+target);const response=await page.request.get(url.href);assert.equal(response.status(),200,'Internal link '+target);if(fragment&&paths.includes(url.pathname)){await page.goto(url.href,{waitUntil:'domcontentloaded'});assert.equal(await page.locator('[id]').evaluateAll((els,id)=>els.filter(e=>e.id===id).length,decodeURIComponent(fragment)),1,'Internal fragment '+target);}}
 await page.goto(base+'/');
 for(const id of ['inicio','perfil','proyectos','experiencia','contacto'])assert.equal(await page.locator('#'+id).count(),1,'Legacy home anchor: '+id);
 await page.goto(base+'/evidencia/#trayectoria');
 await page.locator('header.mast a.brand').click();
 await page.waitForURL(base+'/');
 assert.match(await page.locator('h1').innerText(),/Construir/);
 await page.getByRole('link',{name:'Explorar mi CV'}).click();
 assert(page.url().endsWith('/cv/'));
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),manifest.site+'/cv/','CV canonical origin');
 assert.equal(await page.locator('a[href="'+manifest.site+'"]').textContent(),new URL(manifest.site).hostname,'CV website label');
 const sitemap=await(await page.request.get(base+'/sitemap.xml')).text();assert(sitemap.includes(manifest.site+'/cv/'),'Release sitemap origin');assert(!sitemap.includes('/404/')&&!sitemap.includes('/404.html'),'Error page must not be indexed in sitemap');for(const legacy of Object.keys(manifest.redirectRoutes))assert(!sitemap.includes(manifest.site+legacy+'</loc>'),'Redirect must not be indexed');
 await page.goto(base+'/evidencia/');
 for(const id of ['trayectoria','stack','metodo','docencia','credenciales','laboratorios','ia'])assert.equal(await page.locator('#'+id).count(),1,'Evidence section '+id);
 for(const link of await page.locator('a[href^="/"]').evaluateAll(els=>els.map(e=>e.getAttribute('href')))){const r=await page.request.get(new URL(link,base).href.split('#')[0]);assert.equal(r.status(),200,'Evidence link '+link);}
 assert.equal(await page.locator('[id^="service-"]').count(),6,'Recovered services');assert.equal(await page.locator('[id^="collaboration-"]').count(),4,'Recovered collaboration profiles');assert.equal(await page.locator('#articulos li').count(),8,'Recovered editorial topics');
 await page.goto(base+'/certificaciones/');
 assert.equal(await page.locator('[data-credential]').count(),5,'Credential inventory');assert.equal(await page.locator('[data-course]').count(),7,'Course document inventory');
 for(const a of await page.locator('.certificate-card a[href^="/certificados/"],.certificate-card img').evaluateAll(els=>els.map(e=>e.getAttribute('href')??e.getAttribute('src')))){const r=await page.request.get(base+a);assert.equal(r.status(),200,'Certificate asset '+a);}
 await page.goto(base+'/');assert.equal(await page.locator('#certificaciones [data-credential]').count(),4,'Featured credential visibility');
 await page.goto(base+'/mapa/#topic-tech-java',{waitUntil:'domcontentloaded'});await page.locator('#graph-topic').waitFor({state:'visible'});assert.equal(await page.locator('#graph-topic').inputValue(),'tech-java');assert.equal(await page.locator('[data-topic]:visible').count(),1);assert(await page.locator('#topic-tech-java .graph-evidence a[href="/certificaciones/#oracle-java"]').isVisible());await page.locator('#graph-topic').selectOption('tech-oauth2');assert(await page.locator('#topic-tech-oauth2 .graph-evidence a[href="/portfolio/salesforce-oauth2/"]').isVisible());await page.locator('#graph-topic').selectOption('tech-jwt');assert(await page.locator('#topic-tech-jwt .graph-empty').isVisible());
 await page.goto(base+'/portfolio/');
 assert.equal(await page.locator('.case-row').count(),7,'Complete professional case inventory');
 const pdf=await page.request.get(base+'/cv.pdf');assert.equal(pdf.status(),200);assert((await pdf.body()).subarray(0,4).toString()==='%PDF');
 await page.close();
 console.log('PASS: '+paths.length+' canonical HTTP routes, 18 redirects and mapped anchors, recovered content, CV and PDF');
}finally{await browser.close();await new Promise(r=>server.close(r))}
