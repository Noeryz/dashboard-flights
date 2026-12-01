# Risk Register — Phase 4A

| ID | Risk | Impact | Likelihood | Mitigation | Status |
|---|---|---|---|---|---|
| R1 | Dashboard live clustering remains carrier-route instead of approved OD | Incorrect public result | High | Do not replace with live recalculation; export approved OD artifacts first | Open |
| R2 | Live classification uses delta=0 and is labeled as operational | Misleading result | High | Suppress main public panel or add explicit obsolete/non-operational banner | Open |
| R3 | Static data artifacts are not added to `public/data` | Fase 4B fetch failures | Medium | Use verified JSON/CSV exports before component integration | Open |
| R4 | 234.892-row loader remains slow | Poor page load | High | Start from compact analysis exports; do not load every row for this page | Open |
| R5 | Recalculated clustering differs from Phase 3B | Reproducibility issue | High | Persist assignments and never retrain in public panel | Open |
| R6 | Cluster 1 negative silhouette is hidden | Invalid interpretation | Medium | Show boundary warning and negative silhouette distribution | Open |
| R7 | Annual 2024/2025 profiles are mistaken as stable cluster identity | False cluster continuity claim | Medium | Show separate silhouettes only, no direct label matching | Open |
| R8 | H1 result is presented as causal | Misleading scientific claim | Medium | Use “association temporal” and show subset/placebo limitations | Open |
| R9 | H2 is accidentally integrated as main result | Unsupported conclusion | Medium | Exclude H2 and set a UI review rule | Open |
| R10 | Sensitivity classification is presented as valid | Low-volume false confidence | High | Internal or analyst-only caveat, no operational alarm | Open |
| R11 | GitHub Pages base path breaks asset URLs | Blank or missing charts | Medium | Use `import.meta.env.BASE_URL` consistently | Open |
| R12 | Large pkl files enter public bundle | Bundle size increase | High | Never copy pkl; export JSON/CSV only | Open |
| R13 | External fonts fail offline | Visual fallback mismatch | Low | Existing system/font fallback remains; no new dependency | Open |
| R14 | Browser worker crashes on old Safari due to DecompressionStream | Dashboard data unavailable | Medium | Keep existing recovery; analysis exports as plain JSON/CSV | Open |
| R15 | Chart/table has no methodology note | Misinterpretation | High | Add persistent disclosure below every result | Open |
| R16 | Correlation p-values are interpreted as effect size | Overstatement | Medium | Show coefficient and CI first, p-value secondary | Open |
| R17 | Fixed OD result is filtered incorrectly | Misleading period/route result | High | No recalculation from sidebar on this fixed-period view | Open |
| R18 | MAX 9 is integrated as causal evidence | Severe scientific misstatement | Medium | Exclude DiD from public analysis view | Open |
