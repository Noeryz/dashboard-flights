# FlightInsight

Dashboard analisis deskriptif data penerbangan AS untuk meninjau volume penerbangan, keterlambatan, pembatalan, kapasitas, maskapai, bandara, dan rute. Visualisasi mengikuti filter tahun, bulan, dan maskapai agar pola dapat dibandingkan pada cakupan data yang sama.

## Lingkup analisis

- **Deskriptif:** ringkasan metrik dan perbandingan menurut bulan, maskapai, bandara, rute, serta kategori keterlambatan.
- **Korelasi & asosiasi temporal:** menu korelasi membandingkan variabel numerik yang tersedia memakai Spearman, Pearson, dan Kendall tau-b. Keterisian kursi dihitung sebagai penumpang dibagi kursi pada carrier–rute–bulan, memakai T-100 kelas F dan L (layanan penumpang berjadwal dan tidak berjadwal) yang digabung pada grain carrier–rute–bulan sebelum dipadankan ke On-Time. Korelasi H2 yang ditonjolkan adalah keterisian kursi dengan delay rate kedatangan. `AVG_DELAY_MINUTES` tidak masuk ranking umum karena tidak terdefinisi saat tidak ada penerbangan terlambat; durasi diuji terpisah hanya pada observasi valid. `DELAY_RATE` juga tidak diisi nol ketika tidak ada observasi kedatangan. Dua hipotesis temporal diuji terpisah dengan regresi logistik binomial: H1 memakai jumlah penerbangan terjadwal bulan sebelumnya sebagai paparan utama, sedangkan H2 memakai keterisian kursi bulan sebelumnya. Keduanya mengendalikan delay rate bulan sebelumnya, paparan utama lainnya, efek tetap carrier–rute dan tahun–bulan, serta galat baku yang dikelompokkan per carrier–rute. Nilai p dikoreksi Benjamini–Hochberg atas dua hipotesis dan paparan bulan depan digunakan sebagai placebo. Hasil merupakan asosiasi temporal, bukan bukti sebab-akibat. Pearson dan Spearman memakai baris numerik lengkap; Kendall tau-b memakai sampel reservoir konsisten hingga 20.000 baris. Perhitungan korelasi berjalan di Web Worker; kode carrier/bandara/kota diperlakukan sebagai kategori, bukan angka.
- **Scatter plot dan interpretasi pasangan:** pengguna dapat memilih dua variabel numerik untuk melihat pola tinggi–tinggi/rendah–rendah atau hubungan berlawanan arah. Plot memakai hingga 1.200 titik sampel deterministik dari agregat yang valid untuk pasangan itu; koefisien ranking menggunakan baris lengkap pada metode korelasi yang dipilih, sehingga jumlah observasi dapat berbeda. Plot dan korelasi hanya menunjukkan asosiasi; bukti temporal fixed-effects di panel berikut hanya tersedia untuk paparan bulan sebelumnya yang diuji, bukan otomatis untuk pasangan apa pun.
- **Klasifikasi:** panel `Classification Analysis` terpisah dari menu Korelasi & Sebab-Akibat. Model `DecisionTreeClassifier` (entropy, max_depth=4, min_samples_leaf=80) memprediksi apakah delay rate agregat carrier–rute naik pada bulan target dibanding bulan sebelumnya. Fitur operasional berasal dari t−1; bulan kalender target menjadi satu-satunya fitur yang diketahui untuk bulan target. Pasangan hanya dibuat untuk bulan berurutan pada carrier dan rute yang sama. Evaluasi memakai 18 bulan target awal untuk training dan 5 bulan terbaru untuk testing bila cakupan data mendukung, dengan confusion matrix, accuracy, precision, recall, F1, baseline kelas mayoritas training, metrik train–test, dan feature importance. Pada GitHub Pages, Python tidak berjalan di browser: jalankan pipeline offline setelah data diperbarui untuk menghasilkan `public/data/classification_analysis.json`, yang kemudian disajikan oleh panel statis. Feature importance bukan hubungan sebab-akibat; hasil berlaku untuk agregat bulanan historis, bukan penerbangan individual atau jaminan prediksi masa depan.
- **Batas interpretasi & data tambahan:** data merupakan agregat bulanan carrier–rute, bukan catatan penerbangan individual; model dashboard saat ini tidak memakai kolom pengayaan kausal. Jalankan `python scripts/prepare_causal_dataset.py` untuk menghasilkan `public/data/data_dashboard_causal_prepared.csv` tanpa menimpa dataset dashboard atau mengunduh ulang cuaca. Runway yang tidak terverifikasi dibiarkan kosong; rasio baru menghitung total keberangkatan bandara-bulan per runway yang tercatat, bukan kapasitas operasional resmi. Cuaca tersedia hanya pada sebagian baris dan nilai lama tidak menyimpan identitas/jarak stasiun atau kelengkapan observasi harian, sehingga skrip menandai keterbatasan provenance tersebut. Indikator MAX 9 dan CrowdStrike hanya proksi paparan tingkat carrier-bulan; data bulanan ini tidak mengidentifikasi penerbangan terdampak, dan periode pra-grounding MAX 9 tidak tersedia. Kategori menit delay adalah klasifikasi yang tercatat dalam dataset, bukan pengukuran penyebab yang terpisah. Pengayaan ini memperbaiki transparansi dan kontrol eksploratif, tetapi tidak dengan sendirinya menetapkan sebab-akibat atau memprediksi kinerja mendatang.
- **Wawasan operasional:** ditampilkan sebagai bagian dari Ringkasan Utama, bukan menu terpisah.
- **Kode carrier:** panel Performa Maskapai menampilkan kode persis seperti yang ada di CSV, tanpa mengganti atau memotongnya.
- **Hasil terverifikasi:** menu `Hasil Terverifikasi` menyajikan hasil yang berasal dari artefak analisis Phase 3/3B, bukan perhitungan ulang di browser. Pengelompokan final memakai unit Origin-Destination (OD), K=2, dan periode Januari 2024–Desember 2025. Korelasi dan temporal ditampilkan dengan keterbatasan, ukuran sampel, dan batas interpretasi.

