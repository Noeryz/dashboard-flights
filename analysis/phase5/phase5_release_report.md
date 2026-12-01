# Phase 5 Release Report

## 1. Executive summary

FlightInsight finalization is in the deployment verification stage. The verified-analysis dashboard has been integrated, source artifacts remain unchanged, and the GitHub Pages deployment mechanism has published a live build.

## 2. Phase 4D readiness

- Lint: passed.
- Build: passed.
- Export integrity: passed.
- Desktop browser smoke test: passed.
- Mobile real-device test: not available.
- Temporal H1: complete within documented subset limitations.
- Full-panel temporal worker comparison: incomplete.
- Classification remains non-operational.

## 3. Human-readable analytical communication audit

Dashboard sections reviewed:

- Overview and executive summary.
- Monthly volume and delay trends.
- Carrier and airport comparisons.
- Route clustering legacy and verified OD clustering.
- Correlation and relationship analysis.
- Temporal H1.
- Classification legacy panel.
- H2 and causal limitations.
- Methodology and limitations.

Narratives were revised to focus on actual findings and boundaries. Technical terminology remains where scientifically useful and is accompanied by plain-language explanations.

## 4. Changes implemented

- Added verified-analysis navigation and page.
- Added static browser-safe JSON export.
- Added legacy labels for classification and clustering.
- Added OD cluster profiles, route table, correlation table and H1 temporal summary.
- Expanded overview and methodology prose.
- Added mobile navbar menu.
- Added export and source-integrity verification scripts.

## 5. Phase 4D QA results

- `npm run lint`: passed.
- `npm run build`: passed.
- Export integrity assertions: passed.
- Python compilation: passed.
- `git diff --check`: passed.
- Desktop browser verification: passed.
- Real mobile device verification: unavailable.

## 6. Temporal H1 audit

- Odds ratio: 1.0859.
- 95% CI: 1.0415–1.1321.
- BH-adjusted p-value: <0.001.
- Placebo p-value: 0.3428.
- Reference: 11.000 observations, 500 carrier-route entities, 22 periods.
- Interpretation: temporal association only.

H2 is not robust and remains excluded from primary conclusions.

## 7. Worker and integration audit

Verified analysis is static and sourced from `public/data/verified_analysis.json`. It does not retrain or recalculate the K-Means model or classification model in the browser.

Existing live workers remain for descriptive and legacy analysis. Their results are not presented as verified final OD or 15-point classification findings.

## 8. Data integrity

Verified export was compared against:

- Cluster profile detailed CSV.
- Cluster route-silhouette CSV.
- Correlation verified CSV.
- Clustering K metrics.

Assertions passed for 6.975 routes, 2 profiles, 5 correlations and 5 K evaluations.

## 9. Repository audit

The release commit is `0c153d0`.

The remote is `https://github.com/Noeryz/dashboard-flights.git`.

The branch is `main`.

Unrelated local modifications and untracked analysis/data files were not included in the release commit.

## 10. Phase 5A release review

Release commit was created with the verified integration and documentation. No force-push or destructive operation was used.

## 11. Commit history

- Release commit: `0c153d0`.
- Additional prose/live verification commit may be recorded separately if required.

## 12. Phase 5B deployment

- Existing mechanism: `npm run deploy`.
- Deployment tool: `gh-pages -d dist`.
- Initial deployment: published successfully.
- Live URL: `https://noeryz.github.io/dashboard-flights/`.

## 13. Phase 5C live verification

Live asset checks passed:

- Homepage HTTP 200.
- Static JavaScript asset HTTP 200.
- `verified_analysis.json` HTTP 200.
- JavaScript asset contains the verified-analysis menu and JSON fetch.

Browser verification is continuing with cache-busted reload and tab navigation.

Cache-busted live desktop verification completed:

- Homepage and dashboard navigation loaded.
- `Hasil Terverifikasi` menu appeared.
- Summary tab displayed 6.975 OD routes and two cluster profiles.
- Cluster Rute OD tab loaded profiles, K=2 metrics, silhouette, charts and route pagination.
- Hubungan Variabel tab loaded five verified correlation rows.
- Temporal H1 tab loaded odds ratio, confidence interval, placebo result and subset limitation.
- Metodologi tab loaded clustering, classification, correlation, temporal and causal disclosures.
- No new React runtime error was observed during verified tab navigation.
- The verified JSON asset loaded successfully from GitHub Pages.

## 14. Remaining limitations

- Real mobile device testing was not available.
- Full temporal worker/full-panel equivalence remains incomplete.
- Legacy classification and clustering panels remain clearly marked as legacy.
- Existing bundle-size warning remains.

## 15. Rollback

Do not force-push or delete branches. Roll back by reverting the release commit and redeploying through `npm run deploy`.

## 16. Final release status

**Deployed and live-verified on desktop to the extent browser automation permits.**

Live URL: `https://noeryz.github.io/dashboard-flights/`

Release commits:

- `0c153d0` — verified dashboard integration.
- `e203256` — final release report and prose readiness documentation.
