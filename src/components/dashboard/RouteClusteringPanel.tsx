import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Group, Info } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFlightStore } from '../../store/useFlightStore';
import { CHART_TOOLTIP_CONTENT_STYLE, CHART_TOOLTIP_ITEM_STYLE, CHART_TOOLTIP_LABEL_STYLE } from '../../utils/chartStyles';
import {
  buildRouteClusteringInput,
  ROUTE_CLUSTER_FEATURES,
  type RouteCluster,
  type RouteClusterFeatureKey,
  type RouteClusterResult,
  type RouteClusteringWorkerResponse,
} from '../../utils/routeClustering';

type PanelState =
  | { status: 'loading'; message: string; signature: string }
  | { status: 'ready'; result: RouteClusterResult; signature: string }
  | { status: 'error'; message: string; signature: string };

const CLUSTER_COLORS = ['#22d3ee', '#f97316', '#a78bfa', '#f43f5e', '#34d399', '#facc15'];
const PAGE_SIZE = 50;

const numberFormat = (value: number, digits = 1): string =>
  value.toLocaleString('id-ID', { maximumFractionDigits: digits });

const displayFilter = (value: string, allLabel: string): string =>
  value === 'ALL' ? allLabel : value;

const levelColor = (level: string): string => {
  if (level === 'Tinggi') return 'text-amber-200';
  if (level === 'Rendah') return 'text-cyan-200';
  return 'text-slate-300';
};

const FEATURE_LEVEL_LABELS: Record<
  RouteClusterFeatureKey,
  Record<RouteCluster['levels'][RouteClusterFeatureKey], string>
> = {
  total_flights: { Tinggi: 'Lebih sibuk', Sedang: 'Aktivitas sedang', Rendah: 'Lebih sepi' },
  delay_rate: { Tinggi: 'Lebih sering terlambat', Sedang: 'Mirip kelompok lain', Rendah: 'Lebih jarang terlambat' },
  cancel_rate: { Tinggi: 'Pembatalan lebih sering', Sedang: 'Mirip kelompok lain', Rendah: 'Pembatalan lebih jarang' },
  average_arrival_delay: { Tinggi: 'Delay lebih lama', Sedang: 'Durasi sedang', Rendah: 'Delay lebih singkat' },
  seat_load_factor: { Tinggi: 'Kursi lebih penuh', Sedang: 'Keterisian sedang', Rendah: 'Kursi lebih kosong' },
};

const formatFeatureValue = (key: RouteClusterFeatureKey, value: number): string => {
  if (key === 'total_flights') return `${numberFormat(value, 0)} penerbangan`;
  if (key === 'average_arrival_delay') return `${numberFormat(value, 1)} menit`;
  return `${numberFormat(value, 1)}%`;
};

