import { cpSync, lstatSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const args=process.argv.slice(2);
const apply=args.includes('--apply');
const snapshot=resolve(args.find(a=>!a.startsWith('--'))??'.pages-build');
const ci = process.env.CI === 'true';
const remoteUrl = 'https://github.com/cmartinezs/cmartinezs.github.io.git';
const gitEnv = { ...process.env };
if (ci && apply) {
  assert.equal(process.env.CIRCLE_BRANCH, 'master', 'GitHub Pages production requires master');
  assert(process.env.GITHUB_PAGES_TOKEN, 'Missing GITHUB_PAGES_TOKEN');
  assert(process.env.GITHUB_PAGES_AUTHOR_EMAIL, 'Missing GITHUB_PAGES_AUTHOR_EMAIL');
  const auth = Buffer.from('x-access-token:' + process.env.GITHUB_PAGES_TOKEN).toString('base64');
  gitEnv.GIT_CONFIG_COUNT = '1';
  gitEnv.GIT_CONFIG_KEY_0 = 'http.' + remoteUrl + '.extraheader';
  gitEnv.GIT_CONFIG_VALUE_0 = 'Authorization: Basic ' + auth;
  gitEnv.GIT_TERMINAL_PROMPT = '0';
}
const git=(a,cwd=process.cwd())=>execFileSync('git',a,{cwd,encoding:'utf8',env:gitEnv,stdio:['ignore','pipe','inherit']}).trim();
const checkoutRemote=git(['remote','get-url','origin']);
assert(/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)cmartinezs\/cmartinezs\.github\.io(?:\.git)?$/.test(checkoutRemote),'Unexpected origin; use the personal repository');
const remote = ci && apply ? remoteUrl : checkoutRemote;
const manifest=JSON.parse(readFileSync(join(snapshot,'publication.json'),'utf8'));
assert(/^[a-f0-9]{40}$/.test(manifest.source),'Invalid source commit');
if (ci && apply) {
  assert.equal(manifest.source, process.env.CIRCLE_SHA1, 'Wrong workspace source');
  assert.equal(manifest.site, 'https://cmartinezs.github.io', 'Unexpected canonical origin');
}
function walk(dir){return readdirSync(dir).sort().flatMap(name=>{const p=join(dir,name),s=lstatSync(p);assert(!s.isSymbolicLink(),'Unexpected symlink '+p);assert(name!=='.git','Unexpected Git metadata');return s.isDirectory()?walk(p):[p];});}
const actual=Object.fromEntries(walk(snapshot).filter(p=>p!==join(snapshot,'publication.json')).map(p=>[relative(snapshot,p).split('\\').join('/'),createHash('sha256').update(readFileSync(p)).digest('hex')]));
assert.deepEqual(actual,manifest.files,'Snapshot integrity mismatch');
for(const p of ['index.html','cv/index.html','cv.pdf','portfolio/index.html','.nojekyll','trayectoria/index.html'])assert(Object.hasOwn(actual,p),'Missing required file '+p);
const master=git(['ls-remote','--heads',remote,'refs/heads/master']).split(/\s+/)[0];
assert(master===manifest.source,'Snapshot must be built from current remote master after approval/merge');
console.log('Verified '+Object.keys(actual).length+' static files; source '+manifest.source);
if(!apply){console.log('Dry run only. Re-run with --apply after release acceptance.');process.exit(0);}
const name = ci ? 'Carlos Martínez' : git(['config','user.name']);
const email = ci ? process.env.GITHUB_PAGES_AUTHOR_EMAIL : git(['config','user.email']);
assert(name&&email,'Configure Git author name and verified email first');
const current=git(['ls-remote','--heads',remote,'refs/heads/gh-pages']);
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
