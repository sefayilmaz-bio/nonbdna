/**
 * NonB-Radar — Bilingual Internationalization Dictionary (TR default / EN)
 * Editorial Epigenomics & Structural DNA Bioinformatics Studio
 */

export const I18N = {
  tr: {
    brandSubtitle: 'Epigenomik & Yapısal DNA Topoloji Stüdyosu',
    headerBadge: 'G4Hunter · RLFS · Z-DNA · Haçvari (Cruciform)',
    presetLabel: 'Genomik Lokus Ön Ayarı',
    customInputBtn: 'Özel FASTA / Dizi Gir',
    exportBtn: 'Dışa Aktar',
    exportBed: 'Genomik Aralıklar (.bed)',
    exportCsv: 'Baz Bazlı Profil Tablosu (.csv)',
    exportJson: 'Tam Biyofiziksel Rapor (.json)',
    exportFasta: 'Aktif DNA Dizisi (.fasta)',
    langToggleTitle: 'Dili İngilizceye çevir',

    // KPI Cards
    kpiTotalLabel: 'Toplam Non-B Yapı',
    kpiTotalUnit: 'motif',
    kpiTotalActive: 'aktif ekstrüzyon',
    kpiG4Label: 'Tepe G4Hunter Skoru',
    kpiG4StrandPlus: '+ Zincir (G-zengin)',
    kpiG4StrandMinus: '- Zincir (C-zengin)',
    kpiG4Neutral: 'G4 Eşik Altı',
    kpiRiskLabel: 'Replikasyon Çatalı Duraklama Riski',
    kpiRiskLow: 'Düşük Risk',
    kpiRiskMod: 'Orta Risk',
    kpiRiskHigh: 'Yüksek Risk',
    kpiRiskCrit: 'Kritik Kırılganlık',
    kpiDomLabel: 'Dominant Topoloji',
    kpiDomCoverage: 'lokus kapsamı',
    kpiDomNone: 'Kanonik B-DNA',

    // Topology Stage
    stageTitle: 'Canlı Non-B DNA Moleküler Topoloji Sahnesi',
    stageSubtitle: 'RNAPII transkripsiyon gerilimi altında B-DNA → Non-B yapısal ekstrüzyon fiziği',
    stagePlay: 'Oynat',
    stagePause: 'Duraklat',
    stageRnapLabel: 'RNAPII Aktif',
    stageHint: 'İncelemek için herhangi bir Non-B yapının üzerine gelin veya tıklayın',

    // Controls Panel
    controlsTitle: 'Biyofiziksel Parametreler & Pertürbasyon',
    sigmaLabel: 'Süperhelikal Gerilim (σ)',
    sigmaTooltip: 'RNAPII gerisinde oluşan negatif süpersarmal yoğunluğu. Daha negatif σ, B-DNA çözülmesini ve Non-B ekstrüzyonunu termodinamik olarak tetikler.',
    sigmaStateRelaxed: 'Gevşek B-DNA',
    sigmaStatePhysio: 'Fizyolojik Transkripsiyon',
    sigmaStateHigh: 'Yüksek Torsiyonel Stres',
    sigmaStateExtreme: 'Aşırı Süpersarmal Kırılganlığı',
    g4ThreshLabel: 'G4Hunter Eşiği (|Skor|)',
    g4ThreshTooltip: 'Bedrat vd. (NAR 2016) 25 nt kayan pencere mutlak G4Hunter çağrı eşiği. Standart insan genom taraması için 1.2 önerilir.',
    filterLabel: 'Aktif Topoloji Sınıfları',
    btnDisrupt: 'Hotspotları Boz (Mutasyon Testi)',
    btnReset: 'Orijinale Dön',
    mutationBannerTitle: 'Hedefli Stabilizasyon Mutasyonu Uygulandı',
    mutationBannerSub: 'nokta mutasyonu ile yapısal gerilim yeniden hesaplandı',
    mutationCountWord: 'mutasyon',
    deltaMotifs: 'Non-B Motif',
    deltaRisk: 'Çatal Riski',
    deltaPeakG4: 'Tepe |G4H|',

    // Tracks Stage
    tracksTitle: 'Senkronize Çoklu-İz Genomik Profili',
    tracksSubtitle: 'İz 1: G4Hunter (-4..+4) · İz 2: GC-Skew & Z-DNA / Haçvari Sinyali · İz 3: Non-B Mimari Haritası',
    track1Name: 'G4Hunter Skoru (w = 25 nt)',
    track2Name: 'GC-Skew (w = 40 nt) & Z/Cruciform',
    track3Name: 'Non-B Yapı Mimarisi',
    legendG4Plus: 'G4 (+)',
    legendG4Minus: 'G4 (-)',
    legendGcPos: 'GC-Skew (+)',
    legendGcNeg: 'GC-Skew (-)',
    legendZdna: 'Z-DNA Zirvesi',
    legendCruciform: 'Haçvari Gövde',

    // Inspector & Table & Sequence Viewer
    inspectorTitle: 'Seçili Motif Termodinamik İnceleyici',
    inspectorEmpty: 'Ayrıntılı enerji profilini ve dizisini görmek için topoloji sahnesinden, iz haritasından veya tablodan bir Non-B motifi seçin.',
    inspCoord: 'Koordinat',
    inspLength: 'Uzunluk',
    inspStrand: 'Zincir',
    inspScore: 'Algoritma Skoru',
    inspDeltaG: 'Efektif ΔG',
    inspProb: 'Ekstrüzyon P(σ)',
    inspSubtype: 'Alt Sınıf / Kanıt',
    inspSeq: 'Motif Dizisi (5\' → 3\')',

    tableTitle: 'Tespit Edilen Non-B DNA Motifleri',
    tableCountSuffix: 'yapı tespit edildi',
    tableEmpty: 'Mevcut eşik ve filtre ayarlarıyla Non-B DNA motifi bulunamadı. G4Hunter eşiğini düşürmeyi veya farklı bir lokus seçmeyi deneyin.',
    colType: 'Topoloji',
    colRange: 'Konum (bp)',
    colLen: 'Uzunluk',
    colStrand: 'Zincir',
    colScore: 'Skor',
    colProb: 'Ekstrüzyon P',
    colDetail: 'Yapısal Özellik',

    seqTitle: 'İnteraktif Baz-Çözünürlüklü Dizi Görüntüleyici',
    seqSubtitle: 'Canlı mutasyon testi yapmak için herhangi bir nükleotide tıklayın (A → C → G → T döngüsü)',
    seqMutatedTag: 'Mutasyonlu bazlar vurgulu',
    seqLegendMut: 'Mutasyonlu Baz',

    // Non-B Class Names
    classG4: 'G-Quadruplex (G4)',
    classRLoop: 'R-Loop (RLFS)',
    classZDNA: 'Z-DNA',
    classCruciform: 'Haçvari (Cruciform)',
    classG4Short: 'G4',
    classRLoopShort: 'R-Loop',
    classZDNAShort: 'Z-DNA',
    classCruciformShort: 'Haçvari',

    // Motif Subtype Descriptions
    subCanonicalG4: 'Kanonik PQS (G3+N1-7)4',
    subNonCanonicalG4: 'Kanonik Olmayan / Çıkıntılı G4',
    subRLFS: 'RIZ (≥3 G3+) + G-Zengin REZ',
    subZDNA: 'Alternatif Pürin-Pirimidin (RY)n',
    subCruciformExact: 'Tam Ters Tekrar Gövdesi',
    subCruciformNear: 'Yüksek Benzerlikli Ters Tekrar',

    // Tooltips
    ttBase: 'Konum',
    ttG4Score: 'G4Hunter',
    ttGcSkew: 'GC-Skew',
    ttZScore: 'Z-Eğilimi',
    ttProb: 'Ekstrüzyon Olasılığı',
    ttDeltaG: 'ΔG_eff',
    ttClickInspect: 'İncelemek için tıklayın',
    ttClickMutate: 'Mutasyona uğratmak için tıklayın',
    ttOriginalBase: 'Orijinal baz',

    // Modal
    modalTitle: 'Özel DNA Dizisi / FASTA Analizi',
    modalDesc: 'Standart IUPAC A, C, G, T karakterlerinden oluşan ham bir DNA dizisi veya FASTA formatında kayıt yapıştırın (80 – 2000 nt).',
    modalNameLabel: 'Lokus Başlığı',
    modalNamePlaceholder: 'Örn: BRCA1 Promotör Bölgesi',
    modalSeqLabel: 'DNA Dizisi (FASTA başlık satırı isteğe bağlıdır)',
    modalSeqPlaceholder: '>Ozel_Lokus\nTGGGGAGGGTGGGGAGGGTGGGGAAGGT...',
    modalSampleBtn: 'Örnek Hibrid Dizi Doldur',
    modalCancel: 'İptal',
    modalAnalyze: 'Analiz Et ve Tara',
    errTooShort: 'Dizi en az 80 nükleotid uzunluğunda olmalıdır.',
    errTooLong: 'İnteraktif görselleştirme performansı için dizi en fazla 2000 nükleotid olabilir.',
    errInvalidChars: 'Geçersiz karakterler tespit edildi. Yalnızca A, C, G, T (ve isteğe bağlı FASTA > başlığı) kullanın.',

    // Methodology Section
    methodTitle: 'Biyofiziksel Metodoloji & Literatür Referansları',
    methodIntro: 'NonB-Radar, genomik dizilerde kanonik Watson–Crick B-DNA sarmalından saparak alternatif ikincil yapılara (Non-B DNA) dönüşme eğilimini dört bağımsız biyofiziksel algoritma ve transkripsiyonel süpersarmal termodinamiği ile gerçek zamanlı hesaplar.',
    methodG4Title: '1. G4Hunter Kayan Pencere Algoritması',
    methodG4Body: 'Her G dizisi uzunluğuna göre +1, +2, +3 veya +4; her C dizisi ise -1, -2, -3 veya -4 puan alır (A/T = 0). 25 nt kayan pencere ortalaması |G4H| ≥ eşik olan bölgeler G-Quadruplex olarak tanımlanır ve kanonik G{3,}N{1,7}G{3,}N{1,7}G{3,}N{1,7}G{3,} motifi ile çapraz doğrulanır.',
    methodRLTitle: '2. R-Loop Oluşturan Dizi (RLFS) & GC-Skew',
    methodRLBody: '40 nt penceredeki GC-Skew = (G − C)/(G + C) profili ile birlikte en az 3 adet GGG+ kümesi içeren Başlatma Bölgesi (RIZ) ve 15 nt içinde başlayan G-zengin (%G ≥ 40%, GC-Skew ≥ 0.20) Uzama Bölgesi (REZ) eşleştirilir.',
    methodZTitle: '3. Z-DNA Alternatif Pürin–Pirimidin (RY)n Tarayıcısı',
    methodZBody: 'Sol elli Z-DNA sarmalını kararlı kılan ardışık pürin–pirimidin geçişleri dinükleotid ağırlıklarıyla (CG/GC: +2.2, CA/TG/GT/AC: +1.1, TA/AT: +0.4) puanlanır ve ≥10 nt kesintisiz (RY)n blokları saptanır.',
    methodCrTitle: '4. Haçvari (Cruciform) & Süperhelikal Termodinamik (σ)',
    methodCrBody: 'Gövde uzunluğu ≥6 bç ve ilmek boyu 0–8 nt olan ters tekrarlar tespit edilir. RNAPII gerisindeki negatif süpersarmal yoğunluğu (σ), her yapı sınıfının serbest enerji bariyerini (ΔG_eff = ΔG₀ − K_sc·|σ|) düşürerek Boltzmann ekstrüzyon olasılığını belirler.',
    refsTitle: 'Temel Kaynaklar',

    // Footer
    footerNote: 'Tamamen tarayıcı içi istemci taraflı biyoinformatik motoru · Sıfır sunucu bağımlılığı',

    // Presets
    presets: {
      cmyc_nhe: {
        name: 'İnsan c-MYC Onkogen Promotörü (NHE III₁ Pu27 G4)',
        shortName: 'c-MYC NHE III₁',
        locus: 'chr8:127,735,910–127,736,197 (hg38)',
        description: 'c-MYC transkripsiyonunun %80–90\'ını kontrol eden ünlü 27-nt Pu27 G-Quadruplex anahtarı ve komşu Z-DNA/düzenleyici lokus bağlamı.'
      },
      tert_prom: {
        name: 'İnsan TERT Telomeraz Promotörü (Tandem G4 Kümesi)',
        shortName: 'TERT Promotör',
        locus: 'chr5:1,295,040–1,295,339 (hg38)',
        description: 'Telomeraz ters transkriptaz ifadesini yöneten yüksek yoğunluklu ardışık G-Quadruplex katlanmaları ve kanser sıcak noktası çevresi.'
      },
      human_telomere: {
        name: 'İnsan Telomer Tekrarı ((TTAGGG)n & TVR)',
        shortName: 'İnsan Telomeri',
        locus: 'Kromozom Uç Bölgesi (Telomerik Dizi)',
        description: 'Klasik yüksek yoğunluklu (TTAGGG)n ve proksimal telomerik varyant tekrarları (TTAGGGG); G4Hunter > 2.0 zirveleriyle aşırı G4 stabilitesi.'
      },
      rloop_actb: {
        name: 'İnsan ACTB / SNRPN R-Loop Sıcak Noktası',
        shortName: 'ACTB / SNRPN R-Loop',
        locus: 'chr7:5,526,980–5,527,291 (hg38)',
        description: 'Güçlü pozitif GC-Skew, çoklu GGG+ başlatma kümesi (RIZ) ve uzun G-zengin uzama bölgesi (REZ) barındıran transkripsiyonel R-Loop lokusu.'
      },
      fragile_mixed: {
        name: 'Kırılgan Bölge Mozaiği (G4 + Z-DNA + Haçvari + R-Loop)',
        shortName: 'Kırılgan Bölge Mozaiği',
        locus: 'Sentetik Genomik Karşılaştırma Lokusu',
        description: 'Dört kanonik olmayan DNA topolojisini (G4, Z-DNA, Haçvari ve R-Loop) tek lokusta yan yana karşılaştırmak için tasarlanmış kırılgan bölge modeli.'
      }
    }
  },

  en: {
    brandSubtitle: 'Epigenomics & Structural DNA Topology Studio',
    headerBadge: 'G4Hunter · RLFS · Z-DNA · Cruciform',
    presetLabel: 'Genomic Locus Preset',
    customInputBtn: 'Custom FASTA / Sequence',
    exportBtn: 'Export',
    exportBed: 'Genomic Intervals (.bed)',
    exportCsv: 'Per-Base Profile Table (.csv)',
    exportJson: 'Full Biophysical Report (.json)',
    exportFasta: 'Active DNA Sequence (.fasta)',
    langToggleTitle: 'Switch language to Turkish',

    // KPI Cards
    kpiTotalLabel: 'Total Non-B Structures',
    kpiTotalUnit: 'motifs',
    kpiTotalActive: 'actively extruded',
    kpiG4Label: 'Peak G4Hunter Score',
    kpiG4StrandPlus: '+ Strand (G-rich)',
    kpiG4StrandMinus: '- Strand (C-rich)',
    kpiG4Neutral: 'Below G4 Threshold',
    kpiRiskLabel: 'Replication Fork Stalling Risk',
    kpiRiskLow: 'Low Risk',
    kpiRiskMod: 'Moderate Risk',
    kpiRiskHigh: 'High Risk',
    kpiRiskCrit: 'Critical Fragility',
    kpiDomLabel: 'Dominant Topology',
    kpiDomCoverage: 'locus coverage',
    kpiDomNone: 'Canonical B-DNA',

    // Topology Stage
    stageTitle: 'Live Non-B DNA Molecular Topology Stage',
    stageSubtitle: 'B-DNA → Non-B structural extrusion physics under RNAPII transcriptional supercoiling',
    stagePlay: 'Play',
    stagePause: 'Pause',
    stageRnapLabel: 'RNAPII Active',
    stageHint: 'Hover or click any extruded Non-B structure to inspect thermodynamics',

    // Controls Panel
    controlsTitle: 'Biophysical Parameters & Perturbation',
    sigmaLabel: 'Superhelical Tension (σ)',
    sigmaTooltip: 'Negative supercoiling density generated behind elongating RNAPII. More negative σ lowers ΔG_extrusion and triggers Non-B transitions.',
    sigmaStateRelaxed: 'Relaxed B-DNA',
    sigmaStatePhysio: 'Physiological Transcription',
    sigmaStateHigh: 'High Torsional Stress',
    sigmaStateExtreme: 'Extreme Supercoil Fragility',
    g4ThreshLabel: 'G4Hunter Threshold (|Score|)',
    g4ThreshTooltip: 'Bedrat et al. (NAR 2016) absolute 25-nt sliding-window threshold. Default 1.2 matches human genome scanning benchmarks.',
    filterLabel: 'Active Topology Classes',
    btnDisrupt: 'Disrupt Hotspots (Mutation Test)',
    btnReset: 'Restore Original',
    mutationBannerTitle: 'Targeted Stabilization Mutations Applied',
    mutationBannerSub: 'point mutations recalculated structural stress landscape',
    mutationCountWord: 'mutations',
    deltaMotifs: 'Non-B Motifs',
    deltaRisk: 'Fork Risk',
    deltaPeakG4: 'Peak |G4H|',

    // Tracks Stage
    tracksTitle: 'Synchronized Multi-Track Genomic Profile',
    tracksSubtitle: 'Track 1: G4Hunter (-4..+4) · Track 2: GC-Skew & Z-DNA / Cruciform Signals · Track 3: Non-B Architecture',
    track1Name: 'G4Hunter Score (w = 25 nt)',
    track2Name: 'GC-Skew (w = 40 nt) & Z/Cruciform',
    track3Name: 'Non-B Feature Architecture',
    legendG4Plus: 'G4 (+)',
    legendG4Minus: 'G4 (-)',
    legendGcPos: 'GC-Skew (+)',
    legendGcNeg: 'GC-Skew (-)',
    legendZdna: 'Z-DNA Peak',
    legendCruciform: 'Cruciform Stem',

    // Inspector & Table & Sequence Viewer
    inspectorTitle: 'Selected Motif Thermodynamic Inspector',
    inspectorEmpty: 'Select any Non-B motif from the molecular stage, genomic tracks, or motif table to inspect its sequence and extrusion thermodynamics.',
    inspCoord: 'Coordinates',
    inspLength: 'Length',
    inspStrand: 'Strand',
    inspScore: 'Algorithm Score',
    inspDeltaG: 'Effective ΔG',
    inspProb: 'Extrusion P(σ)',
    inspSubtype: 'Subclass / Evidence',
    inspSeq: 'Motif Sequence (5\' → 3\')',

    tableTitle: 'Detected Non-B DNA Motifs',
    tableCountSuffix: 'structures detected',
    tableEmpty: 'No Non-B DNA motifs detected at current threshold/filters. Try lowering the G4Hunter threshold or selecting another locus.',
    colType: 'Topology',
    colRange: 'Position (bp)',
    colLen: 'Length',
    colStrand: 'Strand',
    colScore: 'Score',
    colProb: 'Extrusion P',
    colDetail: 'Structural Annotation',

    seqTitle: 'Interactive Base-Resolution Sequence Viewer',
    seqSubtitle: 'Click any nucleotide to perform live in-silico point mutation (cycles A → C → G → T)',
    seqMutatedTag: 'Mutated bases highlighted',
    seqLegendMut: 'Mutated Base',

    // Non-B Class Names
    classG4: 'G-Quadruplex (G4)',
    classRLoop: 'R-Loop (RLFS)',
    classZDNA: 'Z-DNA',
    classCruciform: 'Cruciform',
    classG4Short: 'G4',
    classRLoopShort: 'R-Loop',
    classZDNAShort: 'Z-DNA',
    classCruciformShort: 'Cruciform',

    // Motif Subtype Descriptions
    subCanonicalG4: 'Canonical PQS (G3+N1-7)4',
    subNonCanonicalG4: 'Non-Canonical / Bulged G4',
    subRLFS: 'RIZ (≥3 G3+) + G-Rich REZ',
    subZDNA: 'Alternating Purine–Pyrimidine (RY)n',
    subCruciformExact: 'Exact Inverted Repeat Stem-Loop',
    subCruciformNear: 'Near-Exact Inverted Repeat Stem',

    // Tooltips
    ttBase: 'Position',
    ttG4Score: 'G4Hunter',
    ttGcSkew: 'GC-Skew',
    ttZScore: 'Z-Propensity',
    ttProb: 'Extrusion Probability',
    ttDeltaG: 'ΔG_eff',
    ttClickInspect: 'Click to inspect',
    ttClickMutate: 'Click to mutate base',
    ttOriginalBase: 'Original base',

    // Modal
    modalTitle: 'Custom DNA Sequence / FASTA Analysis',
    modalDesc: 'Paste a raw DNA sequence or FASTA record containing standard A, C, G, T nucleotides (80 – 2000 nt).',
    modalNameLabel: 'Locus Title',
    modalNamePlaceholder: 'e.g., BRCA1 Core Promoter Region',
    modalSeqLabel: 'DNA Sequence (optional FASTA > header supported)',
    modalSeqPlaceholder: '>Custom_Locus\nTGGGGAGGGTGGGGAGGGTGGGGAAGGT...',
    modalSampleBtn: 'Load Sample Hybrid Sequence',
    modalCancel: 'Cancel',
    modalAnalyze: 'Analyze & Scan',
    errTooShort: 'Sequence must be at least 80 nucleotides long.',
    errTooLong: 'Sequence cannot exceed 2000 nucleotides for interactive real-time rendering.',
    errInvalidChars: 'Invalid characters detected. Use only A, C, G, T (and optional FASTA > header line).',

    // Methodology Section
    methodTitle: 'Biophysical Methodology & Literature References',
    methodIntro: 'NonB-Radar computes sequence propensity to depart from canonical Watson–Crick B-DNA into alternative secondary structures (Non-B DNA) in real time using four independent biophysical algorithms coupled with transcriptional supercoiling thermodynamics.',
    methodG4Title: '1. G4Hunter Sliding-Window Algorithm',
    methodG4Body: 'Each consecutive G-run is scored +1, +2, +3, or +4 per base; C-runs receive -1, -2, -3, or -4 (A/T = 0). 25-nt sliding windows with |G4H| ≥ threshold are called as G-Quadruplexes and cross-annotated against canonical G{3,}N{1,7}G{3,}N{1,7}G{3,}N{1,7}G{3,} motifs.',
    methodRLTitle: '2. R-Loop Forming Sequence (RLFS) & GC-Skew',
    methodRLBody: 'Combines 40-nt sliding-window GC-Skew = (G − C)/(G + C) with R-Loop Initiation Zones (RIZ: ≥3 GGG+ clusters) linked within 15 nt to a G-rich Elongation Zone (REZ: G% ≥ 40%, GC-Skew ≥ 0.20).',
    methodZTitle: '3. Z-DNA Alternating Purine–Pyrimidine (RY)n Scanner',
    methodZBody: 'Scores consecutive alternating purine–pyrimidine dinucleotide transitions favoring left-handed Z-DNA (CG/GC: +2.2, CA/TG/GT/AC: +1.1, TA/AT: +0.4) to identify uninterrupted (RY)n tracts ≥ 10 nt.',
    methodCrTitle: '4. Cruciform Hairpins & Superhelical Thermodynamics (σ)',
    methodCrBody: 'Detects inverted repeats (stem ≥ 6 bp, loop 0–8 nt) capable of cruciform extrusion. Negative supercoiling (σ) behind RNAPII reduces free-energy barriers (ΔG_eff = ΔG₀ − K_sc·|σ|), yielding continuous Boltzmann extrusion probabilities.',
    refsTitle: 'Key Literature References',

    // Footer
    footerNote: '100% client-side computational genomics engine · Zero server dependency',

    // Presets
    presets: {
      cmyc_nhe: {
        name: 'Human c-MYC Oncogene Promoter (NHE III₁ Pu27 G4)',
        shortName: 'c-MYC NHE III₁',
        locus: 'chr8:127,735,910–127,736,197 (hg38)',
        description: 'Iconic 27-nt Pu27 G-Quadruplex transcriptional switch controlling 80–90% of c-MYC expression, embedded in flanking Z-DNA & regulatory promoter context.'
      },
      tert_prom: {
        name: 'Human TERT Telomerase Promoter (Tandem G4 Cluster)',
        shortName: 'TERT Promoter',
        locus: 'chr5:1,295,040–1,295,339 (hg38)',
        description: 'Dense consecutive G-tract array forming stacked tandem G-Quadruplexes across the human telomerase core promoter and somatic hotspot locus.'
      },
      human_telomere: {
        name: 'Human Telomeric Repeat ((TTAGGG)n & TVRs)',
        shortName: 'Human Telomere',
        locus: 'Chromosomal Terminus (Telomeric Array)',
        description: 'Classic high-density (TTAGGG)n repeats and proximal telomeric variant repeats (TTAGGGG), generating sustained G4Hunter peaks above 2.0.'
      },
      rloop_actb: {
        name: 'Human ACTB / SNRPN R-Loop Hotspot',
        shortName: 'ACTB / SNRPN R-Loop',
        locus: 'chr7:5,526,980–5,527,291 (hg38)',
        description: 'Canonical transcriptional R-loop locus featuring steep positive GC-skew, multi-cluster GGG+ initiation zone (RIZ), and G-rich elongation zone (REZ).'
      },
      fragile_mixed: {
        name: 'Fragile Site Mosaic (G4 + Z-DNA + Cruciform + R-Loop)',
        shortName: 'Fragile Site Mosaic',
        locus: 'Synthetic Comparative Fragility Locus',
        description: 'Benchmark genomic fragile-site locus showcasing all four Non-B DNA topologies (G4, Z-DNA, Cruciform, and R-Loop) side by side.'
      }
    }
  }
};

export function createTranslator(lang = 'tr') {
  const dict = I18N[lang] || I18N.tr;
  return function t(key) {
    const parts = key.split('.');
    let cur = dict;
    for (const p of parts) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, p)) {
        cur = cur[p];
      } else {
        return key;
      }
    }
    return cur;
  };
}
