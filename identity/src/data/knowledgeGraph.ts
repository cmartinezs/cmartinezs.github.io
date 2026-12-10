import {techItems,stackCategories,maturityLabels,evidenceLinksForTech,roleAnchor,timeline,cases,featuredCertifications,technicalCourses,academicEvidence,aiEvidence,gameProjects} from './evidence';
export type EdgeKind='Caso profesional'|'Experiencia declarada'|'Credencial'|'Formación'|'Código público'|'Experimento'|'Recurso relacionado';
export type Edge={title:string,url:string,kind:EdgeKind,note:string};
export type Topic={id:string,title:string,group:string,description:string,level:string,edges:Edge[]};
const edge=(title:string,url:string,kind:EdgeKind,note:string):Edge=>({title,url,kind,note});
const caseEdge=(slug:string)=>{const c=cases.find(x=>x.slug===slug);if(!c)throw Error('Unknown case '+slug);return edge(c.title,'/portfolio/'+slug+'/',c.kind==='Experiencia profesional'?'Caso profesional':'Experimento',c.kind==='Experiencia profesional'?'Relato de contribución profesional; sin prueba laboral independiente.':'Pilotaje independiente; no acredita operación productiva.');};
const roleEdge=(company:string)=>{const r=timeline.find(x=>x.company===company);if(!r)throw Error('Unknown role '+company);return edge(company,'/evidencia/#'+roleAnchor(company),'Experiencia declarada',r.role+' · '+r.period);};
const credentialEdge=(id:string)=>{const c=featuredCertifications.find(x=>x.id===id);if(!c)throw Error('Unknown credential '+id);return edge(c.title,'/certificaciones/#'+id,'Credencial','Insignia del emisor; ver vínculo de verificación.');};
const courseEdge=(id:string)=>{const c=technicalCourses.find(x=>x.id===id);if(!c)throw Error('Unknown course '+id);return edge(c.title,'/certificaciones/#'+id,'Formación','Documento de formación; no equivale por sí solo a experiencia profesional.');};
const repoEdge=(title:string,url:string)=>edge(title,url,'Código público','Repositorio disponible para inspección; no acredita por sí solo autoría exclusiva ni uso en producción.');
const academic=academicEvidence.map(x=>repoEdge(x.title,x.url));
const experiments=aiEvidence.map(x=>repoEdge(x.title,x.url));
const lights=gameProjects.find(x=>x.id==='lab-lights-web')!;
const light=repoEdge(lights.title,lights.repositoryUrl!);
const portfolioRepo=repoEdge('Código de este portafolio','https://github.com/cmartinezs/cmartinezs.github.io');
const ci=repoEdge('Configuración CircleCI','https://github.com/cmartinezs/cmartinezs.github.io/blob/master/.circleci/config.yml');
const githubCI=repoEdge('Workflows GitHub Actions','https://github.com/cmartinezs/cmartinezs.github.io/tree/master/.github/workflows');
const curated:Record<string,Edge[]>={
 java:[credentialEdge('oracle-java'),caseEdge('reliquidacion-tarifaria'),caseEdge('salesforce-oauth2'),roleEdge('Mercado Libre'),roleEdge('Stefanini'),roleEdge('Veolia Chile'),roleEdge('Globant'),roleEdge('GlobalLogic'),roleEdge('Duoc UC'),academic[0]],
 spring:[caseEdge('salesforce-oauth2'),caseEdge('portabilidad-financiera'),caseEdge('technical-leadership'),courseEdge('desarrollo-spring'),academic[0],roleEdge('Globant')],
 'rest-apis':[caseEdge('salesforce-oauth2'),caseEdge('mediciones-operacionales'),academic[0]],
 oauth2:[caseEdge('salesforce-oauth2')],
 python:[academic[1],roleEdge('Mercado Libre')],
 go:[roleEdge('Mercado Libre')],
 react:[caseEdge('mediciones-operacionales'),light],
 angular:[roleEdge('Duoc UC'),roleEdge('Imagemaker S.A.')],
 kotlin:[courseEdge('kotlin-fundamentals')],
 ionic:[roleEdge('Duoc UC')],
 vite:[light],
 oracle:[caseEdge('reliquidacion-tarifaria'),roleEdge('Veolia Chile'),roleEdge('Imagemaker S.A.')],
 postgresql:[roleEdge('Globant')],
 redis:[roleEdge('Globant'),roleEdge('GlobalLogic')],
 docker:[roleEdge('Mercado Libre'),roleEdge('Globant'),ci],
 kubernetes:[roleEdge('Globant'),roleEdge('GlobalLogic')],
 'github-actions':[githubCI,roleEdge('Duoc UC')],
 cloud:[credentialEdge('aws-educator'),caseEdge('technical-leadership'),roleEdge('Mercado Libre'),roleEdge('Globant'),roleEdge('Imagemaker S.A.')],
 cloudflare:[portfolioRepo,ci],
};
const domainTopics:Topic[]=[
 {id:'desarrollo',title:'Desarrollo de software',group:'Dimensiones',description:'Aplicación de código, integración y datos a problemas de negocio.',level:'Especialidad profesional',edges:[caseEdge('fulfillment'),caseEdge('reliquidacion-tarifaria'),caseEdge('mediciones-operacionales'),credentialEdge('oracle-java'),academic[0],portfolioRepo]},
 {id:'arquitectura',title:'Arquitectura de software',group:'Dimensiones',description:'Decisiones de diseño, límites, contratos y evolución.',level:'Especialidad profesional',edges:[caseEdge('salesforce-oauth2'),caseEdge('fulfillment'),caseEdge('portabilidad-financiera'),caseEdge('technical-leadership'),edge('KeyGo','/evidencia/#keygo','Experimento','Laboratorio en desarrollo; sin demo específica verificada.'),edge('Método de trabajo','/evidencia/#metodo','Recurso relacionado','Principios y relatos profesionales.')]},
 {id:'ia',title:'IA aplicada',group:'Dimensiones',description:'Experimentación con asistentes, agentes y evaluación académica.',level:'Experimentación independiente',edges:[caseEdge('applied-ai'),...experiments]},
 {id:'liderazgo',title:'Liderazgo técnico',group:'Dimensiones',description:'Coordinación de entrega, revisión técnica, mentoría y docencia.',level:'Experiencia profesional',edges:[caseEdge('technical-leadership'),roleEdge('Mercado Libre'),roleEdge('Globant'),roleEdge('Duoc UC'),credentialEdge('splpc'),academic[0]]},
 {id:'devops',title:'DevOps y entrega',group:'Dimensiones',description:'Automatización, calidad y entrega verificable.',level:'Práctica profesional y aplicada',edges:[credentialEdge('depc'),ci,githubCI,portfolioRepo,caseEdge('technical-leadership')]},
 {id:'docencia',title:'Docencia y formación',group:'Dimensiones',description:'Transferencia de conocimiento técnico con materiales públicos.',level:'Experiencia profesional',edges:[roleEdge('Duoc UC'),credentialEdge('aws-educator'),...academic,courseEdge('kotlin-fundamentals'),courseEdge('java-android')]},
];
export const graphTopics:Topic[]=[...domainTopics,...techItems.map(t=>({id:'tech-'+t.id,title:t.name,group:stackCategories.find(g=>g.id===t.groups[0])?.label??'Tecnologías',description:t.description+(t.context?' — '+t.context:''),level:t.level?maturityLabels[t.level]:'Experiencia declarada',edges:curated[t.id]??[]}))];
export const graphGroups=[...new Set(graphTopics.map(t=>t.group))];
for(const t of graphTopics){if(t.edges.some(e=>!e.url||!e.note))throw Error('Incomplete evidence '+t.id);}
