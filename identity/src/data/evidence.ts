// Reuse the published portfolio's source catalogues; no duplicated technology or credential lists.
import {caseStudies} from '../../../src/data/caseStudies.data';
import {experienceItems} from '../../../src/data/experience.data';
import {techItems,stackCategories} from '../../../src/data/techStack.data';
import {featuredCertifications,technicalCourses,complementaryLearning} from '../../../src/data/certifications.data';
import {courses} from '../../../src/data/courses.data';
import {labProjects} from '../../../src/data/labProjects.data';
import {gameProjects} from '../../../src/data/games.data';
import {workMethodContent} from '../../../src/data/workMethod.data';
import {profile,cases as initialCases} from './profile';
export {techItems,stackCategories,featuredCertifications,technicalCourses,complementaryLearning,courses,labProjects,gameProjects,workMethodContent};
export const maturityLabels={core:'Especialidad principal',strong:'Experiencia sólida',working:'Uso aplicado',exploratory:'Exploración'} as const;
const legacyLinks:Record<string,string>={'Mercado Libre':'escala-producto','Stefanini':'liderazgo-tecnico','Globant':'diseno-software','GlobalLogic':'banca-integracion','Imagemaker S.A.':'modernizacion','Veolia Chile':'software-operacional','Duoc UC':'docencia-actual'};
export const timeline=profile.roles.map(role=>({...role,context:experienceItems.find(e=>e.id===legacyLinks[role.company])}));
export const academicEvidence=[
 {title:'Fullstack I: Backend',url:'https://github.com/cmartinezs/DSY1103-FULLSTACK-I-BACKEND',description:'Repositorio público del curso DSY1103.'},
 {title:'Fundamentos de Programación',url:'https://github.com/cmartinezs/FPY1101-FUNDAMENTOS-PROGRAMACION',description:'Repositorio público del curso FPY1101.'}
];
export const aiEvidence=[
 {title:'Academic Grading with AI',url:'https://github.com/adumun/academic-grading-with-ai',description:'Repositorio público de la iniciativa de evaluación académica asistida por IA.'},
 {title:'GradeOps AI',url:'https://github.com/adumun/grade-ops-ai',description:'Repositorio público; consultar documentación y estado del proyecto, no implica uso productivo.'}
];
const legacyMap=[
 {id:'optimizacion-carrito-fulfillment',slug:'fulfillment',title:'Optimización de fulfillment y cercanía logística',category:'DESARROLLO / ARQUITECTURA',context:'E-commerce / Fulfillment · 2022–2024',decision:'Evaluar cercanía, stock, tiempos, costos y condiciones operacionales como variables de decisión, no solo disponibilidad.',nodes:['Carrito y cliente','Reglas de decisión','Centros de almacenamiento']},
 {id:'reliquidacion-tarifaria-masiva',slug:'reliquidacion-tarifaria',title:'Reliquidación tarifaria a escala',category:'BACKEND / DATOS / RENDIMIENTO',context:'Utilities / Servicios sanitarios · etapa 2024–2026',decision:'Sustituir el procesamiento individual repetitivo por procesamiento masivo, preservando reglas y resultados.',nodes:['Conjunto de clientes','Procesamiento masivo','Validación tarifaria']},
 {id:'dmp-registro-mediciones-tareas',slug:'mediciones-operacionales',title:'Mediciones dentro del flujo operacional',category:'FULLSTACK / INTEGRACIÓN',context:'Utilities / Monitoreo operacional · etapa 2024–2026',decision:'Integrar captura, validación e intercambio de datos en el flujo de tareas existente.',nodes:['Tarea operacional','Captura y validación','Servicios y seguimiento']},
 {id:'portabilidad-financiera',slug:'portabilidad-financiera',title:'Portabilidad Financiera bajo plazo legislativo',category:'BACKEND / INTEGRACIÓN / CALIDAD',context:'Banca / Regulación financiera · 2019–2021',decision:'Integrar funcionalidad crítica con validaciones, pruebas y documentación dentro de un calendario regulatorio.',nodes:['Requerimiento normativo','Servicios e integración','Validación y entrega']},
 {id:'salesforce-mobile-cases',slug:'salesforce-oauth2',title:'Integración Salesforce reutilizable con OAuth2',category:'ARQUITECTURA / SEGURIDAD / MOBILE',context:'Banca / CRM · 2019–2021',decision:'Encapsular autenticación y lectura de Salesforce en microservicios reutilizables para separar la complejidad del CRM de la aplicación móvil.',nodes:['App mobile','Capa de integración OAuth2','Salesforce']}
];
const professional=legacyMap.map(m=>{
 const c=caseStudies.find(x=>x.id===m.id);
 if(!c)throw new Error('Missing published case '+m.id);
 return {...m,background:c.context,problem:c.problem,contribution:c.contribution,results:c.results.map(r=>r.description),stack:c.stack,kind:'Experiencia profesional',limit:'Relato profesional previamente publicado; sin código ni datos internos. Resultados cualitativos, sin métricas cuantitativas atribuidas.',links:[{title:'Trayectoria profesional relacionada',url:'/evidencia/#trayectoria'}]};
});
const lead=initialCases.find(c=>c.slug==='technical-leadership')!;
const ai=initialCases.find(c=>c.slug==='applied-ai')!;
export const cases=[
 professional[0],
 {...lead,background:'Proyecto de experiencia aeroportuaria y coordinación de entregas.',results:[lead.result],stack:['Java 17','Spring Boot 3','GCP','Revisión de código','Mentoría'],kind:'Experiencia profesional',links:[{title:'Trayectoria y responsabilidades',url:'/evidencia/#trayectoria'}]},
 ...professional.slice(1),
 {...ai,background:'Experimentación independiente con herramientas existentes y supervisión humana.',results:[ai.result],stack:['Agentes','LLM','Integración de herramientas','Validación','Gobierno de cambios'],kind:'Experimentación independiente',links:[{title:'Contexto de la iniciativa',url:'https://www.adumun.cl'},...aiEvidence.map(x=>({title:x.title,url:x.url}))]}
].map((c,i)=>({...c,number:String(i+1).padStart(2,'0')}));

