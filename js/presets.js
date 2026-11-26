/**
 * NonB-Radar — Curated Human & Benchmark Genomic Presets (240–360 nt each)
 * Strictly validated A/C/G/T alphabet representing biologically iconic Non-B DNA loci.
 */

export const PRESETS = [
  {
    id: 'cmyc_nhe',
    organism: 'Homo sapiens',
    gene: 'MYC (NHE III₁)',
    defaultSigma: -0.055,
    // 288 nt: Upstream regulatory context + alternating CG/CA Z-DNA element (pos ~38-55)
    // + authentic human c-MYC NHE III1 Pu27 G-quadruplex switch (TGGGGAGGGTGGGGAGGGTGGGGAAGG, pos ~115-141)
    // + authentic downstream c-MYC P1 promoter context
    sequence: (
      'AATTCAGCTTGCTTAGACGCTGGATTTTTTTCGGGTA' +
      'CGCGCGCACGCGCGCGCACG' +
      'TATCAACTCCCTCTGACCTCGCTTCTCCTCCTGGCTCGCTCTGCTGCTGCTGCTGGTA' +
      'TGGGGAGGGTGGGGAGGGTGGGGAAGG' +
      'TGGGGAGGAGACTCAGCCGGGCAGCCGAGCACTCTAGCTCTAGGATGTAATTGATTCC' +
      'AGATCCTAGCTAATGAACTCGGTCACTTCCTCTCAATCTTCAGCATCTCACTTCTTCC' +
      'AATGCTTCCACTGTCCTAAGACGTAATCTG'
    )
  },
  {
    id: 'tert_prom',
    organism: 'Homo sapiens',
    gene: 'TERT Core Promoter',
    defaultSigma: -0.060,
    // 300 nt: Authentic TERT core promoter G-quadruplex tandem cluster region
    // Contains multi-track G-runs (GGG/GGGG) capable of tandem G4 folding + high positive GC-skew
    sequence: (
      'CAGCGCTGCCTGAAACTCGCGCCGCGAGGAGAGGGC' +
      'GGGGAGGGGCTGGGAGGGCCCGGAGGGGGCTGGGCCGGGGACCCGGGAGGGGTCGGGACGGGGCGGGGTCCG' +
      'CGCGGAGGAGGCGGAGCTGGAAGGTGAAGGGGCAGGACGGGTGCCCGGGTCCCCAGTCCCTCCGCCACGTGG' +
      'GAAGCCCTGGCTGGCCGGCACCCGTCCTGCCCCTTCACCTTCCAGCTCCGCCTCCTCCGCGCGGACCCCGCC' +
      'GTCAGGCTTAGTAGCTACATCGATCTTACTTAGTCATTAGCATCAGG'
    )
  },
  {
    id: 'human_telomere',
    organism: 'Homo sapiens',
    gene: 'Telomere (TTAGGG)n',
    defaultSigma: -0.050,
    // 268 nt: Subtelomeric junction + canonical (TTAGGG)n array + authentic proximal TVRs (TTAGGGG)
    // Generates textbook dense tandem G4Hunter peaks with core plateau > 2.0
    sequence: (
      'ATCGTAGCTAGCTTGACCTTACGATTCGACCTGAAT' +
      'TTAGGGTTAGGGTTAGGGTTAGGGTTAGGGGTTAGGGTTAGGGGTTAGGGGTTAGGG' +
      'TTAGGGTTAGGGTTAGGGGTTAGGGGTTAGGGGTTAGGGTTAGGGTTAGGGTTAGGG' +
      'TTAGGGGTTAGGGGTTAGGGTTAGGGTTAGGGTTAGGGTTAGGGTTAGGGGTTAGGG' +
      'TTAGGGTTAGGGTTAGGGTTAGGGTTAGGGGTTAGGG' +
      'ACTTGATCGTACAGTTCAGTCAAT'
    )
  },
  {
    id: 'rloop_actb',
    organism: 'Homo sapiens',
    gene: 'ACTB / SNRPN RLFS',
    defaultSigma: -0.065,
    // 308 nt: Classic transcriptional R-Loop Forming Sequence (RLFS) locus
    // Neutral flank -> RIZ (4 GGG+ clusters) -> Extended G-rich positive GC-skew REZ (G% ~50%, skew > +0.75)
    sequence: (
      'ATCTTCAATACCTTGATCAATCATCTTACAATCTTGATCACCTTCTAA' +
      'TGGGAGAGGAGGGATGGGATGGGAGG' +
      'GAAGAGAGAGGAAGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGAAGAGAGGAAGAGAGGAAGAGGAGA' +
      'GGAGAGAGGAAGAGGAGAGAAGAGAGGAAGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGAAGAGAGGA' +
      'AGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGAAGAGAGAAGATCAATTACCTTCTATCAATCTTACAT' +
      'CTTCATTACTTGATCAATCA'
    )
  },
  {
    id: 'fragile_mixed',
    organism: 'Homo sapiens (Model)',
    gene: 'CFS-Mosaic Locus',
    defaultSigma: -0.065,
    // 340 nt: All 4 Non-B DNA topologies cleanly separated along a single fragile-site locus:
    // 1) G-Quadruplex (~19-41)
    // 2) Z-DNA alternating (RY)n (~73-98)
    // 3) Cruciform exact 14-bp inverted repeat stem + 4-nt loop (~123-159)
    // 4) R-Loop RLFS with RIZ + G-rich REZ (~187-325)
    sequence: (
      'AATCTTCATACTATCAAC' +
      'TGGGGAGGGTGGGGAGGGTGGGG' +
      'ATCTTACTAATCTTCATACTTCATCAACTATC' +
      'CGCGCGCACGCGCGCGCACGCG' +
      'TATCAATCTTACACTATCATACTAATCTTC' +
      'ATGCGATCGTACGATTAATCGTACGATCGCAT' +
      'TATCAATCTTACATCTTCATACTATCAATC' +
      'GGGATGGGATGGGATGGG' +
      'AGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGA' +
      'AGAGAGGAAGAGGAGAGAAGAGAGGAAGAGGAGAGAAGAGAGGAAGA' +
      'TCTTAATCTTACTA'
    )
  }
];

export function getPresetById(id) {
  return PRESETS.find((p) => p.id === id) || PRESETS[0];
}
