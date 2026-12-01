# Dashboard Audit — Phase 4A

## Current application structure

- Entry point: [src/App.tsx](../../src/App.tsx)
- Navigation: [src/components/navigation/Navbar.tsx](../../src/components/navigation/Navbar.tsx)
- Filters: [src/components/navigation/Sidebar.tsx](../../src/components/navigation/Sidebar.tsx)
- Shared state: [src/store/useFlightStore.ts](../../src/store/useFlightStore.ts)
- Main data loading: [src/utils/dataLoader.ts](../../src/utils/dataLoader.ts) and [src/workers/dataLoader.worker.ts](../../src/workers/dataLoader.worker.ts)
- Dashboard panels are selected through `ActiveMenu` in [src/types/flight.ts](../../src/types/flight.ts).
- GitHub Pages base path is fixed at `/dashboard-flights/` in [vite.config.ts](../../vite.config.ts).

The dashboard currently renders a landing view, transition, and ten analytical destinations: overview, relationships, classification, route clustering, carrier, route, airport, factors, and methodology.

## Current data flow

1. `App.tsx` calls `loadAllFlightData()`.
2. `dataLoader.ts` starts `dataLoader.worker.ts`.
3. The worker downloads `public/data/data_dashboard_ontime_monthly.csv.gz` and `public/data/airports_coords.csv`.
4. The worker decompresses gzip, parses it with Papa Parse, builds airport coordinates, and posts 234.892 carrier-route-month rows back to the application.
5. Zustand stores the rows and active filters.
6. Panels derive filtered rows in the browser or use additional Web Workers.

The file is approximately 14,63 MB compressed. Decompression and parsing occur in a worker, but the resulting rows are held in memory and reused across panels. Dashboard loading also depends on successful `DecompressionStream` support.

## Existing relevant panels

### Route clustering

[src/components/dashboard/RouteClusteringPanel.tsx](../../src/components/dashboard/RouteClusteringPanel.tsx) recalculates carrier-route clustering in a browser worker. This implementation differs from the final OD methodology:

- unit is carrier-route-month aggregated to carrier-route;
- not an OD aggregation;
- no-year or period aggregation follows sidebar filters;
- old visual names and feature interpretation remain live code;
- user-selectable K currently includes 2–6.

It must be treated as obsolete for final OD presentation until intentionally replaced or clearly marked as legacy.

### Correlation

[src/components/dashboard/CorrelationRankingPanel.tsx](../../src/components/dashboard/CorrelationRankingPanel.tsx) supports Pearson, Spearman, Kendall, ranked tables, and scatter exploration. It operates on filtered dashboard rows and can be a source for interactive approved correlation views, but should not recalculate the verified Phase 3B coefficients independently unless missing handling and sampling match exactly.

### Temporal association

[src/components/dashboard/PanelCausalityPanel.tsx](../../src/components/dashboard/PanelCausalityPanel.tsx) calculates H1/H2 in a browser worker. It currently has a custom implementation and is not numerically certified against the Phase 3B full-panel reference.

Only H1 may enter future presentation as “approved with limitations”; H2 must be hidden or clearly marked “not robust.”

### Classification

[src/components/dashboard/ClassificationPanel.tsx](../../src/components/dashboard/ClassificationPanel.tsx) loads `public/data/classification_analysis.json`, based on a delta-zero Decision Tree. It is obsolete for final 15-point classification conclusions.

The embedded Flight Pattern panel also performs another browser classification implementation. Neither should be presented as the approved operational model.

## Performance and compatibility risks

- Loading all 234.892 rows before dashboard readiness may cause a long loading state.
- Multiple panels launch workers and recalculating large matrices can compete with browser rendering.
- FASE 4 should prefer compact static JSON/CSV artifact exports instead of shipping large analysis pkl or gzip pair datasets.
- GitHub Pages serves under `/dashboard-flights/`; every public asset URL must use `import.meta.env.BASE_URL`.
- GitHub Pages does not execute Python. All final metrics must be exported as browser-friendly JSON/CSV.
- Worker or fetch failures need an explicit UI state.
- Recharts and Leaflet already exist; no new chart library is necessary.
- The interface uses Tailwind utility classes and cockpit-style cards in [src/index.css](../../src/index.css).

## Existing artifact mismatch

The live `RouteClusteringPanel` and `classification_analysis.json` do not match final Phase 3B methodology:

1. Live clustering is carrier-route, not OD.
2. Live clustering has an old average-delay denominator.
3. Live classification uses delta zero, not 15 points.
4. Live classification is a benchmark artifact, not the Phase 3B refined main model.

No live panel should be replaced in 4A. Phase 4B may only replace these panels after explicit approval.