export const roleCaseLinks:Record<string,string[]>={'Mercado Libre':['fulfillment'],'Stefanini':['technical-leadership'],'Veolia Chile':['reliquidacion-tarifaria','mediciones-operacionales'],'GlobalLogic':['portabilidad-financiera','salesforce-oauth2']};
export const evidenceLinksForTech=(id:string)=>{
 const byTech:Record<string,{title:string,url:string}[]>={
 java:[{title:'Oracle Java SE 8',url:'/certificaciones/#oracle-java'},{title:'Backend: curso público',url:'/evidencia/#docencia'},{title:'Procesamiento masivo',url:'/portfolio/reliquidacion-tarifaria/'}],
 spring:[{title:'Curso Backend',url:'/evidencia/#docencia'},{title:'Integración Salesforce',url:'/portfolio/salesforce-oauth2/'}],
 'rest-apis':[{title:'Integración Salesforce',url:'/portfolio/salesforce-oauth2/'},{title:'Mediciones operacionales',url:'/portfolio/mediciones-operacionales/'}],
 oauth2:[{title:'Integración Salesforce',url:'/portfolio/salesforce-oauth2/'}],
 oracle:[{title:'Reliquidación tarifaria',url:'/portfolio/reliquidacion-tarifaria/'}],
 react:[{title:'Mediciones operacionales',url:'/portfolio/mediciones-operacionales/'},{title:'Lab Lights',url:'https://github.com/adumun/lab-lights-web'}],
 vite:[{title:'Lab Lights',url:'https://github.com/adumun/lab-lights-web'}],
 kotlin:[{title:'Certificado Kotlin',url:'/certificaciones/#kotlin-fundamentals'}],
 python:[{title:'Repositorio docente Python',url:'https://github.com/cmartinezs/FPY1101-FUNDAMENTOS-PROGRAMACION'}],
 cloud:[{title:'AWS Academy Educator',url:'/certificaciones/#aws-educator'},{title:'Liderazgo en GCP',url:'/portfolio/technical-leadership/'}],
 docker:[{title:'Pipeline de este portafolio',url:'https://github.com/cmartinezs/cmartinezs.github.io/blob/master/.circleci/config.yml'}],
 cloudflare:[{title:'Código del portafolio',url:'https://github.com/cmartinezs/cmartinezs.github.io'}],
 'github-actions':[{title:'Configuración de CI del portafolio',url:'https://github.com/cmartinezs/cmartinezs.github.io/tree/master/.github/workflows'}],
 };
 return byTech[id]??[];
};

export const roleAnchor=(company:string)=>'role-'+company.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