const formatZScore = (value: number): string => {
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return `${rounded > 0 ? '+' : ''}${rounded.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const StatCard: React.FC<{ label: string; value: string; detail: string }> = ({ label, value, detail }) => (
  <article className="rounded-2xl cockpit-card-normal p-4">
    <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-1 font-mono text-2xl font-bold text-cyan-200">{value}</p>
    <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{detail}</p>
  </article>
);

export const RouteClusteringPanel: React.FC = () => {
  const rawRows = useFlightStore((store) => store.rawRows);
  const year = useFlightStore((store) => store.filters.year);
  const month = useFlightStore((store) => store.filters.month);
  const carrier = useFlightStore((store) => store.filters.carrier);
  const [state, setState] = useState<PanelState>({
    status: 'loading',
    message: 'Menyiapkan data untuk clustering…',
    signature: '',
  });
  const [displayK, setDisplayK] = useState(6);
  const [selectedClusterId, setSelectedClusterId] = useState(0);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberPage, setMemberPage] = useState(0);
  const requestId = useRef(0);

  const prepared = useMemo(() => {
    try {
      return {
        input: buildRouteClusteringInput(rawRows, { year, month, carrier }),
        error: null,
      };
    } catch (error) {
      return {
        input: null,
        error: error instanceof Error ? error.message : 'Data rute tidak dapat disiapkan.',
      };
    }
  }, [rawRows, year, month, carrier]);
  const filterSignature = `${year}|${month}|${carrier}`;

  useEffect(() => {
    if (prepared.error || !prepared.input) return undefined;

    const worker = new Worker(new URL('../../workers/routeClustering.worker.ts', import.meta.url), {
      type: 'module',
    });
    const currentRequestId = requestId.current + 1;
    requestId.current = currentRequestId;

    worker.addEventListener('message', (event: MessageEvent<RouteClusteringWorkerResponse>) => {
      const response = event.data;
      if (response.requestId !== currentRequestId) return;
      if (response.type === 'progress') {
        setState({ status: 'loading', message: response.stage, signature: filterSignature });
      } else if (response.type === 'result') {
        setState({ status: 'ready', result: response.result, signature: filterSignature });
      } else {
        setState({ status: 'error', message: response.message, signature: filterSignature });
      }
    });
    worker.addEventListener('error', (event) => {
      setState({
        status: 'error',
        message: `Worker clustering gagal: ${event.message}`,
        signature: filterSignature,
      });
    });

    const features = prepared.input.features.slice();
    worker.postMessage({
      type: 'analyze',
      requestId: currentRequestId,
      features: features.buffer,
      metadata: prepared.input.metadata,
      excludedRoutes: prepared.input.excludedRoutes,
    }, [features.buffer]);
    return () => worker.terminate();
  }, [filterSignature, prepared]);

  const currentState = state.signature === filterSignature;
  const result = currentState && state.status === 'ready' ? state.result : null;
  const activeSolution = result?.solutions.find((solution) => solution.k === displayK)
    ?? result?.solutions[result.solutions.length - 1]
    ?? null;
  const activeK = activeSolution?.k ?? result?.recommendedK ?? 0;
  const activeClusters = activeSolution?.clusters ?? [];
  const activeSilhouette = result?.kEvaluation.find((item) => item.k === activeK)?.silhouette ?? 0;
  const selectedCluster = activeClusters.find((cluster) => cluster.id === selectedClusterId)
    ?? activeClusters[0]
    ?? null;
  const filteredMembers = useMemo(() => {
    if (!selectedCluster) return [];
    const query = memberSearch.trim().toUpperCase();
    return query
      ? selectedCluster.members.filter((member) =>
        `${member.carrier} ${member.origin} ${member.destination}`.toUpperCase().includes(query),
      )
      : selectedCluster.members;
  }, [selectedCluster, memberSearch]);
  const actualMemberPage = Math.min(
    memberPage,
    Math.max(0, Math.ceil(filteredMembers.length / PAGE_SIZE) - 1),
  );
  const visibleMembers = filteredMembers.slice(actualMemberPage * PAGE_SIZE, (actualMemberPage + 1) * PAGE_SIZE);

  const filterSummary = [
    `Tahun: ${displayFilter(year, 'semua')}`,
    `Bulan: ${displayFilter(month, 'semua')}`,
    `Maskapai: ${displayFilter(carrier, 'semua')}`,
  ].join(' · ');

  if (prepared.error || (currentState && state.status === 'error')) {
    return (
      <section className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-6">
        <h2 className="flex items-center gap-2 font-bold text-amber-200">
          <AlertCircle className="h-5 w-5" /> Analisis clustering belum dapat dijalankan
        </h2>
        <p className="mt-2 text-sm text-slate-300">{prepared.error ?? (state.status === 'error' ? state.message : '')}</p>
      </section>
    );
  }

  if (!result || result.status === 'insufficient' || !activeSolution) {
    return (
      <section className="rounded-2xl border border-cyan-400/30 bg-slate-900/90 p-8 text-center">
        {state.status === 'loading' && (
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
        )}
        <h2 className="mt-4 text-sm font-bold text-white">
          {result?.status === 'insufficient' ? 'Rute belum cukup untuk dianalisis' : 'Menyiapkan analisis rute'}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {result?.message ?? (currentState && state.status === 'loading' ? state.message : 'Menghitung ulang untuk filter terpilih…')}
        </p>
        <p className="mt-2 text-xs text-slate-400">{filterSummary}</p>
        {result && result.excludedRoutes > 0 && (
          <p className="mt-2 text-xs text-slate-400">
            {numberFormat(result.excludedRoutes, 0)} rute dikeluarkan karena variabel yang diperlukan tidak lengkap atau tidak valid.
          </p>
        )}
      </section>
    );
  }

  const clippedTotal = result.outliersClipped.reduce((total, count) => total + count, 0);

  return (
    <div className="space-y-6">
      <header className="rounded-3xl cockpit-card-cyan p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-cyan-400/40 bg-cyan-500/15 p-3 text-cyan-300">
            <Group className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Pengelompokan Rute Penerbangan</h2>
            <p className="mt-1 text-xs text-slate-300">
              Cluster dihitung ulang mengikuti filter tahun, bulan, dan maskapai pada panel samping.
            </p>
            <p className="mt-1 text-[10px] text-cyan-100/80">{filterSummary}</p>
          </div>
        </div>
      </header>

      <aside className="rounded-2xl border border-amber-400/30 bg-amber-950/15 p-4 text-xs leading-relaxed text-amber-100">
        <strong>Panel legacy.</strong> Hasil ini dihitung ulang pada unit carrier–rute dan tidak merupakan hasil K-Means OD final Phase 3B. Gunakan menu <strong>Hasil Terverifikasi</strong> untuk melihat model OD tetap.
      </aside>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Rute dianalisis" value={numberFormat(result.routeCount, 0)} detail="Pasangan maskapai dan rute dengan lima variabel lengkap" />
        <StatCard label="Rute dikeluarkan" value={numberFormat(result.excludedRoutes, 0)} detail="Data fitur tidak lengkap atau tidak valid" />
        <StatCard label="Jumlah kelompok ditampilkan" value={`K = ${activeK}`} detail="Semua kelompok pada jumlah ini ditampilkan" />
        <StatCard label="Silhouette untuk pilihan ini" value={activeSilhouette.toFixed(3)} detail={`Saran Silhouette: K = ${result.recommendedK}; Anda tetap bisa memilih K lain`} />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl cockpit-card-normal p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Bandingkan jumlah kelompok</h3>
              <p className="mt-1 text-xs text-slate-400">Silhouette memberi saran, tetapi Anda bisa melihat semua kelompok untuk K yang dipilih.</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300" htmlFor="route-clustering-k-select">
              Jumlah kelompok
              <select id="route-clustering-k-select" value={activeK}
                onChange={(event) => {
                  setDisplayK(Number(event.target.value));
                  setSelectedClusterId(0);
                  setMemberPage(0);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
                {result.solutions.map((solution) => (
                  <option key={solution.k} value={solution.k}>K = {solution.k} · {solution.k} kelompok</option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Inertia membantu melihat kapan penurunan mulai melandai. Silhouette yang lebih tinggi menandakan kelompok lebih terpisah.
          </p>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div className="h-56">
              <p className="mb-1 text-center text-[10px] font-semibold text-slate-300">Elbow · Inertia</p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.kEvaluation} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="k" stroke="#94a3b8" fontSize={9} tickFormatter={(value) => `K=${value}`} />
                  <YAxis stroke="#94a3b8" fontSize={9} tickFormatter={(value) => numberFormat(Number(value), 0)} />
                  <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
                  <Line type="monotone" dataKey="inertia" name="Inertia" stroke="#a78bfa" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="h-56">
              <p className="mb-1 text-center text-[10px] font-semibold text-slate-300">Silhouette Score</p>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.kEvaluation} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="k" stroke="#94a3b8" fontSize={9} tickFormatter={(value) => `K=${value}`} />
                  <YAxis domain={[-1, 1]} stroke="#94a3b8" fontSize={9} tickFormatter={(value) => Number(value).toFixed(1)} />
                  <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE} itemStyle={CHART_TOOLTIP_ITEM_STYLE} />
                  <Line type="monotone" dataKey="silhouette" name="Silhouette Score" stroke="#22d3ee" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-slate-400">
            Silhouette dihitung dari sampel tetap hingga 1.000 rute; inertia memakai semua rute pada filter terpilih.
          </p>
        </article>

        <article className="rounded-2xl cockpit-card-normal p-5">
          <h3 className="text-sm font-bold text-white">Ringkasan lima variabel</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[10px]">
              <thead className="text-slate-400">
                <tr><th className="px-2 py-2">Variabel</th><th className="px-2 py-2">Rata-rata</th><th className="px-2 py-2">Median</th><th className="px-2 py-2">Q1–Q3</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-slate-200">
                {result.featureSummaries.map((summary) => (
                  <tr key={summary.key}>
                    <th className="px-2 py-2 font-medium">{summary.label}</th>
                    <td className="px-2 py-2 font-mono">{formatFeatureValue(summary.key, summary.mean)}</td>
                    <td className="px-2 py-2 font-mono">{formatFeatureValue(summary.key, summary.median)}</td>
                    <td className="px-2 py-2 font-mono">{numberFormat(summary.q1)}–{numberFormat(summary.q3)}{summary.unit === '%' ? '%' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[10px] text-slate-400">
            {numberFormat(clippedTotal, 0)} nilai fitur dibatasi pada persentil 1–99 untuk mengurangi pengaruh nilai ekstrem saat pembentukan cluster.
          </p>
        </article>
      </section>

      <section className="rounded-2xl cockpit-card-normal p-5">
        <h3 className="text-sm font-bold text-white">Ringkasan z-score yang dipakai K-means</h3>
        <p className="mt-1 text-xs text-slate-400">
          Menunjukkan sebaran nilai setelah distandardisasi untuk semua rute pada filter ini. Rata-rata tiap variabel seharusnya mendekati 0.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[10px]">
            <thead className="text-slate-400">
              <tr>
                <th className="px-2 py-2">Variabel</th>
                <th className="px-2 py-2">Rata-rata z-score</th>
                <th className="px-2 py-2">Rentang aktual</th>
                <th className="px-2 py-2">Dalam ±1</th>
                <th className="px-2 py-2">Dalam ±2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {result.zScoreSummaries.map((summary) => (
                <tr key={summary.key}>
                  <th className="px-2 py-2 font-medium">{summary.label}</th>
                  <td className="px-2 py-2 font-mono">{formatZScore(summary.mean)}</td>
                  <td className="px-2 py-2 font-mono">{formatZScore(summary.minimum)} – {formatZScore(summary.maximum)}</td>
                  <td className="px-2 py-2 font-mono">{numberFormat(summary.withinOneSigmaPercent)}%</td>
                  <td className="px-2 py-2 font-mono">{numberFormat(summary.withinTwoSigmaPercent)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
          “Dalam ±1” dan “Dalam ±2” adalah persentase rute dengan z-score antara −1 hingga +1, dan −2 hingga +2. Rentang menunjukkan nilai terendah hingga tertinggi pada data yang dipakai.
        </p>
      </section>

      <section className="rounded-2xl cockpit-card-normal p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Peta sebaran cluster K-means</h3>
            <p className="mt-1 text-xs text-slate-400">Titik menunjukkan carrier–route; warna dan legenda mengacu pada nomor cluster.</p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-[10px] text-slate-300">
            PCA · {numberFormat(activeSolution.points.length, 0)} dari {numberFormat(result.routeCount, 0)} rute
          </span>
        </div>
        <div className="route-clustering-scatter-chart mt-3 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 24, bottom: 30, left: 18 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="x" type="number" name="Komponen utama 1" stroke="#94a3b8" fontSize={10}
                tickFormatter={(value) => numberFormat(Number(value), 1)}
                label={{ value: `Komponen utama 1 (${numberFormat(result.varianceExplained[0] * 100)}% variasi)`, position: 'insideBottom', offset: -18, fill: '#94a3b8', fontSize: 10 }} />
              <YAxis dataKey="y" type="number" name="Komponen utama 2" stroke="#94a3b8" fontSize={10}
                tickFormatter={(value) => numberFormat(Number(value), 1)}
                label={{ value: `Komponen utama 2 (${numberFormat(result.varianceExplained[1] * 100)}% variasi)`, angle: -90, position: 'insideLeft', fill: '#94a3b8', fontSize: 10 }} />
              <Tooltip contentStyle={CHART_TOOLTIP_CONTENT_STYLE} labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                formatter={(value, name) => [numberFormat(Number(value), 2), name === 'x' ? 'Komponen utama 1' : 'Komponen utama 2']}
                labelFormatter={(_, payload) => {
                  const point = payload?.[0]?.payload as { carrier?: string; origin?: string; destination?: string } | undefined;
                  return point?.carrier ? `${point.carrier} · ${point.origin} → ${point.destination}` : 'Pusat cluster';
                }} />
              {activeClusters.map((cluster) => (
                <Scatter key={cluster.id} name={`Cluster ${cluster.id + 1}`}
                  data={activeSolution.points.filter((point) => point.cluster === cluster.id)}
                  fill={CLUSTER_COLORS[cluster.id % CLUSTER_COLORS.length]} fillOpacity={0.55} isAnimationActive={false} />
              ))}
              <Scatter name="Pusat cluster" data={activeSolution.centroids} shape="cross" fill="#ffffff" stroke="#ffffff" strokeWidth={2} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-slate-300">
          {activeClusters.map((cluster) => (
            <span key={cluster.id} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CLUSTER_COLORS[cluster.id % CLUSTER_COLORS.length] }} />
              Cluster {cluster.id + 1}
            </span>
          ))}
          <span className="flex items-center gap-1.5"><span className="text-base font-bold text-white">×</span>Pusat cluster</span>
        </div>
        <p className="mt-2 rounded-lg border border-slate-800 bg-slate-950/50 p-3 text-[10px] leading-relaxed text-slate-400">
          PCA hanya memproyeksikan data ke dua sumbu agar dapat dilihat; K-means tetap memakai kelima variabel yang distandardisasi.
          Dua sumbu menjelaskan {numberFormat((result.varianceExplained[0] + result.varianceExplained[1]) * 100)}% variasi data.
          Tanda × menunjukkan pusat cluster.
        </p>
      </section>

      <section className="rounded-2xl cockpit-card-normal p-5">
        <h3 className="text-sm font-bold text-white">Kelompok rute yang terbentuk</h3>
        <p className="mt-1 text-xs text-slate-400">
          Nama merangkum pola utama. Perbandingan seperti “lebih sibuk” atau “lebih sering terlambat” mengacu pada kelompok lain dengan filter yang sama.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {activeClusters.map((cluster) => (
            <article key={cluster.id} className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-violet-300">Cluster {cluster.id + 1}</p>
                  <h3 className="mt-1 text-base font-bold text-white">{cluster.name}</h3>
                </div>
                <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-mono text-xs font-bold text-cyan-200">
                  {numberFormat(cluster.memberCount, 0)} rute
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">{cluster.interpretation}</p>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                {ROUTE_CLUSTER_FEATURES.map((feature) => (
                  <div key={feature.key}>
                    <dt className="text-[10px] text-slate-400">{feature.label}</dt>
                    <dd className="mt-1 text-xs font-semibold">
                      <span className={levelColor(cluster.levels[feature.key])}>
                        {FEATURE_LEVEL_LABELS[feature.key][cluster.levels[feature.key]]}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] font-normal text-slate-300">
                        {formatFeatureValue(feature.key, cluster.profile[feature.key])}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl cockpit-card-normal p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Daftar rute dalam kelompok</h3>
            <p className="mt-1 text-xs text-slate-400">{numberFormat(filteredMembers.length, 0)} rute dalam cluster terpilih.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="route-cluster-select">Pilih kelompok rute</label>
            <select id="route-cluster-select" value={selectedCluster?.id ?? 0}
              onChange={(event) => {
                setSelectedClusterId(Number(event.target.value));
                setMemberPage(0);
              }}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200">
              {activeClusters.map((cluster) => (
                <option key={cluster.id} value={cluster.id}>Cluster {cluster.id + 1} · {cluster.name} · {numberFormat(cluster.memberCount, 0)} rute</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="route-cluster-search">Cari maskapai atau bandara</label>
            <input id="route-cluster-search" value={memberSearch} onChange={(event) => {
              setMemberSearch(event.target.value);
              setMemberPage(0);
            }}
              placeholder="Cari maskapai / bandara"
              className="w-48 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500" />
          </div>
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="bg-slate-900 text-slate-300">
              <tr><th className="px-3 py-2">Kode maskapai</th><th className="px-3 py-2">Rute</th><th className="px-3 py-2">Jumlah penerbangan</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {visibleMembers.map((member) => (
                <tr key={`${member.carrier}-${member.origin}-${member.destination}`}>
                  <td className="px-3 py-2 font-mono">{member.carrier}</td>
                  <td className="px-3 py-2">{member.origin} → {member.destination}</td>
                  <td className="px-3 py-2 font-mono">{numberFormat(member.total_flights, 0)}</td>
                </tr>
              ))}
              {!visibleMembers.length && <tr><td colSpan={3} className="px-3 py-6 text-center text-slate-400">Tidak ada rute yang cocok dengan pencarian.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400">
          <span>Halaman {actualMemberPage + 1} dari {Math.max(1, Math.ceil(filteredMembers.length / PAGE_SIZE))}</span>
          <div className="flex gap-2">
            <button type="button" disabled={actualMemberPage === 0} onClick={() => setMemberPage((page) => Math.max(0, page - 1))}
              className="rounded border border-slate-700 px-3 py-1.5 disabled:opacity-40">Sebelumnya</button>
            <button type="button" disabled={(actualMemberPage + 1) * PAGE_SIZE >= filteredMembers.length}
              onClick={() => setMemberPage((page) => page + 1)}
              className="rounded border border-slate-700 px-3 py-1.5 disabled:opacity-40">Berikutnya</button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-cyan-400/20 bg-cyan-950/10 p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-cyan-100"><Info className="h-4 w-4" /> Cara membaca hasil</h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Pengelompokan memakai jumlah penerbangan, kedatangan terlambat, pembatalan, rata-rata keterlambatan saat tiba,
          dan keterisian kursi dari T-100.
          Nilai ekstrem dibatasi pada persentil 1 dan 99, lalu semua fitur distandardisasi sebelum K-means.
          Nama dan gambaran kelompok menunjukkan pola pada data, bukan penyebab keterlambatan atau peringkat mutu maskapai.
        </p>
      </section>
    </div>
  );
};
