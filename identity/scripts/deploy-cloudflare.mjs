import assert from 'node:assert/strict';
import { readFileSync, readdirSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = resolve('.pages-build');
const manifest = JSON.parse(readFileSync(join(root, 'publication.json'), 'utf8'));
const {
  CIRCLE_BRANCH: branch,
  CIRCLE_SHA1: source,
  CLOUDFLARE_PAGES_PROJECT: project,
  CLOUDFLARE_ACCOUNT_ID: account,
  CLOUDFLARE_API_TOKEN: token,
} = process.env;
assert(branch && branch !== 'master' && branch !== 'gh-pages', 'Expected a source branch for a preview');
assert(/^[a-f0-9]{40}$/.test(source ?? ''), 'Invalid source SHA');
assert.equal(manifest.source, source, 'Wrong workspace source');
assert.equal(manifest.site, 'https://cmartinezs.github.io', 'Unexpected canonical origin');
assert(/^[a-f0-9]{32}$/i.test(account ?? ''), 'Missing or invalid CLOUDFLARE_ACCOUNT_ID');
assert(token, 'Missing CLOUDFLARE_API_TOKEN');
assert(/^[a-z0-9][a-z0-9-]*$/.test(project ?? ''), 'Invalid project name');

function walk(directory) {
  return readdirSync(directory).sort().flatMap(name => {
    const file = join(directory, name);
    const stats = lstatSync(file);
    assert(!stats.isSymbolicLink() && name !== '.git', 'Unexpected file ' + file);
    return stats.isDirectory() ? walk(file) : [file];
  });
}

const files = Object.fromEntries(walk(root)
  .filter(file => file !== join(root, 'publication.json'))
  .map(file => [relative(root, file), createHash('sha256').update(readFileSync(file)).digest('hex')]));
assert.deepEqual(files, manifest.files, 'Artifact integrity mismatch');

const current = execFileSync('git', ['ls-remote', '--exit-code', '--heads', 'origin', 'refs/heads/' + branch], {
  encoding: 'utf8',
}).trim().split(/\s+/)[0];
assert.equal(current, source, 'Source branch changed; rebuild before uploading');

const projectsUrl = `https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects`;
const headers = { Authorization: 'Bearer ' + token };
let response = await fetch(`${projectsUrl}/${project}`, {
  headers,
  signal: AbortSignal.timeout(20000),
});
if (response.status === 404 && process.env.CLOUDFLARE_BOOTSTRAP_PROJECT === 'true') {
  response = await fetch(projectsUrl, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: project, production_branch: 'master' }),
    signal: AbortSignal.timeout(20000),
  });
  assert(response.ok, 'Cloudflare Pages project creation HTTP ' + response.status);
} else {
  assert(response.ok, 'Cloudflare project preflight HTTP ' + response.status);
}
const body = await response.json();
assert(body.success && body.result, 'Cloudflare project preflight failed');
assert.equal(body.result.name, project, 'Unexpected Cloudflare project name');
assert.equal(body.result.production_branch, 'master', 'Expected the reserved production branch master');
assert(!body.result.source, 'Project must use Direct Upload');
const hostname = body.result.subdomain;
assert(/^[a-z0-9][a-z0-9-]*\.pages\.dev$/.test(hostname ?? ''), 'Unexpected Cloudflare project hostname');
console.log('Cloudflare Pages project: ' + hostname);

// Cloudflare normalizes branch aliases. Keep distinct source branches distinct after normalization.
const slug = branch.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const digest = createHash('sha256').update(branch).digest('hex').slice(0, 12);
const alias = slug ? `preview-${slug}-${digest}` : `preview-${digest}`;
const origin = `https://${alias}.${hostname}`;

execFileSync('npx', [
  '--yes', 'wrangler@4.59.1', 'pages', 'deploy', root,
  '--project-name', project, '--branch', alias, '--commit-hash', source,
], { stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
mkdirSync('release-evidence', { recursive: true });
writeFileSync('release-evidence/preview.json', JSON.stringify({ source, branch, alias, origin }, null, 2));
console.log('Cloudflare Pages branch preview: ' + origin);
