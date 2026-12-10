# Professional identity — isolated Astro preview

Issues #5–#10. Existing Next.js root and published routes are deliberately unchanged. This branch builds a separate static preview; no production deployment yet. Run `npm install && npm run build && npm test` (after installing Playwright Chromium). Tests produce a PDF in dist and real desktop/mobile captures in evidence. CI artifact includes static build and captures. The content is a draft based on existing CV and public professional profile; review required. The three cases are conceptual summaries, not evidence of internal systems. Prior URLs remain owned by existing Next app pending route inventory and acceptance. Noindex is intentional for the preview. Before rollout, verify legacy route inventory, choose transition strategy, commit lockfile, obtain content/design acceptance and change deployment only after validation.

Draft CV distinguishes independent applied-AI prototyping from paid employment and links to the public initiative only as context. Do not treat the public landing page as technical proof of private pilot capabilities.

## CI provider transition

GitHub Actions validation is blocked by an account billing issue confirmed on 2026-12-09. CircleCI now provides the candidate build and browser verification in `.circleci/config.yml`, using a Playwright image matching the pinned npm package. The prior preview workflow is manual-only; the existing production Pages workflow remains unchanged. No deployment, token, or paid service upgrade is configured.

Connect the personal repository in CircleCI and choose the existing configuration on `feat/8-professional-identity`. Run the pipeline on that branch. Inspect Artifacts: preview, evidence, and package-lock.json. The initial install generates a lockfile if absent; retrieve and commit it before release. Validate the public-safe contents before deployment. GitHub Pages deployment remains a separate gate; if account billing continues to prevent Actions, agree on a different deployment path without modifying the live site prematurely.

## Continuous delivery

CircleCI builds Astro, generates the CV PDF, builds the legacy Next.js export and validates the combined static snapshot. Its canonical origin is `https://cmartinezs.github.io`. The build job exposes the snapshot and its manifest as artifacts and passes the same files to the applicable deployment job.

| Source branch | Delivery | CircleCI context |
| --- | --- | --- |
| `master` | GitHub Pages from the root of the generated `gh-pages` branch | `personal-identity-production` |
| Any other source branch | Cloudflare Pages preview with a stable branch URL | `personal-identity-preview` |

`gh-pages` is generated output. Do not use it as a source branch or merge it back into `master`. Both publishers verify the source SHA, confirm the snapshot integrity and refuse stale branch heads before publishing. The smoke check verifies public HTML routes, the manifest, PDF integrity and sitemap. Cloudflare previews must return `X-Robots-Tag: noindex`.

### One-time GitHub Pages setup

1. Give a fine-grained personal access token owned by a repository admin access to this repository only, with **Contents: Read and write**. Store it as `GITHUB_PAGES_TOKEN` in `personal-identity-production`. Set `GITHUB_PAGES_AUTHOR_EMAIL` to an email verified by that GitHub account.
2. Verify the context is restricted to this project and `pipeline.git.branch == "master" and not job.ssh.enabled`.
3. The first accepted `master` pipeline can seed `gh-pages`. In **Settings → Pages**, select **Deploy from a branch**, branch `gh-pages`, folder `/ (root)` after the branch exists. If the first smoke check completes before the source is switched, rerun the workflow after switching. Verify the published site at `https://cmartinezs.github.io`.

### One-time Cloudflare preview setup

1. Create the `cmartinezs-identity` Pages project using Direct Upload in a personal account. Reserve `master` as the Cloudflare production branch. The workflow uploads only to aliases beginning with `preview-`.
2. Create a token with **Account → Cloudflare Pages → Edit** for that account only. Store it as `CLOUDFLARE_API_TOKEN`, with `CLOUDFLARE_ACCOUNT_ID`, in the `personal-identity-preview` context.
3. Restrict that context to this project and `pipeline.git.branch != "master" and pipeline.git.branch != "gh-pages" and not job.ssh.enabled`. Keep fork secret sharing disabled. Give repository branch write access only to people trusted to run the preview workflow.
4. If the project has not been created yet, manually trigger a source branch pipeline with `bootstrap-cloudflare-preview` set to `true`. The job creates the configured Direct Upload project only when it is missing. Subsequent pushes use the existing project.
5. Open `cloudflare-preview` in CircleCI. Its deployment and smoke steps report the actual URL, also stored in the `preview-deployment/preview.json` artifact. Aliases use a readable branch name and a digest to avoid collisions.

