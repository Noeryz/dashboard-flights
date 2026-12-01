# Phase 4C Quality Assurance Report

## 1. Executive summary

Phase 4C audited and repaired the Phase 4B integration. The implementation now separates verified analysis from live descriptive and legacy model panels, and the verified data export matches source Phase 3/3B artifacts.

One runtime issue was found and fixed: `percentText` was referenced in the verified summary before its helper was available in the render scope. The panel now derives the main Random Forest recall directly from the JSON classification result.

At final browser smoke testing, the summary, clustering, correlation, temporal H1, and methodology tabs rendered without a new React runtime error.

## 2. Phase 4B implementation review

Phase 4B added:

- `VERIFIED_ANALYSIS` navigation.
- `VerifiedAnalysisPanel.tsx`.
- `public/data/verified_analysis.json`.
- `scripts/export_verified_analysis.py`.
- Legacy warnings on Route Clustering and Classification panels.

The implementation remains separated from the existing live descriptive analytics. It does not retrain or dynamically recompute the fixed OD model.

## 3. Data integrity verification

A dedicated assertion script now compares the exported JSON with:

- Cluster profile detailed CSV.
- Cluster silhouette route assignment CSV.
- Correlation verified CSV.
- Clustering K metrics.

Validated:

- 6.975 route assignments.
- 2 cluster profiles.
- 5 correlation pairs.
- 5 K evaluation rows.
- Exact route–cluster–silhouette mapping.
- Exact cluster profile means.
- Exact correlation coefficients and confidence intervals.

The export was regenerated after Phase 4C fixes and passed all assertions.

## 4. Clustering QA

- Unit is Origin-Destination, and direction is preserved.
- K=2 is maintained.
- Period remains January 2024–December 2025.
- Profile names describe observed volume/delay/cancel/duration/load patterns.
- Cluster 0: 5.426 routes.
- Cluster 1: 1.549 routes.
- Overall Silhouette: 0,360312.
- Cluster 1 mean Silhouette is negative and is displayed as a boundary limitation.
- PCA is not presented as cluster assignment.
- Live global filters do not alter fixed assignments.
- Route-table search filters only the list; it does not retrain or relabel clusters.

## 5. Correlation QA

All five pairs match `correlation_verified.csv`:

- Scheduled flights vs delay rate.
- Load factor vs delay rate.
- Scheduled flights vs cancellation rate.
- Load factor vs cancellation rate.
- Delay rate vs delayed-flight duration.

The table shows:

- Pearson coefficient and 95% CI.
- Spearman coefficient.
- Kendall tau-b coefficient.
- Pair-specific N.
- Pairwise missing values.
- Kendall sample N.

The page identifies correlation as association rather than causation.

## 6. Temporal H1 QA

H1 displays:

- Odds ratio 1,0859.
- 95% CI 1,0415–1,1321.
- BH-adjusted p <0,001.
- Placebo p 0,3428.
- 11.000 reference observations.
- 500 carrier-route entities.
- 22 reference periods.

The subset limitation is visible. H1 is described as temporal association.

H2 remains not robust and does not appear as a primary result.

## 7. Classification and legacy panel review

The verified page does not provide operational prediction.

The live legacy Classification panel now states that:

- It uses the old delta-zero target.
- It is not an operational model.
- Phase 3B uses 15 percentage points.

The live legacy Route Clustering panel now states that it uses carrier-route live recalculation and is not the final OD K=2 model.

No Phase 4C changes made either panel operational or retrained it.

## 8. Methodological review

The methodology section covers:

- OD unit and period.
- Clustering features and preprocessing.
- Silhouette limitations.
- Correlation caveats.
- Temporal H1 and H2 limits.
- Classification non-operability.
- MAX 9/DiD limitations.
- Association versus causation.

No unsupported causal conclusion was found.

## 9. UI/UX findings

### Fixed

- Main summary values now derive from JSON rather than a mix of fixed and dynamic values.
- Mobile navigation was added with a compact menu because the existing desktop navbar was hidden at smaller widths.
- Cluster table has search and pagination.
- Legacy panels have prominent explanatory warnings.

### Verified

- Desktop summary, clustering, correlation, temporal H1, and methodology tabs render.
- Route search works against origin/destination text.
- Pagination displays 50 routes per page.
- Correlation table remains scrollable on narrow screens.
- Chart cards use bounded heights and existing cockpit visual styles.

### Not automated

- A dedicated mobile viewport screenshot and touch-interaction test was not available in the browser automation session.
- Mobile behavior was reviewed from responsive breakpoints and component structure, but not certified by a real device test.

## 10. Browser testing

Tested in the local Vite dashboard:

- Verified page navigation.
- Summary tab.
- Cluster OD tab.
- Route search.
- Route pagination.
- Correlation tab.
- Temporal H1 tab.
- Methodology tab.
- Legacy Route Clustering warning.
- Legacy Classification warning.

Found and fixed:

- Runtime `ReferenceError: percentText is not defined`.

After the fix:

- No repeated percentText error.
- The verified summary, cluster, correlation and temporal sections rendered.

## 11. Performance assessment

- Verified JSON: 994.842 bytes.
- It contains 6.975 route assignments, which is compact enough for static loading.
- No pkl or pair-level 7–9 MB CSV datasets are copied into `public/data`.
- Route table is paginated to 50 rows.
- Existing large main dataset loader remains unchanged.

The build continues to report the existing large chunk warning. It is not introduced by the verified JSON and should be reviewed in a future bundle optimization phase.

## 12. GitHub Pages compatibility

- Asset URL uses `import.meta.env.BASE_URL`.
- JSON is requested from `public/data/verified_analysis.json`.
- No Python execution is required in the browser.
- No new npm dependency was added.
- Vite base remains `/dashboard-flights/`.

## 13. Issues found and fixed

| Issue | Fix |
|---|---|
| Runtime undefined helper in summary classification text | Replaced helper call with direct `mainRandomForest` recall formatting |
| Export Silhouette, H1 subset and H2 values partially hardcoded | Derived from K metrics and temporal reference artifacts |
| UI subset/route counts partly hardcoded | Derived from verified JSON |
| Mobile navigation did not expose hidden desktop menu | Added compact mobile dropdown in Navbar |

## 14. Issues unresolved

- Formal annual cluster assignment matching remains absent.
- Full-panel temporal worker/Python numerical equivalence remains incomplete.
- Mobile viewport interaction was not fully automated.
- Main classification remains unusable for operational prediction.
- Existing bundle size warning remains.

## 15. Test results

Passed:

- `npm run lint`.
- `npm run build`.
- Python compilation of export and integrity scripts.
- Data integrity assertions.
- `git diff --check`.
- Desktop browser tab smoke testing.

Known build warning:

- Node.js 22.11.0 is below Vite's preferred 22.12.0 warning, but build succeeds.
- Large bundle size warning remains.

## 16. Files changed

- `src/components/dashboard/VerifiedAnalysisPanel.tsx`
- `src/components/navigation/Navbar.tsx`
- `scripts/export_verified_analysis.py`
- `scripts/verify_phase4b_integrity.py`
- `public/data/verified_analysis.json`
- `analysis/phase4/phase4c_qa_report.md`

No Phase 3 or Phase 3B source artifact was modified.

## 17. Deployment readiness

**Recommended status: Ready for final human review, not yet approved for deployment.**

Deployment, commit, and Git push were not performed.
