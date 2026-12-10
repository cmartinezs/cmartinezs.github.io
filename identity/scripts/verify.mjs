import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {writeFile} from 'node:fs/promises';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist');const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.pdf':'application/pdf','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{try{let p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+'/')&&p!==root)throw Error();if(!extname(p))p=resolve(p,'index.html');const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(b)}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(4173,'127.0.0.1',r));const browser=await chromium.launch();await mkdir('evidence',{recursive:true});
const accessibility=[];
try{const base='http://127.0.0.1:4173';const pdfPage=await browser.newPage();await pdfPage.goto(base+'/cv/');await pdfPage.pdf({path:'dist/cv.pdf',format:'A4',margin:{top:'12mm',bottom:'12mm',left:'15mm',right:'15mm'}});await pdfPage.close();
const socialContext=await browser.newContext({viewport:{width:1200,height:630},deviceScaleFactor:1});try{
 const social=await socialContext.newPage();const response=await social.goto(base+'/social-card.svg');assert.equal(response.status(),200);
 await social.locator('svg').screenshot({path:'dist/social-card.png',animations:'disabled'});
}finally{await socialContext.close();}
for(const [name,viewport] of [['desktop',{width:1440,height:900}],['mobile-375',{width:375,height:812}],['mobile',{width:390,height:844}],['mobile-430',{width:430,height:932}]]){const context=await browser.newContext({viewport,reducedMotion:'reduce'});try{const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));for(const route of ["/","/certificaciones/","/contacto/","/cv/","/portfolio/","/portfolio/fulfillment/","/portfolio/technical-leadership/","/portfolio/applied-ai/","/portfolio/reliquidacion-tarifaria/","/portfolio/mediciones-operacionales/","/portfolio/portabilidad-financiera/","/portfolio/salesforce-oauth2/","/evidencia/","/mapa/"]){const res=await page.goto(base+route,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200,route);assert.equal(await page.locator('h1').count(),1,route);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'overflow '+name+' '+route);
const expectedNav=route.startsWith('/portfolio/')?'/portfolio/':['/cv/','/evidencia/','/mapa/','/certificaciones/'].includes(route)?route:null;
const current=page.locator('nav[aria-label="Principal"] a[aria-current]');
assert.equal(await current.count(),expectedNav?1:0,'Active nav '+route);
if(expectedNav)assert.equal(await current.getAttribute('href'),expectedNav);
const sizes=await page.locator('.mast nav a').evaluateAll(nodes=>nodes.map(a=>a.getBoundingClientRect().height));assert(sizes.every(h=>h>=44),'Navigation target '+name+' '+route);
const convention=await page.locator('a[href]').evaluateAll(nodes=>nodes.filter(a=>{const h=a.getAttribute('href'),s=a.textContent??'';return (h.startsWith('/')||h.startsWith('#'))&&s.includes('↗')}).map(a=>a.getAttribute('href')));assert.deepEqual(convention,[],'Internal arrow '+route);
// Check the actual accessible name of the shared brand, and the source of every SVG node name,
 // including inactive graph panels, before axe checks the currently visible content.
 assert.equal(await page.getByRole('link',{name:'CM_ ENGINEERING IN MOTION — Inicio',exact:true}).count(),1,'Brand accessible name '+route);
 if(route==='/'){
   for(const label of ['DEV','ARQ','IA','LEAD'])assert.equal(await page.getByRole('link',{name:new RegExp('^'+label+' — Explorar ')}).count(),1,'Hero visible label '+label);
 }
 if(route==='/mapa/'){
   const nameFailures=await page.locator('.graph-node').evaluateAll(nodes=>nodes.flatMap(node=>{
     // SVG text descendants are concatenated by axe without implicit word breaks.
     const visible=Array.from(node.querySelectorAll('text')).map(n=>n.textContent).join('');
     const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
     const texts=Array.from(node.querySelectorAll('text'));const separated=texts.at(-1)?.textContent.startsWith('· ')&&texts.slice(0,-2).every(t=>t.textContent.endsWith(' '));
     const label=node.getAttribute('aria-label');
     const description=document.getElementById(node.getAttribute('aria-describedby')??'');
     return separated&&label&&normalize(label)===normalize(visible)&&description?.textContent?.trim()&&node.contains(description)?[]:[{href:node.getAttribute('href'),visible,label}];
   }));
   assert.deepEqual(nameFailures,[],'All graph node labels must match visible text and preserve full descriptions');
   assert(await page.locator('.graph-node').evaluateAll(nodes=>nodes.some(n=>n.querySelectorAll('text').length===3)),'Expected at least one multiline graph title');
   const overflow=await page.locator('.graph-topic:not([hidden]) .graph-node').evaluateAll(nodes=>nodes.flatMap(node=>{const box=node.querySelector('rect').getBBox();return Array.from(node.querySelectorAll('text')).filter(t=>{const b=t.getBBox();return b.x<box.x-1||b.x+b.width>box.x+box.width+1||b.y<box.y-1||b.y+b.height>box.y+box.height+1;}).map(t=>t.textContent);}));assert.deepEqual(overflow,[],'Visible graph node text must fit');
 }
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
accessibility.push({viewport:name,route,violations:result.violations,incomplete:result.incomplete,passes:result.passes.map(p=>p.id),testEngine:result.testEngine});
if(['/','/cv/','/portfolio/','/evidencia/','/certificaciones/','/trayectoria/','/mapa/'].includes(route))await page.screenshot({path:'evidence/'+name+'-'+(route.replaceAll('/','')||'home')+'.png',fullPage:true});}const error=await page.goto(base+'/404.html',{waitUntil:'domcontentloaded'});assert.equal(error.status(),200,'Static 404 asset');assert.equal(await page.locator('html').getAttribute('data-design-system'),'engineering-in-motion');assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex,nofollow');await page.goto(base+'/');
assert.equal(await page.locator('.system-node').count(),4);
assert.deepEqual(await page.locator('#proyectos .case-no').allTextContents(),['01','02','03','04']);
const bottom=await page.locator('.pillar-strip .evidence-link').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().bottom));assert(Math.abs(bottom[0]-bottom[1])<=1&&Math.abs(bottom[2]-bottom[3])<=1,'Pillar alignment '+name);if(name==='desktop')assert(Math.max(...bottom)-Math.min(...bottom)<=1);
for(const topic of ['desarrollo','arquitectura','ia','liderazgo']){await page.goto(base+'/');const link=page.locator('.system-node[href="/mapa/#topic-'+topic+'"]');const rect=await link.boundingBox();assert(rect&&rect.width>=44&&rect.height>=44,'Hero node size '+name+' '+topic);await link.focus();assert(await link.evaluate(el=>document.activeElement===el),'Hero node keyboard focus');await page.keyboard.press('Enter');await page.waitForURL(base+'/mapa/#topic-'+topic);await page.locator('#graph-topic').waitFor({state:'visible'});assert.equal(await page.locator('#graph-topic').inputValue(),topic);}
await page.goto(base+'/');await page.getByRole('link',{name:'Explorar mi CV'}).click();assert(page.url().endsWith('/cv/'));await page.goto(base+'/contacto/?topic=empleo',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#topic')?.value==='empleo');assert.equal(await page.locator('#topic').inputValue(),'empleo');assert.equal(await page.locator('#contact-form button').count(),2);await page.goto(base+'/mapa/#topic-tech-java',{waitUntil:'domcontentloaded'});await page.locator('#graph-topic').waitFor({state:'visible'});assert.equal(await page.locator('[data-topic]:visible').count(),1);await page.locator('#graph-topic').selectOption('ia');assert(await page.locator('#topic-ia .graph-evidence').isVisible());assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'graph overflow '+name);const download=await page.request.get(base+'/cv.pdf');assert.equal(download.status(),200);assert((await download.body()).subarray(0,4).toString()==='%PDF');assert.deepEqual(errors,[]);console.log(name+': 14 canonical routes, navigation, no overflow, PDF PASS');}finally{await context.close();}}
const violations=accessibility.flatMap(r=>r.violations.map(v=>({viewport:r.viewport,route:r.route,id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)})));
if(violations.length)console.error('Axe findings (complete JSON): '+JSON.stringify(violations));
assert.deepEqual(violations,[],'Automated WCAG A/AA violations');
}finally{await writeFile('evidence/accessibility.json',JSON.stringify({scope:'Automated checks only; incomplete rules require human review',results:accessibility},null,2));await browser.close();await new Promise(r=>server.close(r))}
