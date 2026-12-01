import { useEffect, useState } from 'react';
import { AlertCircle, BrainCircuit, GitCompareArrows } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_TOOLTIP_CONTENT_STYLE, CHART_TOOLTIP_ITEM_STYLE, CHART_TOOLTIP_LABEL_STYLE } from '../../utils/chartStyles';

interface ClassificationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}

interface FeatureImportance {
  key: string;
  label: string;
  source: string;
  transform: string;
  value: number;
}

interface DecisionTreeNodeData {
  id: number;
  samples: number;
  class_counts: Record<string, number>;
  predicted_class: number;
  impurity: number;
  feature_key?: string;
  threshold?: number;
  left: DecisionTreeNodeData | null;
  right: DecisionTreeNodeData | null;
}

interface ClassificationArtifact {
  model: {
    algorithm: string;
    criterion: string;
    max_depth: number;
    min_samples_leaf: number;
  };
  target: {
    positive_class: number;
    positive_label: string;
    negative_class: number;
    negative_label: string;
    definition: string;
  };
  data: {
    source: string;
    source_rows: number;
    duplicate_route_month_keys: number;
    consecutive_pairs: number;
    usable_observations: number;
    excluded_incomplete_pairs: number;
    missing_source_values: Record<string, number>;
    train: { periods: string[]; sample_size: number; class_counts: Record<string, number> };
    test: { periods: string[]; sample_size: number; class_counts: Record<string, number> };
  };
  features: FeatureImportance[];
  decision_tree: DecisionTreeNodeData;
  evaluation: {
    train: ClassificationMetrics;
    test: ClassificationMetrics;
    baseline: { class: number; label: string; accuracy_test: number };
    confusion_matrix: { labels: number[]; matrix: number[][] };
  };
}

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; result: ClassificationArtifact }
  | { status: 'error'; message: string };

const numberFormat = (value: number): string => value.toLocaleString('id-ID');
const percentFormat = (value: number): string => `${(value * 100).toFixed(1)}%`;

const StatCard: React.FC<{ label: string; value: string; detail?: string }> = ({
  label,
  value,
  detail,
}) => (
  <article className="rounded-2xl cockpit-card-normal p-4">
    <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-1 font-mono text-2xl font-bold text-cyan-200">{value}</p>
    {detail && <p className="mt-1 text-[10px] leading-relaxed text-slate-400">{detail}</p>}
  </article>
);

