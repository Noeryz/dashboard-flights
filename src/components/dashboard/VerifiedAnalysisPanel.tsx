import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import {
  CHART_TOOLTIP_CONTENT_STYLE,
  CHART_TOOLTIP_ITEM_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
} from '../../utils/chartStyles';

type VerifiedTab = 'SUMMARY' | 'CLUSTERING' | 'CORRELATION' | 'TEMPORAL' | 'METHODS';

interface FeatureProfile {
  mean: number;
  median: number;
  std: number;
  q1: number;
  q3: number;
}

interface ClusterProfile {
  id: number;
  name: string;
  route_count: number;
  route_share: number;
  features: Record<'total_flights' | 'delay_rate' | 'cancel_rate' | 'average_delay_duration' | 'load_factor', FeatureProfile>;
  silhouette_mean: number;
  silhouette_median: number;
}

interface RouteAssignment {
  origin: string;
  destination: string;
  cluster: number;
  silhouette: number;
}

interface VerifiedResult {
  metadata: {
    title: string;
    source_period: string;
    fixed_model: boolean;
  };
  clustering: {
    method: string;
    unit: string;
    k: number;
    route_count: number;
    silhouette_overall: number;
    annual_silhouette: Record<string, number>;
    profiles: ClusterProfile[];
    k_evaluation: Array<{ k: number; inertia: number; silhouette: number; smallest_cluster: number; largest_cluster: number }>;
    sensitivity: Array<{ k: number; inertia: number; silhouette: number; smallest_cluster: number; largest_cluster: number }>;
    assignments: RouteAssignment[];
    limitations: string[];
  };
  correlation: {
    unit: string;
    period: string;
    rows: Array<{
      left: string;
      right: string;
      n: number;
      missing_pairwise: number;
      pearson: number;
      pearson_p_value: number;
      pearson_ci95: number[];
      spearman: number;
      spearman_p_value: number;
      kendall_tau_b: number;
      kendall_p_value: number;
      kendall_n: number;
    }>;
  };
  temporal_h1: {
    status: string;
    hypothesis: string;
    odds_ratio: number;
    confidence_interval: number[];
    adjusted_p_value: number;
    placebo_p_value: number;
    reference_rows: number;
    reference_entities: number;
    reference_period_count: number;
    full_panel_row_count: number;
    full_panel_entities: number;
    limitation: string;
  };
  temporal_h2: { status: string; reason: string };
  classification: {
    status: string;
    threshold_percentage_points: number;
    main: Array<{ model: string; precision: number; recall: number; f1: number; pr_auc: number; roc_auc: number }>;
    sensitivity: Array<{ model: string; precision: number; recall: number; f1: number; pr_auc: number; roc_auc: number }>;
    caveat: string;
  };
  causal: { status: string; message: string };
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; result: VerifiedResult }
  | { status: 'error'; message: string };

const numberFormat = (value: number, digits = 1): string =>
  value.toLocaleString('id-ID', { maximumFractionDigits: digits });

const pValueFormat = (value: number): string =>
  value < 0.001 ? '<0,001' : numberFormat(value, 3);

const pairLabel = (left: string, right: string): string => {
  const labels: Record<string, string> = {
    SCHEDULED_FLIGHTS: 'Penerbangan terjadwal',
    SEAT_LOAD_FACTOR: 'Keterisian kursi',
    DELAY_RATE: 'Delay rate',
    CANCEL_RATE: 'Cancel rate',
    DURATION_PER_DELAYED_FLIGHT: 'Durasi delay per penerbangan terlambat',
  };
  return `${labels[left] ?? left} ↔ ${labels[right] ?? right}`;
};

const SectionTitle: React.FC<{ eyebrow: string; title: string; detail: string }> = ({
  eyebrow,
  title,
  detail,
}) => (
  <header className="rounded-3xl cockpit-card-cyan p-6">
    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">{eyebrow}</p>
    <h2 className="mt-1 text-xl font-black text-white">{title}</h2>
    <p className="mt-2 max-w-3xl text-xs leading-relaxed text-slate-300">{detail}</p>
  </header>
);

const Disclosure: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <details className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
    <summary className="cursor-pointer text-xs font-bold text-cyan-200">{title}</summary>
    <div className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-300">{children}</div>
  </details>
);

