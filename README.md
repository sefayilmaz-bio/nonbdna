# NonB-Radar

**İnteraktif Epigenomik & Yapısal DNA Topoloji Stüdyosu** · **Interactive Epigenomics & Structural DNA Topology Studio**

[![Live Demo](https://img.shields.io/badge/Live%20App-GitHub%20Pages-D97706?style=flat-square)](https://sefayilmaz-bio.github.io/nonbdna/)
[![Zero Build](https://img.shields.io/badge/Stack-Pure%20HTML5%20%2F%20CSS3%20%2F%20ES6-101218?style=flat-square)](https://github.com/sefayilmaz-bio/nonbdna)
[![Bilingual](https://img.shields.io/badge/Lang-TR%20%2F%20EN-E11D48?style=flat-square)](https://sefayilmaz-bio.github.io/nonbdna/)

- **Canlı Uygulama / Live App:** [https://sefayilmaz-bio.github.io/nonbdna/](https://sefayilmaz-bio.github.io/nonbdna/)
- **Kaynak Kod / Repository:** [https://github.com/sefayilmaz-bio/nonbdna](https://github.com/sefayilmaz-bio/nonbdna)

---

## Türkçe Özet

**NonB-Radar**, genomik DNA dizilerinin transkripsiyonel süpersarmal gerilimi ($\sigma$) altında kanonik Watson–Crick B-DNA konformasyonundan ayrılarak **Kanonik Olmayan DNA (Non-B DNA)** yapılarına dönüşme eğilimini gerçek zamanlı olarak tarayan ve görselleştiren, sıfır kurulum gerektiren tarayıcı içi biyoinformatik stüdyosudur.

### Biyofiziksel Algoritmalar
1. **G4Hunter Kayan Pencere Tarayıcısı (Bedrat vd., *NAR* 2016):** Tekil ve ardışık G/C dizilerini uzunluklarına göre `±1, ±2, ±3, ±4` puanlayarak 25 nt kayan pencere ortalamalarını hesaplar ve kanonik `G{3,}N{1,7}G{3,}N{1,7}G{3,}N{1,7}G{3,}` (PQS) motifleriyle doğrular.
2. **R-Loop Oluşturan Dizi (RLFS) & GC-Skew (Ginno vd., *Mol Cell* 2012):** 40 nt kayan pencerede $\text{GC-Skew} = (G - C) / (G + C)$ profilini çıkarır; $\ge 3$ adet `GGG+` kümesi içeren Başlatma Bölgesi (RIZ) ve 15 nt içinde başlayan G-zengin Uzama Bölgesini (REZ: $G\% \ge 40\%$, $\text{GC-Skew} \ge 0.20$) eşleştirir.
3. **Z-DNA Alternatif Pürin–Pirimidin $(RY)_n$ Tarayıcısı:** Sol elli Z-DNA oluşumunu destekleyen ardışık pürin–pirimidin dinükleotid geçişlerini (`CG/GC: +2.2`, `CA/TG/GT/AC: +1.1`, `TA/AT: +0.4`) puanlayarak $\ge 10$ nt uzunluğundaki $(RY)_n$ bloklarını saptar.
4. **Haçvari (Cruciform) Ters Tekrar Tarayıcısı:** Gövde uzunluğu $\ge 6$ bç ve ilmek boyu `0–8 nt` olan ters tekrarları tespit eder.
5. **Transkripsiyonel Süperhelikal Stres Modeli ($\sigma \in [-0.10, 0.00]$):** RNAPII gerisinde biriken negatif süpersarmal yoğunluğunun serbest enerji bariyerini ($\Delta G_{\text{eff}}$) düşürerek her motif için Boltzmann ekstrüzyon olasılığını $P(\sigma)$ ve **Replikasyon Çatalı Duraklama Riskini (0–100)** dinamik olarak hesaplar.

### Temel Özellikler
- **60 FPS Canlı Moleküler Topoloji Sahnesi:** B-DNA çift sarmalının tespit edilen bölgelerde altın **G-Quadruplex dörtlü düzlemlerine**, kızıl **R-Loop RNA:DNA kabarcıklarına**, mor **Z-DNA zig-zag omurgasına** ve turkuaz **Haçvari gövde-ilmek firketelerine** fiziksel olarak dönüşmesini ve RNAPII geçişini animasyonla gösterir.
- **Senkronize Çoklu-İz Genomik Profili:** İz 1 (G4Hunter), İz 2 (GC-Skew + Z-DNA / Haçvari sinyalleri) ve İz 3 (tıklanabilir Non-B mimari blokları) ile karşılıklı imleç senkronizasyonu.
- **5 Küratörlü Genomik Lokus:** İnsan *c-MYC* NHE III₁ Pu27, *TERT* Tandem G4 Promotörü, İnsan Telomeri `(TTAGGG)n`, *ACTB / SNRPN* R-Loop Sıcak Noktası ve 4-Topolojili Kırılgan Bölge Mozaiği.
- **Canlı Mutasyon Testi & Hotspot Stabilizasyonu:** Tek tıkla **"Hotspotları Boz"** veya dizi görüntüleyicide herhangi bir baza tıklayarak (`A → C → G → T`) canlı termodinamik değişimi gözlemleyin.
- **Standart Biyoinformatik Dışa Aktarım:** `.bed`, `.csv`, `.json` ve `.fasta`.

---

## English Overview

**NonB-Radar** is a zero-build, pure client-side (HTML5 / CSS3 / ES6 Modules) epigenomics and structural DNA bioinformatics studio for real-time scanning and molecular visualization of **Non-Canonical DNA Topologies** under **RNAPII Transcriptional Supercoiling Stress ($\sigma$)**.

### Biophysical Algorithms Implemented
- **G4Hunter Sliding-Window Algorithm (Bedrat et al., *Nucleic Acids Res.* 2016):** Exact run-length base scoring (`G=+1..+4`, `C=-1..-4`, `A/T=0`), 25-nt sliding-window scoring, polarity merging, and canonical PQS cross-annotation.
- **R-Loop Forming Sequence (RLFS) & GC-Skew Scanner (Ginno et al., *Mol Cell* 2012):** 40-nt sliding-window GC-skew coupled with RIZ ($\ge 3$ `GGG+` clusters) + downstream G-rich REZ ($G\% \ge 40\%$, $\text{GC-Skew} \ge 0.20$) detection.
- **Z-DNA Propensity Scanner:** Weighted alternating purine–pyrimidine $(RY)_n$ dinucleotide transition model (`CG/GC = +2.2`, `CA/TG/GT/AC = +1.1`, `TA/AT = +0.4`) detecting tracts $\ge 10$ nt.
- **Cruciform / Inverted Repeat Scanner:** Stem-loop inverted repeat discovery (`stem >= 6 bp`, `loop 0–8 nt`) with non-maximum suppression.
- **Superhelical Tension Model ($\sigma$):** Computes $\Delta G_{\text{eff}}(\sigma)$, continuous Boltzmann extrusion probabilities $P(\sigma)$, and a composite **Replication Fork Stalling Risk (0–100)** score.

### Interactive Capabilities
- **Live 60 FPS Molecular Topology Canvas (`#101218`):** Real-time physical morphing of B-DNA into stacked 3D isometric **G-Quadruplexes**, displaced **R-Loop** bubbles with annealed nascent RNA, left-handed zig-zag **Z-DNA**, and opposing **Cruciform** stem-loop hairpins driven by an animated RNAPII holoenzyme.
- **Synchronized Multi-Track Genomic Canvas:** G4Hunter curve, GC-Skew / Z-DNA / Cruciform overlays, and clickable Non-B architecture tracks.
- **In-Silico Mutagenesis:** Click any nucleotide in the base-resolution sequence viewer to cycle `A → C → G → T`, or click **Disrupt Hotspots** to apply minimal targeted stabilization mutations with before/after KPI deltas.
- **Custom FASTA Input & Bioinformatics Exports:** Upload/paste custom sequences (80–2000 nt) and export `.bed` genomic intervals, `.csv` per-base telemetry, `.json` biophysical reports, and `.fasta` sequences.
- **Full Bilingual UI:** Instant 1-click Turkish (`TR`) / English (`EN`) switcher.

---

## Project Structure

```text
nonbdna/
├── index.html             # Semantic single-page editorial scientific interface
├── styles.css             # Obsidian, Gold & Magenta epigenomics theme
├── js/
│   ├── i18n.js            # Complete TR (default) & EN dictionary
│   ├── presets.js         # 5 curated human & fragile-site genomic presets
│   ├── nonb_scanner.js    # G4Hunter, RLFS/GC-Skew, Z-DNA, Cruciform & sigma engine
│   ├── canvas_topology.js # 60 FPS animated molecular extrusion & RNAPII canvas
│   ├── canvas_tracks.js   # Synchronized 3-track HiDPI genomic profile canvas
│   └── main.js            # Interactive state, mutation tester, modal & export controller
├── README.md
└── .gitignore
```

## Key References
1. Bedrat A, Lacroix L, Mergny JL. *Re-evaluation of G-quadruplex propensity with G4Hunter.* **Nucleic Acids Research** 2016; 44(4):1746–1759.
2. Ginno PA, Lott PL, Christensen HC, Korf I, Chédin F. *R-loop formation is a distinctive characteristic of unmethylated human CpG island promoters.* **Molecular Cell** 2012; 45(6):814–825.
3. Georgakopoulos-Soares I, Morganella S, Jain N, Hemberg M, Nik-Zainal S. *Noncanonical secondary structures arising from non-B DNA motifs are determinants of mutagenesis.* **Genome Research** 2018; 28(9):1264–1271.
4. Brázda V, Laister RC, Jagelská EB, Arrowsmith C. *Cruciform structures are a common DNA feature important for regulating biological processes.* **BMC Molecular Biology** 2011; 12:33.
