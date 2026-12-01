# Visualization Specification — Phase 4A

## Global design

- Keep existing `cockpit-card-normal` visual hierarchy.
- Use cyan for stable/selected, violet for analysis, amber for caveats, rose for unavailable or unsuitable.
- Put methodology at card bottom or in a disclosure.
- Desktop: three-column cards; tablet: two; mobile: one.
- Chart heights: 220–280 px for cards and 320–420 px for analytical panels.
- Tooltips must show units and N.

## Cluster 1 — main page

### A. Cluster distribution

- Chart: horizontal bar or donut.
- Cluster 0: 5.426.
- Cluster 1: 1.549.
- Label share in percent.
- Tooltip includes route count and Silhouette mean.

### B. Cluster profile

- Chart: grouped rows or radar.
- Five metrics:
  - Total Flights
  - Delay Rate
  - Cancellation Rate
  - Average Delay Duration
  - Load Factor
- Do not normalize values invisibly: display actual units.
- Because raw scales differ, use separate units or small multiples rather than one mixed axis.

### C. Silhouette

- Histogram of 6.975 route Silhouette values.
- Red reference line at zero.
- Side card: overall 0,360312; Cluster 0 0,4811; Cluster 1 -0,0629.
- Text: “Sebagian rute pada Cluster 1 berada dekat batas kelompok.”

### D. Stability

- Two cards 2024 and 2025.
- 2024 silhouette 0,348021.
- 2025 silhouette 0,321916.
- No direct cluster assignment claims yet.

## Correlation page

### Ranking table

Columns:

- Pair
- Method
- Coefficient
- 95% CI for Pearson
- p-value
- N
- Missing pairwise
- Interpretation

Default visible:

- five verified pairs.
- Kendall N=20.000.

### Scatter visual

- Optional only for one pair at a time.
- use deterministic 1.200-point sampling if rebuilt interactively.
- no default pair with formula relationship? It can be available with “formula-adjacent” label.

## Temporal H1 page

- One “Ringkasan asosiasi temporal” card.
- Odds ratio as 1,0859 and CI.
- BH-adjusted p 0,0001081.
- Placebo p 0,3428.
- “11.000 observasi; 500 carrier-route; 22 tahun-bulan” in [temporal_full_validation.json].
- Method footnote: logit fixed-effect; carrier-route clustered; H1/H2 BH correction.
- One red/amber limitation banner: no H2 result and no full-worker certification.

## Classification treatment

No primary visualization in user-facing dashboard.

If retained as methodology page, show only:

- status “Belum layak”.
- main Random Forest F1 and recall.
- low-volume sensitivity warning.
- link/button to details only for the analyst mode.
- no green “approved” icon.

## Tooltips

All tooltips must include:

- exact value
- unit
- sample size/N if relevant
- period
- “Associative/Descriptive” label where applicable

## Accessibility

- Do not use color alone for cluster labels.
- Provide text alternatives for every chart.
- Use table representation for every metric chart.
- Maintain keyboard-accessible disclosure components.
- Keep contrast consistent with existing slate/cyan palette.
