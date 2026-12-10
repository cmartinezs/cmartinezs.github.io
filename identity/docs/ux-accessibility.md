# UX & Accessibility Hardening — issue #16

Source: desktop audit of 2026-12-10, baseline 79/100. This increment preserves the visual identity, factual content, static publication and legacy URL contract. No claim of a new audit score.

Implemented: active nav with aria-current (page or location for nested cases), four real SVG hero links, aligned pillar actions, sequential home selection numbers (original case identifiers retained in full catalogue), Spanish editorial headings except brand/technical terms, directional link convention, CV link affordance, stronger secondary text and control borders, 44px main nav and hero node targets, responsive layout.

Validation: existing full route/redirect/snapshot/PDF suite, desktop + 375/390/430 viewport browser checks, keyboard hero navigation and correct graph selection, active navigation, internal arrow consistency, target dimensions, axe WCAG A/AA rules on all 14 canonical pages across four viewports; JSON reports include incomplete rules for human review. CI is the execution environment; actual results must be checked before release. Axe does not establish full WCAG compliance. Human visual review and screen-reader testing remain separate. Existing audit PDF is not copied into public repository.

## Test harness correction
First CI attempt failed in AxeBuilder.finishRun because Playwright browser.newPage() owns an implicit single-page context. Each viewport now uses browser.newContext() and context.newPage(), with context cleanup in finally, permitting axe to create its auxiliary page. No audit rules, thresholds or coverage removed. PDF-only page remains independent. Actual full CI results pending.

## Label-in-name correction
CI reached actual accessibility analysis and reported serious `label-content-name-mismatch` findings in the shared brand and graph links. The brand name now includes its visible CM_ and Engineering in Motion text plus destination. Hero SVG names begin with the displayed abbreviations. Knowledge-graph link names use the exact rendered short title and evidence kind; the full title remains available as an accessible description and SVG tooltip. Added regression checks for all graph nodes, including inactive panels, and complete machine-readable violation logging. WCAG 2.5.3 checks remain enabled; actual axe result pending. Reference: https://dequeuniversity.com/rules/axe/4.14/label-content-name-mismatch .