const ProfileChart: React.FC<{
  title: string;
  profiles: ClusterProfile[];
  feature: 'total_flights' | 'delay_rate' | 'cancel_rate' | 'average_delay_duration' | 'load_factor';
  unit: string;
  digits?: number;
}> = ({ title, profiles, feature, unit, digits = 1 }) => {
  const data = profiles.map((cluster) => ({
    name: `Cluster ${cluster.id}`,
    mean: cluster.features[feature].mean,
  }));
  return (
    <article className="rounded-2xl cockpit-card-normal p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-white">{title}</p>
          <p className="mt-1 text-[10px] text-slate-400">Rata-rata per OD route · {unit}</p>
        </div>
      </div>
      <div className="mt-3 h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
            <YAxis stroke="#94a3b8" fontSize={10} />
            <Tooltip
              contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
              labelStyle={CHART_TOOLTIP_LABEL_STYLE}
              itemStyle={CHART_TOOLTIP_ITEM_STYLE}
              formatter={(value) => [`${numberFormat(Number(value), digits)} ${unit}`, 'Rata-rata']}
            />
            <Bar dataKey="mean" fill="#22d3ee" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {profiles.map((cluster) => (
          <p key={cluster.id} className="rounded-lg border border-slate-800 bg-slate-950/50 p-2 text-[10px] text-slate-300">
            Cluster {cluster.id}: <strong className="text-cyan-200">{numberFormat(cluster.features[feature].mean, digits)} {unit}</strong>
          </p>
        ))}
      </div>
    </article>
  );
};