Put credentials directly in CircleCI contexts. No DNS changes are required.

## Evidence-rich content increment (#9)
Reuses the prior site's published case, technology, experience, credential, course and laboratory catalogues rather than recreating them. Seven case routes, evidence hub with seven sections, 11 Astro routes and legacy route preservation. Existing CV stays concise. Legacy date discrepancies (Veolia start; AWS Academy badge year) need reconciliation with original documents; timeline follows approved CV and AWS year is omitted in the evidence hub until verified. Public source links demonstrate existence, not employment or unverified production results. Corporate private development remains explicitly labeled. Branch preview required before acceptance.

## Unified visual identity and evidence-first navigation
All 20 former Next page URLs now have native Astro implementations in the same design system. Preserve established URLs and public navigation anchors; Next source stays available and its existing output/assets remain in the release snapshot for compatibility. Home features 4 professional badges; /certificaciones/ exposes all 5 digital credentials and 7 document-backed courses with original images and issuer links. No new proof of employment or product maturity inferred from links. Technology catalogue distinguishes claim with specific related evidence from self-described experience lacking a public artefact. The contact form still opens mail clients without server submissions. Verify 31 HTML routes, shared shell, certificate assets, credential counts, desktop/mobile overflow and contact topic selection. External issuer availability remains outside the local test gate.

## Knowledge graph — evidence-first exploration
`/mapa/` connects the existing 39 unique technology catalogue entries and six professional dimensions to explicitly curated case, role, credential, course and public-source nodes. Links are real navigable anchors; relationship labels distinguish evidence types and limitations. Unmapped technologies remain visible as declared capabilities without fabricated links. Static fallback exposes every topic without JavaScript; interactive select supports shareable topic hashes, mobile and keyboard navigation. Graph evidence is curated, not inferred from technology proximity. Tests cover node navigation, missing evidence, URL selection and layout. Prior unified-shell CI reported failure; no authenticated logs available, so no confirmed root cause. Test navigation now uses DOM readiness rather than waiting on third-party imagery and verifies contact initialization explicitly. Production remains unchanged.

## Error page release contract
The Next export includes generated `404/index.html`. Do not count it as a content route or allow its legacy layout to ship. Astro `404.astro` supplies the static host-level `404.html` with the shared shell and noindex. The staged export removes the known Next-generated error routes, asserts the exact content inventory and records it in the manifest. Local and public smoke tests verify an unknown URL returns HTTP 404 with the new shell. The sitemap contains only the 32 content routes.

## Production authentication isolation
CircleCI OAuth checkout can configure Git to rewrite HTTPS to SSH, using a read-only deploy key. Production publication uses a separate temporary checkout, ignores global/system Git configuration and inherited Git overrides, permits HTTPS transport only, disables credential helpers and redirects, and checks effective fetch/push URLs before publishing. The existing scoped PAT in `personal-identity-production` remains required; no write access is granted to the checkout key. Offline regression reproduces the rewrite and rejects unexpected local fetch/push URLs. Actual PAT write permission and public delivery are still validated only by production CI.

## Canonical route migration
Publish only Astro dist; preserve historical routes as 18 static noindex redirects, with 14 canonical content pages. See `docs/content-migration.md` for source coverage and limitations. The older Next source remains for data imports and history, but is no longer built or deployed by CircleCI. Legacy Pages workflow is manual-only and must not be used. GitHub Pages static redirects use browser navigation; no HTTP 301 claim. Unknown paths retain 404.
