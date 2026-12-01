# Phase 4D Release Readiness Report

## 1. Readiness assessment

**Status: Ready for controlled release review.**

The human-readable narrative was expanded in the overview and methodology, while the verified analysis remains separated from legacy and live model panels. Lint, build, export integrity, and source comparison pass.

## 2. Human-readable communication audit

Reviewed:

- Overview and executive summary.
- KPI definitions and filter scope.
- Route clustering page and verified OD clustering tab.
- Correlation and relationship presentation.
- Temporal H1 and H2 limitations.
- Classification and legacy classification warning.
- MAX 9/causal limitations.
- Methodology and data dictionary presentation.
- Legacy route clustering warning.

Improved:

- Overview changed from a technical problem statement to an executive question and cross-analysis finding.
- Filter wording now explains that global filters affect descriptive cards but not fixed verified assignments.
- Methodology now reflects that T-100 load-factor data can be matched to the aggregate dataset.
- Verified pages use findings-oriented labels and persistent caveats.

## 3. Mobile and responsive QA

The browser automation session supported desktop viewport testing and source-level responsive review. A real device or dedicated mobile viewport screenshot was not available.

The implementation includes:

- Mobile navbar menu.
- Flexible tab and card wrapping.
- Horizontal scroll for correlation and route tables.
- 50-row pagination.
- 5-card clustering profile layout that collapses on small screens.

Mobile completion is considered **partially verified**, not fully certified.

## 4. Temporal H1 completeness

The verified H1 presentation contains:

- Odds ratio.
- 95% confidence interval.
- BH-adjusted p-value.
- Placebo p-value.
- 11.000 reference observations.
- 500 carrier-route entities.
- 22 reference periods.
- Explicit subset limitation.
- Association, not causality language.

H2 remains shown only as not robust and H2 placebo failure is disclosed.

## 5. Worker and integration audit

- Main dashboard data loads through `dataLoader.worker.ts`.
- Legacy clustering uses `routeClustering.worker.ts` and is explicitly marked legacy.
- Legacy classification reads a static artifact and is marked non-operational.
- Verified analysis reads `public/data/verified_analysis.json`; it does not use any live clustering or classification worker.
- Correlation live panel remains a separate exploratory worker.
- Temporal live panel is not presented as a certified full-panel result.

## 6. Repository audit

The repository has many pre-existing modified and untracked files. Release staging must exclude unrelated files, large causal datasets, old model artifacts, and source data copies.

Relevant release files include the verified panel, static export, integrity script, README, overview, methodology, legacy warnings, and navigation.

## 7. GitHub Pages configuration

- Vite base: `/dashboard-flights/`.
- Live target: `https://noeryz.github.io/dashboard-flights/`.
- Remote: `https://github.com/Noeryz/dashboard-flights.git`.
- Deployment mechanism: `npm run deploy` via `gh-pages -d dist`.
- No GitHub Actions workflow is present in the repository.

## 8. Final tests

- `npm run lint`: passed.
- `npm run build`: passed.
- Export integrity assertions: passed.
- Python compilation: passed.
- `git diff --check`: passed.
- Browser smoke test: passed on desktop for verified tabs and legacy warnings.
- Mobile automation: not fully available.

Known build warnings:

- Node.js 22.11.0 is below Vite's preferred 22.12.0.
- Existing JavaScript bundle is over 500 KB and may benefit from future code splitting.

## 9. Release checklist

- [x] Analytical methodology unchanged.
- [x] Source artifacts unchanged.
- [x] Verified export matches source CSV/JSON values.
- [x] No operational prediction added.
- [x] No causal claim added.
- [x] Existing navigation remains usable.
- [x] Legacy live panels clearly labeled.
- [x] Build and lint pass.
- [x] Remote corresponds to the expected repository.
- [ ] Dedicated real-device mobile QA complete.
- [ ] Full temporal worker/full-panel equivalence complete.

## 10. Rollback strategy

Rollback should use a new revert commit or redeploy a previously known good GitHub Pages commit. Do not delete branches or force-push. The static verified JSON can be removed only if the page is reverted together with the navbar and panel routing.