export const VerifiedAnalysisPanel: React.FC = () => {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [activeTab, setActiveTab] = useState<VerifiedTab>('SUMMARY');
  const [routeSearch, setRouteSearch] = useState('');
  const [routePage, setRoutePage] = useState(0);
  const readyResult = loadState.status === 'ready' ? loadState.result : null;

  const silhouetteBins = useMemo(() => {
    if (!readyResult) return [];
    const bins = new Map<number, number>();
    readyResult.clustering.assignments.forEach((route) => {
      const bin = Math.round(route.silhouette * 10) / 10;
      bins.set(bin, (bins.get(bin) ?? 0) + 1);
    });
    return Array.from(bins.entries())
      .sort(([left], [right]) => left - right)
      .map(([bin, count]) => ({ silhouette: bin, routes: count }));
  }, [readyResult]);

  const filteredRoutes = useMemo(() => {
    if (!readyResult) return [];
    const query = routeSearch.trim().toUpperCase();
    if (!query) return readyResult.clustering.assignments;
    return readyResult.clustering.assignments.filter((route) =>
      `${route.origin}-${route.destination}`.includes(query),
    );
  }, [readyResult, routeSearch]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/verified_analysis.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Artefak verifikasi tidak tersedia (HTTP ${response.status}).`);
        return response.json() as Promise<VerifiedResult>;
      })
      .then((result) => setLoadState({ status: 'ready', result }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setLoadState({ status: 'error', message: error instanceof Error ? error.message : 'Gagal memuat hasil verifikasi.' });
      });
    return () => controller.abort();
  }, []);

  if (loadState.status === 'loading') {
    return (
      <section className="rounded-2xl border border-cyan-400/30 bg-slate-900/90 p-8 text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
        <p className="mt-4 text-sm text-slate-300">Memuat hasil analisis terverifikasi…</p>
      </section>
    );
  }

  if (loadState.status === 'error') {
    return (
      <section className="rounded-2xl border border-rose-400/40 bg-slate-900/90 p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-rose-200">
          <AlertTriangle className="h-5 w-5" /> Hasil analisis belum dapat dimuat
        </h2>
        <p className="mt-2 text-sm text-slate-300">{loadState.message}</p>
      </section>
    );
  }

  const { result } = loadState;
  const mainRandomForest = result.classification.main.find((model) => model.model === 'random_forest');
  const mainRandomForestRecall = mainRandomForest
    ? `${numberFormat(mainRandomForest.recall * 100, 2)}%`
    : 'yang tidak tersedia';
  const tabs: Array<{ id: VerifiedTab; label: string }> = [
    { id: 'SUMMARY', label: 'Ringkasan' },
    { id: 'CLUSTERING', label: 'Cluster Rute OD' },
    { id: 'CORRELATION', label: 'Hubungan Variabel' },
    { id: 'TEMPORAL', label: 'Temporal H1' },
    { id: 'METHODS', label: 'Metodologi' },
  ];

  const pageSize = 50;
  const pageCount = Math.max(1, Math.ceil(filteredRoutes.length / pageSize));
  const actualPage = Math.min(routePage, pageCount - 1);
  const visibleRoutes = filteredRoutes.slice(actualPage * pageSize, (actualPage + 1) * pageSize);

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="Analisis terverifikasi · model tetap"
        title="Hasil Analisis Terverifikasi"
        detail="Menampilkan artefak Phase 3/3B yang telah diperiksa. Cluster, korelasi, dan asosiasi temporal pada halaman ini tidak dihitung ulang dari filter browser."
      />

      <nav aria-label="Tab hasil analisis terverifikasi" className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            aria-pressed={activeTab === tab.id}
            className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
              activeTab === tab.id
                ? 'border-cyan-300/60 bg-cyan-400/15 text-cyan-200'
                : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'SUMMARY' && (
        <div className="space-y-5">
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-2xl cockpit-card-normal p-4">
              <p className="text-[10px] uppercase text-slate-400">OD route dianalisis</p>
              <p className="mt-1 font-mono text-2xl font-bold text-cyan-200">{numberFormat(result.clustering.route_count, 0)}</p>
              <p className="mt-1 text-[10px] text-slate-400">Model tetap 2024–2025</p>
            </article>
            <article className="rounded-2xl cockpit-card-normal p-4">
              <p className="text-[10px] uppercase text-slate-400">Jumlah cluster</p>
              <p className="mt-1 font-mono text-2xl font-bold text-cyan-200">K={result.clustering.k}</p>
              <p className="mt-1 text-[10px] text-slate-400">
                Silhouette {numberFormat(result.clustering.silhouette_overall, 4)}
              </p>
            </article>
            <article className="rounded-2xl cockpit-card-normal p-4">
              <p className="text-[10px] uppercase text-slate-400">Korelasi terverifikasi</p>
              <p className="mt-1 font-mono text-2xl font-bold text-violet-200">{result.correlation.rows.length}</p>
              <p className="mt-1 text-[10px] text-slate-400">Pearson · Spearman · Kendall</p>
            </article>
            <article className="rounded-2xl border border-amber-400/30 bg-amber-950/15 p-4">
              <p className="text-[10px] uppercase text-amber-300">Temporal H1</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-200">OR {numberFormat(result.temporal_h1.odds_ratio, 3)}</p>
              <p className="mt-1 text-[10px] text-slate-300">
                Hanya asosiasi, subset {numberFormat(result.temporal_h1.reference_entities, 0)} rute
              </p>
            </article>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            {result.clustering.profiles.map((cluster) => (
              <article key={cluster.id} className="rounded-2xl cockpit-card-normal p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-300">Cluster {cluster.id}</p>
                    <h3 className="mt-1 text-base font-bold text-white">{cluster.name}</h3>
                  </div>
                  <span className="rounded-lg border border-slate-700 px-2 py-1 font-mono text-xs text-slate-200">
                    {numberFormat(cluster.route_count, 0)} rute
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {numberFormat(cluster.route_share * 100, 1)}% dari {numberFormat(result.clustering.route_count, 0)} rute OD. Rata-rata penerbangan{' '}
                  {numberFormat(cluster.features.total_flights.mean, 0)}, delay rate{' '}
                  {numberFormat(cluster.features.delay_rate.mean, 1)}%, pembatalan{' '}
                  {numberFormat(cluster.features.cancel_rate.mean, 1)}%, durasi delay{' '}
                  {numberFormat(cluster.features.average_delay_duration.mean, 1)} menit, dan keterisian kursi{' '}
                  {numberFormat(cluster.features.load_factor.mean, 1)}%.
                </p>
              </article>
            ))}
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <Disclosure title="Status klasifikasi">
              <p><strong className="text-rose-200">Tidak layak untuk prediksi operasional.</strong>{' '}
                Random Forest utama memiliki recall {mainRandomForestRecall} setelah threshold validation pada analisis dengan minimum 50 penerbangan pada bulan t dan t+1.</p>
              <p>Sensitivity Random Forest memiliki F1 lebih baik tetapi tetap bertumpu pada rute bervolume rendah. Hasil ini tidak digunakan sebagai skor atau rekomendasi operasional.</p>
            </Disclosure>
            <Disclosure title="Batas temporal dan kausal">
              <p>H1 adalah asosiasi temporal pada subset referensi {numberFormat(result.temporal_h1.reference_entities, 0)} carrier-route, bukan bukti bahwa volume menyebabkan delay.</p>
              <p>H2 gagal placebo dan tidak menjadi kesimpulan utama. MAX 9/DiD tidak suitable untuk inferensi kausal.</p>
            </Disclosure>
          </section>
        </div>
      )}

      {activeTab === 'CLUSTERING' && (
        <div className="space-y-5">
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['OD route', numberFormat(result.clustering.route_count, 0)],
              ['Cluster', `K=${result.clustering.k}`],
              ['Silhouette', numberFormat(result.clustering.silhouette_overall, 3)],
              ['2024 / 2025', `${numberFormat(result.clustering.annual_silhouette['2024'], 3)} / ${numberFormat(result.clustering.annual_silhouette['2025'], 3)}`],
            ].map(([label, value]) => (
              <article key={label} className="rounded-2xl cockpit-card-normal p-4">
                <p className="text-[10px] uppercase text-slate-400">{label}</p>
                <p className="mt-1 font-mono text-xl font-bold text-cyan-200">{value}</p>
              </article>
            ))}
          </section>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <ProfileChart title="Total Flights" profiles={result.clustering.profiles} feature="total_flights" unit="penerbangan" digits={0} />
            <ProfileChart title="Delay Rate" profiles={result.clustering.profiles} feature="delay_rate" unit="%" />
            <ProfileChart title="Cancellation Rate" profiles={result.clustering.profiles} feature="cancel_rate" unit="%" />
            <ProfileChart title="Average Delay" profiles={result.clustering.profiles} feature="average_delay_duration" unit="menit" />
            <ProfileChart title="Load Factor" profiles={result.clustering.profiles} feature="load_factor" unit="%" />
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <article className="rounded-2xl cockpit-card-normal p-4">
              <h3 className="text-xs font-bold text-white">Distribusi rute per cluster</h3>
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={result.clustering.profiles.map((cluster) => ({
                      name: `Cluster ${cluster.id}`,
                      routes: cluster.route_count,
                    }))}
                    layout="vertical"
                    margin={{ top: 8, right: 20, bottom: 8, left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#94a3b8" fontSize={10} />
                    <YAxis type="category" dataKey="name" width={80} stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
                    <Bar dataKey="routes" fill="#22d3ee" radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="rounded-2xl cockpit-card-normal p-4">
              <h3 className="text-xs font-bold text-white">Silhouette per rentang nilai</h3>
              <p className="mt-1 text-[10px] text-slate-400">
                N = {numberFormat(result.clustering.route_count, 0)} OD route
              </p>
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={silhouetteBins} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="silhouette" stroke="#94a3b8" fontSize={9} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
                    <Bar dataKey="routes" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-[10px] text-amber-200">
                Cluster 1 memiliki Silhouette rata-rata {numberFormat(result.clustering.profiles.find((profile) => profile.id === 1)?.silhouette_mean ?? 0, 4)}; sebagian rute berada dekat batas cluster.
              </p>
            </article>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <article className="rounded-2xl cockpit-card-normal p-4">
              <h3 className="text-xs font-bold text-white">Elbow Curve</h3>
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.clustering.k_evaluation} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="k" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
                    <Line type="monotone" dataKey="inertia" stroke="#22d3ee" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>
            <article className="rounded-2xl cockpit-card-normal p-4">
              <h3 className="text-xs font-bold text-white">Silhouette K=2–6</h3>
              <div className="mt-3 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={result.clustering.k_evaluation} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="k" stroke="#94a3b8" fontSize={10} />
                    <YAxis domain={[0, 0.5]} stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
                    <Line type="monotone" dataKey="silhouette" stroke="#a78bfa" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          <Disclosure title="Sensitivitas tanpa Total Flights">
            <p>Model lima fitur memilih K=2 dengan Silhouette 0,360312.</p>
            <p>Model empat fitur tanpa Total Flights juga memberi Silhouette tertinggi pada K=2 sebesar 0,331409. Ini menunjukkan volume berkontribusi, tetapi tidak sepenuhnya menciptakan struktur lima fitur.</p>
          </Disclosure>

          <section className="rounded-2xl cockpit-card-normal p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-xs font-bold text-white">Daftar OD route terklaster</h3>
                <p className="mt-1 text-[10px] text-slate-400">Daftar tetap dari model 2024–2025; pencarian tidak mengubah cluster.</p>
              </div>
              <input
                type="search"
                value={routeSearch}
                onChange={(event) => {
                  setRouteSearch(event.target.value);
                  setRoutePage(0);
                }}
                placeholder="Cari asal-tujuan"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white sm:w-64"
              />
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Rute OD</th>
                    <th className="px-3 py-2">Cluster</th>
                    <th className="px-3 py-2">Silhouette</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRoutes.map((route) => (
                    <tr key={`${route.origin}-${route.destination}`} className="border-t border-slate-800 text-slate-300">
                      <td className="px-3 py-2 font-mono">{route.origin} → {route.destination}</td>
                      <td className="px-3 py-2">Cluster {route.cluster}</td>
                      <td className="px-3 py-2 font-mono">{numberFormat(route.silhouette, 3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
              <span>{filteredRoutes.length.toLocaleString('id-ID')} rute ditemukan</span>
              <div className="flex gap-2">
                <button type="button" disabled={actualPage === 0} onClick={() => setRoutePage(actualPage - 1)} className="rounded-lg border border-slate-700 px-3 py-1 disabled:opacity-40">Sebelumnya</button>
                <span className="py-1">{actualPage + 1}/{pageCount}</span>
                <button type="button" disabled={actualPage >= pageCount - 1} onClick={() => setRoutePage(actualPage + 1)} className="rounded-lg border border-slate-700 px-3 py-1 disabled:opacity-40">Berikutnya</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'CORRELATION' && (
        <div className="space-y-5">
          <SectionTitle
            eyebrow="Korelasi carrier-route-month"
            title="Hubungan antarvariabel"
            detail="Lima pasangan terverifikasi ditampilkan dari artefak Phase 3B. Koefisien menunjukkan asosiasi, bukan sebab-akibat."
          />
          <section className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/35">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400">
                <tr>
                  <th className="px-3 py-3">Pasangan</th>
                  <th className="px-3 py-3">Pearson · 95% CI</th>
                  <th className="px-3 py-3">Spearman</th>
                  <th className="px-3 py-3">Kendall tau-b</th>
                  <th className="px-3 py-3">N</th>
                </tr>
              </thead>
              <tbody>
                {result.correlation.rows.map((row) => (
                  <tr key={`${row.left}-${row.right}`} className="border-t border-slate-800 text-slate-300">
                    <th className="px-3 py-3 text-left">
                      <span className="text-white">{pairLabel(row.left, row.right)}</span>
                      <span className="block pt-1 text-[10px] font-normal text-slate-500">
                        Missing pairwise: {row.missing_pairwise.toLocaleString('id-ID')}
                      </span>
                    </th>
                    <td className="px-3 py-3">
                      <strong className="text-cyan-200">{numberFormat(row.pearson, 3)}</strong>
                      <span className="block text-[10px] text-slate-500">CI [{numberFormat(row.pearson_ci95[0], 3)}, {numberFormat(row.pearson_ci95[1], 3)}] · p {pValueFormat(row.pearson_p_value)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <strong className="text-violet-200">{numberFormat(row.spearman, 3)}</strong>
                      <span className="block text-[10px] text-slate-500">p {pValueFormat(row.spearman_p_value)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <strong className="text-amber-200">{numberFormat(row.kendall_tau_b, 3)}</strong>
                      <span className="block text-[10px] text-slate-500">p {pValueFormat(row.kendall_p_value)} · N {row.kendall_n.toLocaleString('id-ID')}</span>
                    </td>
                    <td className="px-3 py-3 font-mono">{row.n.toLocaleString('id-ID')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <Disclosure title="Cara membaca korelasi">
            <p>P-value tidak mengukur kekuatan hubungan. Nilai koefisien mendekati +1 atau -1 menunjukkan hubungan yang lebih kuat pada arah yang bersangkutan.</p>
            <p>Pasangan delay rate dan durasi delay dapat memuat hubungan yang berkaitan dengan rumus dan tidak boleh dibaca sebagai penyebab independen.</p>
          </Disclosure>
        </div>
      )}

      {activeTab === 'TEMPORAL' && (
        <div className="space-y-5">
          <SectionTitle
            eyebrow="Asosiasi temporal · bukan kausal"
            title="Hipotesis H1"
            detail={result.temporal_h1.hypothesis}
          />
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Odds ratio', numberFormat(result.temporal_h1.odds_ratio, 4)],
              ['95% CI', `${numberFormat(result.temporal_h1.confidence_interval[0], 4)}–${numberFormat(result.temporal_h1.confidence_interval[1], 4)}`],
              ['P BH-adjusted', pValueFormat(result.temporal_h1.adjusted_p_value)],
              ['P placebo', pValueFormat(result.temporal_h1.placebo_p_value)],
            ].map(([label, value]) => (
              <article key={label} className="rounded-2xl cockpit-card-normal p-4">
                <p className="text-[10px] uppercase text-slate-400">{label}</p>
                <p className="mt-1 font-mono text-xl font-bold text-cyan-200">{value}</p>
              </article>
            ))}
          </section>
          <article className="rounded-2xl border border-amber-400/30 bg-amber-950/15 p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <h3 className="text-sm font-bold text-amber-100">Batas validasi subset</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Hasil reference menggunakan {result.temporal_h1.reference_rows.toLocaleString('id-ID')} observasi, {result.temporal_h1.reference_entities.toLocaleString('id-ID')} carrier-route, dan {result.temporal_h1.reference_period_count} tahun-bulan. Placebo lolos pada subset ini, tetapi implementasi full panel dan perbandingan numerik dengan worker browser belum terverifikasi.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  H2 ({result.temporal_h2.status}) dengan alasan: {result.temporal_h2.reason}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {activeTab === 'METHODS' && (
        <div className="space-y-4">
          <Disclosure title="Clustering OD">
            <p>Unit: pasangan Origin–Destination `ORIGIN + DEST`; arah rute dipertahankan.</p>
            <p>Periode: Januari 2024–Desember 2025. Lima fitur: total flights, delay rate, cancel rate, average delay duration pada penerbangan terlambat, dan load factor.</p>
            <p>Pemrosesan: log1p pada Total Flights, winsor 1–99, StandardScaler. PCA hanya untuk visualisasi.</p>
          </Disclosure>
          <Disclosure title="Klasifikasi">
            <p>Model klasifikasi tidak ditampilkan sebagai prediksi operasional. Target 15 poin persentase, unit carrier-route-month, dan filter 50 penerbangan terjadwal bukan hasil yang siap digunakan.</p>
            <p>Random Forest utama tidak suitable. Sensitivity Random Forest needs improvement. Decision Tree tidak suitable.</p>
          </Disclosure>
          <Disclosure title="Korelasi">
            <p>Pearson mengukur hubungan linear, Spearman mengukur monotonic relationship, dan Kendall tau-b membandingkan pasangan searah dan berlawanan dengan tie.</p>
            <p>Hasil tetap carrier-route-month dan tidak mengendalikan faktor lain. Korelasi tidak berarti sebab-akibat.</p>
          </Disclosure>
          <Disclosure title="Temporal H1 dan H2">
            <p>H1 memenuhi placeholder asosiasi pada subset {numberFormat(result.temporal_h1.reference_entities, 0)} carrier-route dan placebo tidak signifikan pada placebo tersebut.</p>
            <p>H2 gagal placebo dan tidak robust. Hasil tidak boleh disajikan sebagai estimasi dampak.</p>
          </Disclosure>
          <Disclosure title="Causal MAX 9/DiD">
            <p>{result.causal.message} Tidak ada treatment terverifikasi per penerbangan, periode pra memadai, atau comparison group yang cukup defensible.</p>
          </Disclosure>
        </div>
      )}
    </div>
  );
};
