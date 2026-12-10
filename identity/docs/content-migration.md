# Content preservation / route migration — 2026-12-10

Source baseline: master 8fe0076bd2b8cb06142ad37771ee84b5334b0ced, first production artifact with 231 files; 182 Next-generated files identified. Preserve original source in Git; publish Astro only. GitHub Pages is static: known historical paths serve noindex compatibility documents using same-origin client navigation (query + mapped fragment) and no-JS meta refresh/link fallback, not HTTP 301. Genuine unknown paths retain real HTTP 404 with home link. No blanket soft-404 or off-site redirect. 14 canonical content paths, 18 aliases. See redirects.json.

| Prior content | Canonical destination / preservation |
|---|---|
| Profile, roles, earlier career | CV and evidence#trayectoria; historical role titles/body/learning/scope/impact restored as declared context; GenDigital and independent development explicitly recovered, not asserted as current employment |
| Backend, architecture, specialties, mentoring | evidence#especialidades and specific anchors; quality tools, migration, reviews, interview prep and audiences |
| Frontend, mobile, AI | evidence#capacidades, #frontend, #mobile, #ia; preserve complementary positioning |
| Six services and four collaboration profiles | evidence#servicios and #alianzas; reuse original datasets including features, audiences, problems, intended outcomes, formats, and boundaries |
| Teaching and courses | evidence#docencia and #metodo-docente; two existing course repositories, topics, method and audiences |
| Cases | portfolio, seven cases from current approved catalogue |
| KeyGo / games | evidence#keygo, #aprendizajes, #videojuegos; restore target audience and roadmap; preserve four game statuses and original links |
| Resources | evidence#recursos and #articulos; eight planned article topics explicitly not yet published |
| Credential gallery | certificaciones; five badges, seven documentary courses and complementary learning unchanged |
| Contact | contacto; retained topic/query behavior |

No unsupported quantitative claim reinstated (e.g. historic 10+ teams without corroboration); CV date discrepancies remain subject to source reconciliation. Historical source and exact original copy retained in Git, not republished wholesale. This is coverage of identified substantive content, not a claim that every marketing sentence or old visual interaction was reproduced. Verify against original source before further retirement. Regression gates: exact canonical/alias inventories, full fragment mapping, browser links target canonical content, no-JS fallback, content catalogue counts, 404, PDF and no Next build output. No change to production until CI and approval.

## Redirect regression correction
The first CI run reported `/docencia/#metodo` redirected to a missing `#metodo-docente`. Restore the teaching methodology and audience block in the canonical evidence page, removing its remaining link to the legacy docencia route. Validate all unique redirect destinations against the rendered canonical DOM in a single aggregate assertion before browser navigation checks. Keep all existing tests; no route or content contract reduced.
