import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { remoteUrl,publisherGitEnv,runGit,assertHttpsTarget } from './pages-git-auth.mjs';
test('CircleCI checkout rewrite is reproduced and isolated from production Git',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'pages-auth-test-'));
  try{
    const global=join(tmp,'gitconfig');
    writeFileSync(global,'[url "ssh://git@github.com/"]\n insteadOf = https://github.com/\n');
    const original={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GIT_'))),GIT_CONFIG_GLOBAL:global,GIT_CONFIG_NOSYSTEM:'1',GITHUB_PAGES_TOKEN:'synthetic-not-a-real-secret',GIT_TRACE:'1',SSH_AUTH_SOCK:'/fake-agent'};
    assert.match(runGit(['ls-remote','--get-url',remoteUrl],tmp,{...original,GIT_TRACE:'0'}),/^ssh:\/\//);
    const env=publisherGitEnv(original);
    assert(!('GIT_TRACE' in env));assert(!('SSH_AUTH_SOCK' in env));assert(!('GITHUB_PAGES_TOKEN' in env));
    const git=(args,cwd=tmp)=>runGit(args,cwd,env);
    assertHttpsTarget(git,tmp);
    assert.equal(git(['config','--get','protocol.allow']),'never');
    assert.equal(git(['config','--get','protocol.https.allow']),'always');
    git(['init','--template=','--initial-branch=gh-pages','.']);
    git(['remote','add','origin',remoteUrl]);
    assertHttpsTarget(git,tmp,'origin');
    git(['config','remote.origin.pushurl','ssh://git@github.com/cmartinezs/cmartinezs.github.io.git']);
    assert.throws(()=>assertHttpsTarget(git,tmp,'origin'),/push target must be canonical HTTPS/);
    git(['config','--unset','remote.origin.pushurl']);
    git(['config','url.ssh://git@github.com/.insteadOf','https://github.com/']);
    assert.throws(()=>assertHttpsTarget(git,tmp,'origin'),/fetch target must be canonical HTTPS/);
    assert.throws(()=>publisherGitEnv({}),/Missing GITHUB_PAGES_TOKEN/);
  }finally{rmSync(tmp,{recursive:true,force:true});}
});
