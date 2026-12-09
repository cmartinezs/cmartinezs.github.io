import { cpSync, existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const args=process.argv.slice(2);
const apply=args.includes('--apply');
const snapshot=resolve(args.find(a=>!a.startsWith('--'))??'.pages-build');
const git=(a,cwd=process.cwd())=>execFileSync('git',a,{cwd,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
const remote=git(['remote','get-url','origin']);
assert(/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)cmartinezs\/cmartinezs\.github\.io(?:\.git)?$/.test(remote),'Unexpected origin; use the personal repository');
const manifest=JSON.parse(readFileSync(join(snapshot,'publication.json'),'utf8'));
assert(/^[a-f0-9]{40}$/.test(manifest.source),'Invalid source commit');
function walk(dir){return readdirSync(dir).sort().flatMap(name=>{const p=join(dir,name),s=lstatSync(p);assert(!s.isSymbolicLink(),'Unexpected symlink '+p);assert(name!=='.git','Unexpected Git metadata');return s.isDirectory()?walk(p):[p];});}
const actual=Object.fromEntries(walk(snapshot).filter(p=>p!==join(snapshot,'publication.json')).map(p=>[relative(snapshot,p).split('\\').join('/'),createHash('sha256').update(readFileSync(p)).digest('hex')]));
assert.deepEqual(actual,manifest.files,'Snapshot integrity mismatch');
for(const p of ['index.html','cv/index.html','cv.pdf','portfolio/index.html','.nojekyll','trayectoria/index.html'])assert(Object.hasOwn(actual,p),'Missing required file '+p);
const master=git(['ls-remote','--heads','origin','refs/heads/master']).split(/\s+/)[0];
assert(master===manifest.source,'Snapshot must be built from current remote master after approval/merge');
console.log('Verified '+Object.keys(actual).length+' static files; source '+manifest.source);
if(!apply){console.log('Dry run only. Re-run with --apply after release acceptance.');process.exit(0);}
const name=git(['config','user.name']),email=git(['config','user.email']);
assert(name&&email,'Configure Git author name and verified email first');
const current=git(['ls-remote','--heads','origin','refs/heads/gh-pages']);
const tmp=mkdtempSync(join(tmpdir(),'identity-pages-'));
try{
  if(current){git(['clone','--single-branch','--branch','gh-pages',remote,tmp]);}
  else {git(['init','--initial-branch=gh-pages',tmp]);git(['remote','add','origin',remote],tmp);}
  git(['config','user.name',name],tmp);git(['config','user.email',email],tmp);
  for(const entry of readdirSync(tmp))if(entry!=='.git')rmSync(join(tmp,entry),{recursive:true,force:true});
  cpSync(snapshot,tmp,{recursive:true});
  git(['add','--all'],tmp);
  if(git(['status','--porcelain'],tmp)){
    git(['commit','-m','publish(pages): '+manifest.source],tmp);
    assert(git(['ls-remote','--heads','origin','refs/heads/master'],tmp).split(/\s+/)[0]===manifest.source,'Master changed; rebuild before publish');
    git(['push','origin','HEAD:refs/heads/gh-pages'],tmp);
  }
  console.log('Published snapshot commit: '+git(['rev-parse','HEAD'],tmp));
}finally{rmSync(tmp,{recursive:true,force:true});}