const MetricComparison: React.FC<{ train: ClassificationMetrics; test: ClassificationMetrics }> = ({
  train,
  test,
}) => (
  <div className="overflow-x-auto rounded-xl border border-slate-800">
    <table className="w-full min-w-[420px] text-left text-xs">
      <thead className="bg-slate-900 text-slate-300">
        <tr>
          <th className="px-3 py-2">Metrik</th>
          <th className="px-3 py-2">Training</th>
          <th className="px-3 py-2">Testing</th>
          <th className="px-3 py-2">Selisih train − test</th>
        </tr>
      </thead>
      <tbody>
        {([
          ['Ketepatan keseluruhan', train.accuracy, test.accuracy],
          ['Ketepatan prediksi Naik', train.precision, test.precision],
          ['Kenaikan yang berhasil ditemukan', train.recall, test.recall],
          ['Keseimbangan precision dan recall', train.f1, test.f1],
        ] as const).map(([label, trainValue, testValue]) => (
          <tr key={label} className="border-t border-slate-800 text-slate-200">
            <th className="px-3 py-2 font-medium">{label}</th>
            <td className="px-3 py-2 font-mono">{percentFormat(trainValue)}</td>
            <td className="px-3 py-2 font-mono">{percentFormat(testValue)}</td>
            <td className="px-3 py-2 font-mono">{percentFormat(trainValue - testValue)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const formatThreshold = (node: DecisionTreeNodeData): string => {
  const threshold = node.threshold ?? 0;
  if (node.feature_key === 'target_month') {
    const lastMonth = Math.min(12, Math.max(1, Math.floor(threshold)));
    return MONTH_NAMES[lastMonth - 1];
  }
  if (node.feature_key === 'scheduled_flights_log1p') {
    const scheduledFlights = Math.floor(Math.expm1(threshold));
    return `${numberFormat(Math.max(0, scheduledFlights))} penerbangan terjadwal`;
  }
  if (node.feature_key === 'distance_miles') {
    return `${numberFormat(threshold)} mil`;
  }
  return `${threshold.toFixed(1)}%`;
};

function DecisionTreeNode({
  node,
  features,
  positiveLabel,
  negativeLabel,
  branchLabel,
}: {
  node: DecisionTreeNodeData;
  features: FeatureImportance[];
  positiveLabel: string;
  negativeLabel: string;
  branchLabel?: string;
}) {
  const isLeaf = node.left === null || node.right === null;
  const prediction = node.predicted_class === 1 ? positiveLabel : negativeLabel;
  const total = node.class_counts['0'] + node.class_counts['1'];
  const predictionShare = total > 0
    ? percentFormat((node.class_counts[String(node.predicted_class)] ?? 0) / total)
    : '0%';
  const feature = features.find((item) => item.key === node.feature_key);

  return (
    <div className="flex flex-col items-center">
      {branchLabel && (
        <span className="mb-2 rounded-full border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-300">
          {branchLabel}
        </span>
      )}
      <article className={`w-56 shrink-0 rounded-xl border p-3 text-center ${
        isLeaf
          ? node.predicted_class === 1
            ? 'border-amber-400/50 bg-amber-950/40'
            : 'border-cyan-400/50 bg-cyan-950/40'
          : 'border-violet-400/40 bg-slate-900/95'
      }`}>
        {isLeaf ? (
          <>
            <p className="text-[10px] uppercase tracking-wide text-slate-400">Keputusan</p>
            <p className={`mt-1 text-sm font-bold ${node.predicted_class === 1 ? 'text-amber-200' : 'text-cyan-200'}`}>
              {prediction}
            </p>
            <p className="mt-1 text-[10px] text-slate-300">
              {predictionShare} dari {numberFormat(node.samples)} data di cabang ini
            </p>
          </>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-wide text-slate-400">Periksa kondisi</p>
            <p className="mt-1 text-xs font-bold leading-relaxed text-violet-100">
              {feature?.label ?? 'Fitur'} ≤ {formatThreshold(node)}
            </p>
          </>
        )}
        <p className="mt-2 border-t border-slate-700/70 pt-2 text-[10px] text-slate-400">
          {numberFormat(node.samples)} data · tebakan terbanyak: {prediction}
        </p>
      </article>
      {!isLeaf && node.left && node.right && (
        <div className="mt-3 flex items-start gap-4 border-t border-slate-700/80 px-2 pt-3">
          <DecisionTreeNode
            node={node.left}
            features={features}
            positiveLabel={positiveLabel}
            negativeLabel={negativeLabel}
            branchLabel="Ya"
          />
          <DecisionTreeNode
            node={node.right}
            features={features}
            positiveLabel={positiveLabel}
            negativeLabel={negativeLabel}
            branchLabel="Tidak"
          />
        </div>
      )}
    </div>
  );
}

export const ClassificationPanel: React.FC = () => {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/classification_analysis.json`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Hasil klasifikasi belum tersedia (HTTP ${response.status}). Jalankan pipeline analisis terlebih dahulu.`);
        }
        return response.json() as Promise<ClassificationArtifact>;
      })
      .then((result) => setState({ status: 'ready', result }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Gagal memuat hasil klasifikasi.',
        });
      });
    return () => controller.abort();
  }, []);

  if (state.status === 'loading') {
    return (
      <section className="rounded-2xl border border-cyan-400/30 bg-slate-900/90 p-8 text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
        <p className="mt-4 text-sm text-slate-300">Memuat hasil klasifikasi BTS…</p>
      </section>
    );
  }
  if (state.status === 'error') {
    return (
      <section className="rounded-2xl border border-amber-400/40 bg-slate-900/90 p-6">
        <h2 className="flex items-center gap-2 font-bold text-amber-200">
          <AlertCircle className="h-5 w-5" /> Hasil klasifikasi belum dapat dimuat
        </h2>
        <p className="mt-2 text-sm text-slate-300">{state.message}</p>
        <p className="mt-2 text-xs text-slate-400">
          Dari root proyek, instal dependensi analisis lalu jalankan <code>python scripts/classification_analysis.py</code>.
        </p>
      </section>
    );
  }

  const { model, target, data, features, evaluation } = state.result;
  const testAccuracy = evaluation.test.accuracy;
  const baselineAccuracy = evaluation.baseline.accuracy_test;
  const accuracyConclusion = testAccuracy >= baselineAccuracy
    ? `Model memberikan prediksi yang tepat pada ${percentFormat(testAccuracy)} data uji. Ini lebih baik daripada menebak “${evaluation.baseline.label}” untuk semua kasus (${percentFormat(baselineAccuracy)}).`
    : `Model tepat pada ${percentFormat(testAccuracy)} data uji, masih di bawah cara sederhana yang selalu menebak “${evaluation.baseline.label}” (${percentFormat(baselineAccuracy)}).`;
  const f1Gap = evaluation.train.f1 - evaluation.test.f1;
  const generalizationConclusion = f1Gap > 0.1
    ? `Nilai gabungan saat latihan lebih tinggi ${percentFormat(f1Gap)} daripada saat pengujian. Ini bisa berarti model terlalu cocok dengan data latihan; hasil pada data baru perlu diperiksa.`
    : `Nilai gabungan saat latihan dan pengujian berbeda ${percentFormat(Math.abs(f1Gap))}. Perbedaan ini memberi gambaran awal tentang konsistensi model, tetapi bukan jaminan untuk data mendatang.`;
  const increaseRecall = evaluation.test.recall;
  const confusion = evaluation.confusion_matrix.matrix;
  const trueNoIncrease = confusion[0]?.[0] ?? 0;
  const predictedIncreaseCorrectly = confusion[1]?.[1] ?? 0;
  const falseIncrease = confusion[0]?.[1] ?? 0;
  const missedIncrease = confusion[1]?.[0] ?? 0;
  const topFeature = features[0];
  const topFeatureShare = topFeature ? percentFormat(topFeature.value) : '0%';
  const nextFeatureShare = features[1] ? percentFormat(features[1].value) : '0%';
  const featureChartData = features.map(({ label, value }) => ({ label, value }));

  return (
    <div className="space-y-6">
      <header className="rounded-3xl cockpit-card-cyan p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-cyan-400/40 bg-cyan-500/15 p-3 text-cyan-300">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Analisis Klasifikasi</h2>
            <p className="mt-1 text-xs text-slate-300">
              Memperkirakan apakah persentase penerbangan terlambat pada rute dan maskapai akan naik bulan berikutnya.
            </p>
          </div>
        </div>
      </header>

      <aside className="rounded-2xl border border-rose-400/30 bg-rose-950/15 p-4 text-xs leading-relaxed text-rose-100">
        <strong>Artefak lama / bukan prediksi operasional.</strong> Panel ini menggunakan target kenaikan lebih dari nol poin persentase. Hasil Phase 3B yang terverifikasi memakai threshold 15 poin dan menyimpulkan bahwa model utama belum layak digunakan.
      </aside>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Metode" value="Decision Tree" detail={`Maksimal ${model.max_depth} tingkat agar aturan mudah dibaca`} />
        <StatCard label="Observasi valid" value={numberFormat(data.usable_observations)} detail={`${numberFormat(data.excluded_incomplete_pairs)} pasangan dikeluarkan karena nilai tidak lengkap`} />
        <StatCard label="Data untuk belajar" value={numberFormat(data.train.sample_size)} detail={`${data.train.periods[0]} – ${data.train.periods.at(-1)}`} />
        <StatCard label="Data untuk menguji" value={numberFormat(data.test.sample_size)} detail={`${data.test.periods[0]} – ${data.test.periods.at(-1)}`} />
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-2xl cockpit-card-normal p-5">
          <h3 className="text-sm font-bold text-white">Gambaran Model</h3>
          <dl className="mt-3 grid gap-2 text-xs text-slate-300 sm:grid-cols-2">
            <div><dt className="text-slate-400">Metode</dt><dd>Decision Tree</dd></div>
            <div><dt className="text-slate-400">Batas kerumitan</dt><dd>Maksimal {model.max_depth} tingkat</dd></div>
            <div><dt className="text-slate-400">Yang dibandingkan</dt><dd>Maskapai, rute, dan bulan</dd></div>
            <div><dt className="text-slate-400">Sumber data</dt><dd>Data penerbangan BTS dan kapasitas T-100</dd></div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Model belajar dari kondisi bulan sebelumnya, lalu menilai apakah persentase keterlambatan bulan target lebih tinggi. Bulan target hanya dipakai untuk mengetahui musim/bulan, bukan hasil operasi bulan itu.
          </p>
        </article>

        <article className="rounded-2xl cockpit-card-normal p-5">
          <h3 className="text-sm font-bold text-white">Hasil Tebakan Model</h3>
          <p className="mt-1 text-[10px] text-slate-400">Baris menunjukkan keadaan sebenarnya, kolom menunjukkan tebakan model.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-center text-xs">
              <thead className="text-slate-300">
                <tr>
                  <th className="p-2">Aktual \ Prediksi</th>
                  <th className="p-2">0 · Tidak Naik</th>
                  <th className="p-2">1 · Naik</th>
                </tr>
              </thead>
              <tbody>
                {confusion.map((values, actualClass) => (
                  <tr key={actualClass} className="border-t border-slate-700">
                    <th className="p-2 text-left text-slate-300">{actualClass} · {actualClass === 0 ? target.negative_label : target.positive_label}</th>
                    {values.map((value, predictedClass) => (
                      <td key={predictedClass} className={`p-3 font-mono text-lg font-bold ${actualClass === predictedClass ? 'text-cyan-200' : 'text-amber-200'}`}>
                        {numberFormat(value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            Model benar mengenali {numberFormat(trueNoIncrease)} kasus yang tidak naik dan {numberFormat(predictedIncreaseCorrectly)} kasus yang naik. Model keliru menandai {numberFormat(falseIncrease)} kasus sebagai naik, serta melewatkan {numberFormat(missedIncrease)} kasus kenaikan.
          </p>
        </article>
      </section>

      <section className="rounded-2xl cockpit-card-normal space-y-4 p-5">
        <div>
          <h3 className="text-sm font-bold text-white">Bagaimana Decision Tree Membuat Keputusan?</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Mulai dari kotak paling atas, ikuti tiap pertanyaan. Pilih “Ya” jika kondisi terpenuhi atau “Tidak” jika tidak, sampai tiba di kotak keputusan. Angka di kotak menunjukkan jumlah data latihan yang mengikuti jalur tersebut.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <div className="inline-flex min-w-full justify-center">
            <DecisionTreeNode
              node={state.result.decision_tree}
              features={features}
              positiveLabel={target.positive_label}
              negativeLabel={target.negative_label}
            />
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Diagram ini menampilkan aturan yang dipelajari dari data training. Cabang “Ya” berarti nilai fitur berada di bawah atau sama dengan batas; “Tidak” berarti nilainya lebih besar. Ini membantu menjelaskan keputusan model, bukan menjelaskan penyebab keterlambatan.
        </p>
      </section>

      <section className="rounded-2xl cockpit-card-normal space-y-4 p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
          <GitCompareArrows className="h-4 w-4 text-cyan-300" /> Seberapa Baik Model Bekerja?
        </h3>
        <p className="text-xs leading-relaxed text-slate-400">
          Angka di bawah menjelaskan seberapa sering tebakan model benar. Nilai “belajar” dihitung dari data lama; nilai “uji” dihitung dari bulan yang lebih baru dan belum dipakai untuk belajar.
        </p>
        <MetricComparison train={evaluation.train} test={evaluation.test} />
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
            <p className="font-semibold text-slate-200">Pembanding sederhana</p>
            <p className="mt-1 font-mono text-lg font-bold text-violet-200">{percentFormat(baselineAccuracy)}</p>
            <p className="mt-1 text-slate-400">Jika selalu menebak “{evaluation.baseline.label}”, hasil tepatnya sebesar ini.</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300">
            <p><strong className="text-cyan-200">Dibanding pembanding:</strong> {accuracyConclusion}</p>
            <p className="mt-2"><strong className="text-cyan-200">Perbedaan belajar dan uji:</strong> {generalizationConclusion}</p>
            <p className="mt-2">Dari semua kasus yang benar-benar mengalami kenaikan, model berhasil menemukan {percentFormat(increaseRecall)}.</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl cockpit-card-normal space-y-4 p-5">
        <div>
          <h3 className="text-sm font-bold text-white">Hal yang Paling Dipertimbangkan Model</h3>
          <p className="mt-1 text-[10px] text-slate-400">Semakin panjang batang, semakin sering informasi itu membantu model membuat keputusan.</p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={featureChartData} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 18 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
              <XAxis type="number" domain={[0, 1]} tickFormatter={(value) => `${(Number(value) * 100).toFixed(0)}%`} stroke="#94a3b8" fontSize={9} />
              <YAxis type="category" dataKey="label" width={150} stroke="#cbd5e1" fontSize={9} />
              <Tooltip
                contentStyle={CHART_TOOLTIP_CONTENT_STYLE}
                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                formatter={(value) => [`${(Number(value) * 100).toFixed(2)}%`, 'Importance relatif']}
              />
              <Bar dataKey="value" name="Importance" fill="#22d3ee" radius={[0, 5, 5, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs leading-relaxed text-slate-400">
          Dalam hasil ini, model paling banyak memakai {topFeature?.label.toLowerCase() ?? 'fitur utama'} ({topFeatureShare}), disusul {features[1]?.label.toLowerCase() ?? 'fitur berikutnya'} ({nextFeatureShare}). Angka ini hanya menunjukkan apa yang dipakai model untuk membedakan hasil; bukan bukti bahwa hal tersebut menyebabkan keterlambatan.
        </p>
      </section>

      <section className="rounded-2xl cockpit-card-normal p-5">
        <h3 className="text-sm font-bold text-white">Kesimpulan dengan Bahasa Sederhana</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-300">
          <li>{accuracyConclusion}</li>
          <li>{generalizationConclusion}</li>
          <li>Saat model mengatakan keterlambatan akan naik, tebakannya benar sekitar {percentFormat(evaluation.test.precision)} dari seluruh kasus yang ditandai naik. Namun model hanya menemukan {percentFormat(increaseRecall)} dari semua kenaikan yang benar-benar terjadi.</li>
          <li>Model membandingkan bulan yang bersebelahan untuk maskapai dan rute yang sama. Dari {numberFormat(data.consecutive_pairs)} pasangan bulan, {numberFormat(data.excluded_incomplete_pairs)} tidak dipakai karena ada data penting yang kosong.</li>
          <li>Data bulan-bulan awal dipakai untuk mengajari model, sementara lima bulan paling baru disimpan untuk menguji. Dengan begitu, pengujian meniru penggunaan pada waktu berikutnya.</li>
          <li>Hasil ini merangkum rute-maskapai per bulan. Ini bukan ramalan untuk satu penerbangan, bukan penjelasan penyebab delay, dan tidak menjamin hasil bulan depan.</li>
        </ul>
      </section>
    </div>
  );
};