## Menjalankan aplikasi

Persyaratan: Node.js dan npm.

```sh
npm install
npm run dev
```

## Menyiapkan ekstrak BTS On-Time dan T-100

Letakkan file mentah yang tidak diubah di `data/raw/ontime/` (24 file bulanan
2024–2025) dan `data/raw/t100/` (dua file tahunan). Folder `data/raw/` dan
`data/processed/` diabaikan Git; jangan letakkan data mentah besar di `public/`.

Jalankan ETL lokal berikut untuk membuat agregat harian dan bulanan On-Time
serta audit T-100:

```sh
python scripts/prepare_bts_data.py
```

Hasil ditulis ke `data/processed/ontime_daily_carrier.csv`,
`data/processed/ontime_monthly.csv`, `data/processed/t100_audit.json`, dan
`data/processed/bts_preparation_summary.json`. Data mentah tidak ditimpa. ETL juga membuat
`public/data/data_dashboard_ontime_monthly.csv.gz`, aset terkompresi yang dibaca
dashboard. T-100 diagregasi dari kelas F/L (layanan penumpang) dengan menjumlahkan
penumpang dan kursi pada kunci tahun-bulan-carrier-origin-destination, lalu
dipadankan ke On-Time pada kunci yang sama. Baris aircraft-type dan kelas tidak
digabung langsung ke On-Time agar tidak menggandakan observasi. Load factor
dashboard adalah rasio penumpang terhadap kursi pada rute-bulan, bukan load factor
jaringan nasional; kelas G/P yang merupakan layanan kargo tidak disertakan.
Setelah menjalankan ETL, gunakan `npm run build` untuk memvalidasi dashboard.

## Melatih model klasifikasi

Instal dependensi analisis Python satu kali:

```sh
python -m pip install -r requirements-analysis.txt
```

Setelah dataset dashboard diperbarui, hasilkan ulang model dan evaluasi dari
data BTS yang sama dengan dashboard:

```sh
python scripts/classification_analysis.py
```

Skrip memvalidasi kunci carrier–rute–bulan, membentuk pasangan bulan berturutan,
membuang pasangan yang memiliki nilai target/fitur wajib kosong, lalu menulis
metrik hasil `DecisionTreeClassifier` aktual ke
`public/data/classification_analysis.json`. Bila rentang data tidak cukup untuk
split kronologis 18/5, skrip berhenti dengan pesan kesalahan. Commit/deploy
dataset dan artefak JSON secara bersamaan agar panel tidak menampilkan hasil
lama untuk dataset yang baru.

## Menghasilkan pengelompokan rute

Gunakan dataset BTS bulanan yang sama untuk membentuk profil carrier–rute:

```sh
python scripts/route_clustering_analysis.py
```

Skrip menggabungkan setiap kombinasi carrier–rute menjadi satu observasi,
melakukan feature engineering total penerbangan, delay rate, cancellation rate,
rata-rata menit delay per kedatangan, dan load factor T-100. Data tidak lengkap
atau tidak valid dikeluarkan; nilai ekstrem dibatasi pada persentil 1–99 sebelum
StandardScaler. Pipeline menguji K=2 hingga K=6, melaporkan inertia dan
Silhouette Score, lalu memilih skor tertinggi untuk artefak offline. Di dashboard,
analisis dihitung ulang mengikuti filter tahun, bulan, dan maskapai dari panel
samping. Pengguna dapat memilih K=2 hingga K=6; seluruh kelompok untuk K yang
dipilih ditampilkan, sementara Silhouette menjadi bahan pertimbangan, bukan
pilihan yang mengunci hasil. Tampilan awal memakai K=6. Peta sebar memakai PCA
dua dimensi, sedangkan K-means tetap memakai kelima fitur. Profil tiap kelompok
menampilkan angka rata-rata aktual, nama yang merangkum pola utama, dan
interpretasi yang membandingkannya dengan kelompok lain pada filter terpilih.
Hasil pipeline offline ditulis ke
`public/data/route_clustering_analysis.json` dan ditampilkan pada menu
**Route Clustering** di dashboard.

Keterlambatan didefinisikan sebagai delay minimal 15 menit. Denominator delay
kedatangan ialah penerbangan yang tidak dibatalkan atau dialihkan dan memiliki
`ARR_DELAY` tercatat. Pembatalan dilaporkan terpisah dari delay. Keluaran harian
merangkum carrier–hari; keluaran bulanan mempertahankan carrier–rute–bulan.
Karena datanya observasional, hasilnya tidak dengan sendirinya
mengidentifikasi sebab-akibat.

## Pemeriksaan dan deployment

```sh
npm run lint
npm run build
npm run deploy
```

Dataset dan aset statis dibaca dari folder `public/`. Data yang saat ini dipakai berada di `public/data/`.
