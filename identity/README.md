# Professional identity — isolated Astro preview

Issues #5–#10. Existing Next.js root and published routes are deliberately unchanged. This branch builds a separate static preview; no production deployment yet. Run `npm install && npm run build && npm test` (after installing Playwright Chromium). Tests produce a PDF in dist and real desktop/mobile captures in evidence. CI artifact includes static build and captures. The content is a draft based on existing CV and public professional profile; review required. The three cases are conceptual summaries, not evidence of internal systems. Prior URLs remain owned by existing Next app pending route inventory and acceptance. Noindex is intentional for the preview. Before rollout, verify legacy route inventory, choose transition strategy, commit lockfile, obtain content/design acceptance and change deployment only after validation.

Draft CV distinguishes independent applied-AI prototyping from paid employment and links to the public initiative only as context. Do not treat the public landing page as technical proof of private pilot capabilities.

## CI provider transition

GitHub Actions validation is blocked by an account billing issue confirmed on 2026-12-09. CircleCI now provides the candidate build and browser verification in `.circleci/config.yml`, using a Playwright image matching the pinned npm package. The prior preview workflow is manual-only; the existing production Pages workflow remains unchanged. No deployment, token, or paid service upgrade is configured.

Connect the personal repository in CircleCI and choose the existing configuration on `feat/8-professional-identity`. Run the pipeline on that branch. Inspect Artifacts: preview, evidence, and package-lock.json. The initial install generates a lockfile if absent; retrieve and commit it before release. Validate the public-safe contents before deployment. GitHub Pages deployment remains a separate gate; if account billing continues to prevent Actions, agree on a different deployment path without modifying the live site prematurely.

## Branch-based release (RS-PAGES pattern)

CircleCI validates Astro, then builds the existing Next export and overlays the six new routes on the legacy site. It produces `pages-release.tar.gz` containing only public output, a sitemap, .nojekyll and SHA-256 manifest. The isolated preview keeps noindex; only the release snapshot is indexable. Old routes, certificates and assets are retained. The existing GitHub deployment workflow becomes manual-only in this PR.

After human acceptance and merging, the master pipeline must succeed. Download the **master** artifact, extract it to a new local directory, and from the personal repository run:

```sh
node identity/scripts/publish-pages.mjs /path/to/extracted-release
node identity/scripts/publish-pages.mjs /path/to/extracted-release --apply
````
The publisher checks every file hash and that the source commit equals current remote master. It creates or updates an independent gh-pages branch using ordinary Git credentials and a non-force push. Never merge gh-pages back. Configure Settings > Pages > Deploy from a branch > gh-pages > / (root) only after the branch contains the accepted artifact. Verify public URLs, PDF, and previous routes. If GitHub's internal Pages deployment is also blocked by billing, use the same static snapshot with Cloudflare instead. No tokens or automatic publish were configured.

## Current production delivery: Cloudflare Pages Direct Upload

Supersedes gh-pages publication. CircleCI builds the merged Astro/legacy static snapshot, verifies it and persists it to the workspace. A separate master-only job validates manifest SHA-256, source SHA, current remote master, target project and production branch; deploys the same files using Wrangler; then checks public manifest, all HTML routes, PDF checksum and sitemap. No second build by Cloudflare. Initial proposed URL: https://cmartinezs-identity.pages.dev (availability not yet verified).

One-time setup: create a **personal** Cloudflare Pages Direct Upload project named `cmartinezs-identity`, production branch `master`, with no Git integration. If name unavailable, update both configured project name and PUBLIC_SITE_URL before release. Create a Cloudflare token with Account / Cloudflare Pages / Edit for the chosen account only (account-wide Pages scope, not project-only). Prefer a separate personal account from organizational projects. In CircleCI organization settings create context `personal-identity-production`, restrict to this repository and expression `pipeline.git.branch == "master" and not job.ssh.enabled`, add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` directly there. Never paste credentials into chat or repository. Keep fork secret sharing disabled. If context restriction unavailable, do not place a broad token in public repo settings; review a safe alternative.

The CD job runs on master after identity-preview succeeds. The existing GitHub Pages site stays unchanged; no DNS migration or paid service requested. After first public smoke PASS, use the new Pages URL. A future personal custom domain can be configured separately. Rollback uses Cloudflare's deployment history; verify the restored version.
