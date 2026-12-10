# UX & Accessibility Hardening — issue #16

Source: desktop audit of 2026-12-10, baseline 79/100. This increment preserves the visual identity, factual content, static publication and legacy URL contract. No claim of a new audit score.

Implemented: active nav with aria-current (page or location for nested cases), four real SVG hero links, aligned pillar actions, sequential home selection numbers (original case identifiers retained in full catalogue), Spanish editorial headings except brand/technical terms, directional link convention, CV link affordance, stronger secondary text and control borders, 44px main nav and hero node targets, responsive layout.

Validation: existing full route/redirect/snapshot/PDF suite, desktop + 375/390/430 viewport browser checks, keyboard hero navigation and correct graph selection, active navigation, internal arrow consistency, target dimensions, axe WCAG A/AA rules on all 14 canonical pages across four viewports; JSON reports include incomplete rules for human review. CI is the execution environment; actual results must be checked before release. Axe does not establish full WCAG compliance. Human visual review and screen-reader testing remain separate. Existing audit PDF is not copied into public repository.
