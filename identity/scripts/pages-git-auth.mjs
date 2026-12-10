import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
export const remoteUrl = 'https://github.com/cmartinezs/cmartinezs.github.io.git';

// CircleCI checkout may rewrite HTTPS to SSH through global Git settings.
// Use an isolated, HTTPS-only Git configuration for the publisher.
export function publisherGitEnv(source) {
  assert(source.GITHUB_PAGES_TOKEN,'Missing GITHUB_PAGES_TOKEN');
  const env = Object.fromEntries(Object.entries(source).filter(([key]) =>
    !key.startsWith('GIT_') && !['SSH_AUTH_SOCK','SSH_AGENT_PID','GITHUB_PAGES_TOKEN'].includes(key)));
  const auth = Buffer.from('x-access-token:' + source.GITHUB_PAGES_TOKEN).toString('base64');
  const config = [
    ['http.' + remoteUrl + '.extraheader','Authorization: Basic ' + auth],
    ['credential.helper',''],
    ['protocol.allow','never'],
    ['protocol.https.allow','always'],
    ['http.followRedirects','false']
  ];
  env.GIT_CONFIG_GLOBAL='/dev/null';
  env.GIT_CONFIG_NOSYSTEM='1';
  env.GIT_TERMINAL_PROMPT='0';
  env.GIT_CONFIG_COUNT=String(config.length);
  config.forEach(([key,value],i)=>{env['GIT_CONFIG_KEY_'+i]=key;env['GIT_CONFIG_VALUE_'+i]=value;});
  return env;
}
export function runGit(args,cwd,env) {
  return execFileSync('git',args,{cwd,env,encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
}
export function assertHttpsTarget(git,cwd,target=remoteUrl) {
  assert(git(['ls-remote','--get-url',target],cwd)===remoteUrl,'Publication fetch target must be canonical HTTPS');
  if(target==='origin')assert(git(['remote','get-url','--push','origin'],cwd)===remoteUrl,'Publication push target must be canonical HTTPS');
}
