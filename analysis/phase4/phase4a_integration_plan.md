# Integration Plan — Phase 4A

## Recommended page architecture

Add one approved analysis page under the existing navbar, recommended name: **“Hasil Analisis Terverifikasi”**.

Keep it as a dedicated read-only page so it does not overload the existing clustering, classification, or correlation menus. Alternatively, replace the existing Route Clustering view only after the data export is approved.

Recommended tabs:

1. **Ringkasan**
2. **Cluster Rute OD**
3. **Hubungan Variabel**
4. **Hubungan Temporal H1**
5. **Keterbatasan & Metodologi**

Classification is not included as an operational tab.

## Global page behavior

- Period filter: 2024–2025 only for Phase 3B main clustering.
- Route filter: not available initially for the fixed OD result.
- “Mode analisis” badge: clearly indicate that values are result artifacts, not browser-retrained models.
- All numbers include source and methodology disclosures.
- No causal language.
- No prediction or alarm badge.

## Clustering integration

### Metric cards

- Valid OD routes: 6.975.
- Number of clusters: 2.
- Overall Silhouette: 0,360312.
- 2024 silhouette: 0,348021.
- 2025 silhouette: 0,321916.

### Charts

- Cluster distribution: 5.426 routes (77,79%) vs 1.549 routes (22,21%).
- Profile comparison grouped bar for five features.
- OD silhouette distribution histogram or ranked distribution from `cluster_silhouette_detailed.csv`.
- Optional PCA scatter using `pca_clusters.png` or a future compact JSON export.
- Elbow/silhouette comparison from `clustering_metrics.csv`.
- One sensitivity card for four-feature clustering without Total Flights.

### Cluster 0

- Suggested label only after UI copy review: **Rute Sibuk dan Relatif Stabil**.
- Actual profile: mean 2.417 flights, 20,47% delay, 1,17% cancel, 70,20 minutes delayed-flight duration, 80,23% load factor.
- Basis: cluster profile detailed artifact.

### Cluster 1

- Suggested label: **Rute Sepi dengan Gangguan Lebih Sering**.
- Actual profile: mean 291 flights, 30,52% delay, 2,12% cancel, 95,07 minutes delayed-flight duration, 67,88% load factor.
- Mean silhouette is negative (-0,0629), so it needs a boundary warning.

### Methodology notes

- K-Means was assigned on log1p Total Flights, winsorized 1st/99th features, and StandardScaler.
- PCA is not the cluster assignment model.
- Cluster 1 has lower separation and negative mean silhouette.
- Annual models are stability evidence, not identical cluster assignments.

## Correlation integration

Recommended default pair ranking:

1. Scheduled flights ↔ cancellation rate.
2. Delay rate ↔ delayed-flight duration.
3. Load factor ↔ delay rate.
4. Load factor ↔ cancellation rate.
5. Scheduled flights ↔ delay rate.

Use only verified coefficients from `correlation_verified.csv`.

Each card/table should show:

- Pearson coefficient, CI95, p-value.
- Spearman coefficient, p-value.
- Kendall tau-b coefficient, p-value.
- Pair-specific N.
- Pairwise missing count.
- Kendall N=20.000 where sampled.
- “Korelasi bukan sebab-akibat” label.

Formula-related pair such as delay rate and delayed-flight duration should receive a prominent “relation is formula-adjacent” callout.

## H1 temporal integration

Display one card in the temporal tab:

- H1 odds ratio 1,0859.
- 95% CI 1,0415–1,1321.
- adjusted p-value 0,0001081.
- placebo p-value 0,3428.
- reference population 500 carrier-route entities, 11.000 rows.

Text must say:

“Pada subset referensi 500 rute, volume jadwal bulan sebelumnya berasosiasi secara temporal dengan delay rate bulan berikutnya. Hubungan ini belum dinyatakan sebagai dampak sebab-akibat.”

Do not show H2 as an approved result.

## Classification treatment

Do not add a new classification menu or prediction card.

At minimum:

- replace or suppress the live “operational prediction” copy if it implies a deployable model;
- add one small methodology warning stating the main model is not suitable;
- keep sensitivity Random Forest as an internal experiment, not public result;
- do not show accuracy as the primary success metric.

No user-facing 15-point operational alarm should be added in Phase 4B unless the model work is re-approved.

## UX details

- Reuse `cockpit-card-normal`, `cockpit-card-cyan`, slate backgrounds, cyan/violet/amber tokens.
- Use Recharts for static small chart exports.
- Use `ResponsiveContainer` with bounded heights.
- Place methodology/disclosures in collapsible sections.
- On mobile, card columns collapse to one.
- Do not place all cluster route-level rows on one page; paginate or search.
- Filters should not imply that fixed K=2 OD assignments recalculate for each filter.
- If a period filter is offered, it must fetch a genuinely separate 2024/2025 artifact, not relabel the 2024–2025 model.

## Phase 4B file candidates

Only create or modify after approval:

- `src/components/dashboard/VerifiedAnalysisPanel.tsx`
- `src/components/dashboard/RouteClusteringPanel.tsx`
- `src/components/dashboard/ClassificationPanel.tsx`
- `src/components/dashboard/RelationshipsPanel.tsx`
- `src/components/dashboard/CorrelationRankingPanel.tsx`
- `src/components/dashboard/PanelCausalityPanel.tsx`
- `src/components/navigation/Navbar.tsx`
- `src/App.tsx`
- `src/types/flight.ts`
- `public/data/` verified JSON exports
- `src/index.css` only for necessary chart/disclosure classes

## Phase 4A completion summary

### Dashboard condition

The dashboard has functioning navigation and data loading, but live clustering and classification do not match the final Phase 3B methodology. Route clustering is currently carrier-route rather than OD, and the classification artifact uses a delta-zero target.

### Recommended page

The recommended first implementation is a dedicated read-only **Hasil Analisis Terverifikasi** page with clustering, correlation, H1 temporal, and methodology tabs.

Classification should not be included as a primary prediction page.

### Phase 4A acceptance criteria

1. Dashboard structure, loader, navigation, and base path are documented.
2. Phase 3B artifacts are mapped to visualization fields.
3. Clustering plan uses 6.975 routes and fixed K=2 OD assignments.
4. Classification is documented as not suitable and sensitivity remains experimental.
5. Correlation uses the five verified pairs and pair-specific N.
6. H1 uses the 500-route subset caveat and excludes H2 from the main result.
7. No React/CSS/data/model change or deployment is performed.
8. Phase 4B file candidates and risks are documented.

### Stop condition

Phase 4A is complete as planning. Phase 4B must not begin until the user explicitly approves implementation.
