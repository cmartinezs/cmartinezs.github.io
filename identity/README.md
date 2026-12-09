# Professional identity — isolated Astro preview

Issues #5–#10. Existing Next.js root and published routes are deliberately unchanged. This branch builds a separate static preview; no production deployment yet. Run `npm install && npm run build && npm test` (after installing Playwright Chromium). Tests produce a PDF in dist and real desktop/mobile captures in evidence. CI artifact includes static build and captures. The content is a draft based on existing CV and public professional profile; review required. The three cases are conceptual summaries, not evidence of internal systems. Prior URLs remain owned by existing Next app pending route inventory and acceptance. Noindex is intentional for the preview. Before rollout, verify legacy route inventory, choose transition strategy, commit lockfile, obtain content/design acceptance and change deployment only after validation.

Draft CV distinguishes independent applied-AI prototyping from paid employment and links to the public initiative only as context. Do not treat the public landing page as technical proof of private pilot capabilities.

## CI provider transition

GitHub Actions validation is blocked by an account billing issue confirmed on 2026-12-09. CircleCI now provides the candidate build and browser verification in `.circleci/config.yml`, using a Playwright image matching the pinned npm package. The prior preview workflow is manual-only; the existing production Pages workflow remains unchanged. No deployment, token, or paid service upgrade is configured.

Connect the personal repository in CircleCI and choose the existing configuration on `feat/8-professional-identity`. Run the pipeline on that branch. Inspect Artifacts: preview, evidence, and package-lock.json. The initial install generates a lockfile if absent; retrieve and commit it before release. Validate the public-safe contents before deployment. GitHub Pages deployment remains a separate gate; if account billing continues to prevent Actions, agree on a different deployment path without modifying the live site prematurely.
