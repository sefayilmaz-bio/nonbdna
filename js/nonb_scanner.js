/**
 * NonB-Radar — Real Biophysical Non-B DNA Scanning & Superhelical Stress Engine
 *
 * Implements 4 authentic structural DNA algorithms:
 *  1. G4Hunter Sliding-Window Algorithm (Bedrat et al., Nucleic Acids Res. 2016) + Canonical PQS Regex
 *  2. R-Loop Forming Sequence (RLFS) & GC-Skew Scanner (Ginno et al., Mol Cell 2012)
 *  3. Z-DNA Alternating Purine-Pyrimidine (RY)n Propensity Scanner
 *  4. Cruciform / Inverted Repeat Hairpin Scanner
 *  + Transcriptional Superhelical Stress (sigma) Free-Energy & Extrusion Probability Model
 *  + Targeted One-Click Hotspot Mutation Stabilizer
 */

export const NONB_COLORS = {
  G4: '#D97706',
  RLOOP: '#E11D48',
  ZDNA: '#7C3AED',
  CRUCIFORM: '#0D9488'
};

const COMPLEMENT = { A: 'T', T: 'A', C: 'G', G: 'C' };

export function cleanSequence(raw) {
  const lines = String(raw || '').split(/\r?\n/);
  const seqLines = lines.filter((line) => !line.trim().startsWith('>'));
  return seqLines.join('').replace(/\s+/g, '').toUpperCase();
}

export function validateSequence(seq) {
  if (seq.length < 80) return { valid: false, errorKey: 'errTooShort' };
  if (seq.length > 2000) return { valid: false, errorKey: 'errTooLong' };
  if (/[^ACGT]/.test(seq)) return { valid: false, errorKey: 'errInvalidChars' };
  return { valid: true, errorKey: null };
}

export function reverseComplement(str) {
  let out = '';
  for (let i = str.length - 1; i >= 0; i--) {
    out += COMPLEMENT[str[i]] || 'N';
  }
  return out;
}

/**
 * 1. G4Hunter Per-Base Scoring & Sliding Window (Bedrat et al., NAR 2016)
 * Exact run rules: G=+1, GG=+2, GGG=+3, GGGG+=+4; C=-1, CC=-2, CCC=-3, CCCC+=-4; A/T=0
 */
export function computeG4HunterBaseScores(seq) {
  const n = seq.length;
  const scores = new Float64Array(n);
  let i = 0;
  while (i < n) {
    const ch = seq[i];
    if (ch === 'G' || ch === 'C') {
      let j = i;
      while (j < n && seq[j] === ch) j++;
      const runLen = j - i;
      const mag = Math.min(runLen, 4);
      const val = ch === 'G' ? mag : -mag;
      for (let k = i; k < j; k++) scores[k] = val;
      i = j;
    } else {
      scores[i] = 0;
      i++;
    }
  }
  return scores;
}

export function scanG4Hunter(seq, threshold = 1.2, sigma = -0.055, windowSize = 25) {
  const n = seq.length;
  const baseScores = computeG4HunterBaseScores(seq);
  const w = Math.min(windowSize, n);
  const half = Math.floor(w / 2);

  // Prefix sum for O(n) exact sliding window averages
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + baseScores[i];

  // Centered per-base G4Hunter profile for plotting
  const profile = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, Math.min(n - w, i - half));
    const e = s + w;
    profile[i] = (prefix[e] - prefix[s]) / (e - s);
  }

  // Exact Bedrat et al. sliding window evaluation over all start positions [0 .. n - w]
  // Slight biophysical supercoiling sensitivity modulates marginal calls at extreme |sigma|
  const sigmaShift = (Math.abs(sigma) - 0.055) * 1.1; // ~ -0.06 at sigma=0, +0.05 at sigma=-0.10
  const effectiveThreshold = Math.max(0.75, threshold - sigmaShift);

  const rawWindows = [];
  for (let s = 0; s <= n - w; s++) {
    const mean = (prefix[s + w] - prefix[s]) / w;
    if (Math.abs(mean) >= effectiveThreshold) {
      rawWindows.push({ start: s, end: s + w, score: mean, strand: mean >= 0 ? '+' : '-' });
    }
  }

  // Merge overlapping windows of the same strand polarity, then trim non-G (or non-C) flanking edges
  const merged = [];
  for (const win of rawWindows) {
    const last = merged[merged.length - 1];
    if (last && last.strand === win.strand && win.start <= last.end) {
      last.end = Math.max(last.end, win.end);
      if (Math.abs(win.score) > Math.abs(last.peakScore)) {
        last.peakScore = win.score;
      }
    } else {
      merged.push({
        start: win.start,
        end: win.end,
        strand: win.strand,
        peakScore: win.score
      });
    }
  }

  // Canonical PQS regexes on both strands
  const canonicalPlusRe = /G{3,}[ACGT]{1,7}G{3,}[ACGT]{1,7}G{3,}[ACGT]{1,7}G{3,}/g;
  const canonicalMinusRe = /C{3,}[ACGT]{1,7}C{3,}[ACGT]{1,7}C{3,}[ACGT]{1,7}C{3,}/g;

  const motifs = [];
  for (const m of merged) {
    const targetBase = m.strand === '+' ? 'G' : 'C';
    let s = m.start;
    let e = m.end;
    while (s < e - 1 && seq[s] !== targetBase) s++;
    while (e > s + 1 && seq[e - 1] !== targetBase) e--;
    if (e - s < 12) continue;

    const subSeq = seq.slice(s, e);
    const meanScore = (prefix[e] - prefix[s]) / (e - s);
    canonicalPlusRe.lastIndex = 0;
    canonicalMinusRe.lastIndex = 0;
    const isCanonical = m.strand === '+'
      ? canonicalPlusRe.test(subSeq)
      : canonicalMinusRe.test(subSeq);

    // Count distinct G3+ (or C3+) tracts inside the region
    const tractRe = m.strand === '+' ? /G{3,}/g : /C{3,}/g;
    const tracts = (subSeq.match(tractRe) || []).length;

    motifs.push({
      type: 'G4',
      start: s,
      end: e,
      length: e - s,
      strand: m.strand,
      score: Number(m.peakScore.toFixed(2)),
      absScore: Number(Math.abs(m.peakScore).toFixed(2)),
      meanScore: Number(meanScore.toFixed(2)),
      canonical: isCanonical,
      tracts,
      sequence: subSeq,
      subtypeKey: isCanonical ? 'subCanonicalG4' : 'subNonCanonicalG4'
    });
  }

  // Also ensure any strict canonical PQS not captured above (e.g. high threshold edge case) is checked if within threshold - 0.15
  const addCanonicalMatches = (regex, strand) => {
    regex.lastIndex = 0;
    let match;
    while ((match = regex.exec(seq)) !== null) {
      const s = match.index;
      const e = s + match[0].length;
      const overlaps = motifs.some((ex) => ex.strand === strand && Math.min(ex.end, e) - Math.max(ex.start, s) > 8);
      if (!overlaps) {
        const mean = (prefix[e] - prefix[s]) / (e - s);
        if (Math.abs(mean) >= Math.max(0.85, effectiveThreshold - 0.15)) {
          const tractRe = strand === '+' ? /G{3,}/g : /C{3,}/g;
          motifs.push({
            type: 'G4',
            start: s,
            end: e,
            length: e - s,
            strand,
            score: Number(mean.toFixed(2)),
            absScore: Number(Math.abs(mean).toFixed(2)),
            meanScore: Number(mean.toFixed(2)),
            canonical: true,
            tracts: (match[0].match(tractRe) || []).length,
            sequence: match[0],
            subtypeKey: 'subCanonicalG4'
          });
        }
      }
    }
  };
  addCanonicalMatches(canonicalPlusRe, '+');
  addCanonicalMatches(canonicalMinusRe, '-');

  motifs.sort((a, b) => a.start - b.start);

  return { profile, baseScores, motifs, effectiveThreshold };
}

/**
 * 2. R-Loop Forming Sequence (RLFS) & GC-Skew Scanner (Ginno et al., Mol Cell 2012)
 * Computes 40-nt sliding-window GC-Skew = (G - C) / (G + C)
 * Detects RIZ (>=3 G3+ clusters) followed within 0..15 nt by G-rich REZ (G% >= 40%, GC-Skew >= 0.20)
 */
export function scanRLoops(seq, windowSize = 40) {
  const n = seq.length;
  const w = Math.min(windowSize, n);
  const half = Math.floor(w / 2);

  const prefG = new Int32Array(n + 1);
  const prefC = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    prefG[i + 1] = prefG[i] + (seq[i] === 'G' ? 1 : 0);
    prefC[i + 1] = prefC[i] + (seq[i] === 'C' ? 1 : 0);
  }

  const gcSkewProfile = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, Math.min(n - w, i - half));
    const e = s + w;
    const g = prefG[e] - prefG[s];
    const c = prefC[e] - prefC[s];
    gcSkewProfile[i] = g + c > 0 ? (g - c) / (g + c) : 0;
  }

  const motifs = [];

  // Scan both '+' strand (G-rich RNA:DNA hybrid) and '-' strand (C-rich coding -> G-rich antisense)
  const scanStrandRLFS = (strand) => {
    const clusterRe = strand === '+' ? /G{3,}/g : /C{3,}/g;
    const clusters = [];
    let m;
    while ((m = clusterRe.exec(seq)) !== null) {
      clusters.push({ start: m.index, end: m.index + m[0].length });
    }
    if (clusters.length < 3) return;

    // Group clusters separated by <= 12 nt into candidate RIZs (>= 3 clusters)
    const rizCandidates = [];
    let groupStart = 0;
    for (let i = 1; i <= clusters.length; i++) {
      const broken = i === clusters.length || (clusters[i].start - clusters[i - 1].end > 12);
      if (broken) {
        const count = i - groupStart;
        if (count >= 3) {
          rizCandidates.push({
            start: clusters[groupStart].start,
            end: clusters[i - 1].end,
            clusters: count
          });
        }
        groupStart = i;
      }
    }

    for (const riz of rizCandidates) {
      // Search for REZ starting within 0..15 nt downstream of RIZ (or upstream for '-' strand)
      let bestRez = null;
      const minRezLen = 40;
      const maxRezLen = 150;

      if (strand === '+') {
        for (let linker = 0; linker <= 15; linker++) {
          const rezStart = riz.end + linker;
          if (rezStart + minRezLen > n) break;
          // Grow REZ as long as cumulative G% >= 0.40 and GC-Skew >= 0.20
          let validEnd = -1;
          for (let rezEnd = rezStart + minRezLen; rezEnd <= Math.min(n, rezStart + maxRezLen); rezEnd++) {
            const len = rezEnd - rezStart;
            const g = prefG[rezEnd] - prefG[rezStart];
            const c = prefC[rezEnd] - prefC[rezStart];
            const gFrac = g / len;
            const skew = g + c > 0 ? (g - c) / (g + c) : 0;
            // Check local trailing 20 nt still maintains enrichment
            const tailS = Math.max(rezStart, rezEnd - 20);
            const tg = prefG[rezEnd] - prefG[tailS];
            const tc = prefC[rezEnd] - prefC[tailS];
            const tailG = tg / (rezEnd - tailS);
            const tailSkew = tg + tc > 0 ? (tg - tc) / (tg + tc) : 0;

            if (gFrac >= 0.40 && skew >= 0.20 && tailG >= 0.25 && tailSkew >= 0.05) {
              validEnd = rezEnd;
            } else if (validEnd !== -1 && tailG < 0.22) {
              break;
            }
          }
          if (validEnd !== -1) {
            const len = validEnd - rezStart;
            const g = prefG[validEnd] - prefG[rezStart];
            const c = prefC[validEnd] - prefC[rezStart];
            const gPct = (g / len) * 100;
            const skew = (g - c) / Math.max(1, g + c);
            if (!bestRez || len * skew > bestRez.len * bestRez.skew) {
              bestRez = { start: rezStart, end: validEnd, len, gPct, skew, linker };
            }
          }
        }
      } else {
        // Antisense strand: REZ extends upstream of RIZ (5' -> 3' on '-' strand)
        for (let linker = 0; linker <= 15; linker++) {
          const rezEnd = riz.start - linker;
          if (rezEnd - minRezLen < 0) break;
          let validStart = -1;
          for (let rezStart = rezEnd - minRezLen; rezStart >= Math.max(0, rezEnd - maxRezLen); rezStart--) {
            const len = rezEnd - rezStart;
            const g = prefG[rezEnd] - prefG[rezStart];
            const c = prefC[rezEnd] - prefC[rezStart];
            const cFrac = c / len;
            const skew = g + c > 0 ? (c - g) / (g + c) : 0; // positive from '-' strand perspective
            const headE = Math.min(rezEnd, rezStart + 20);
            const hg = prefG[headE] - prefG[rezStart];
            const hc = prefC[headE] - prefC[rezStart];
            const headC = hc / (headE - rezStart);
            if (cFrac >= 0.40 && skew >= 0.20 && headC >= 0.25) {
              validStart = rezStart;
            } else if (validStart !== -1 && headC < 0.22) {
              break;
            }
          }
          if (validStart !== -1) {
            const len = rezEnd - validStart;
            const g = prefG[rezEnd] - prefG[validStart];
            const c = prefC[rezEnd] - prefC[validStart];
            const cPct = (c / len) * 100;
            const skew = (c - g) / Math.max(1, g + c);
            if (!bestRez || len * skew > bestRez.len * bestRez.skew) {
              bestRez = { start: validStart, end: rezEnd, len, gPct: cPct, skew, linker };
            }
          }
        }
      }

      if (bestRez) {
        const s = Math.min(riz.start, bestRez.start);
        const e = Math.max(riz.end, bestRez.end);
        // Merge if overlapping with an existing RLFS on same strand
        const existing = motifs.find((ex) => ex.strand === strand && Math.min(ex.end, e) - Math.max(ex.start, s) > 15);
        const rlfsScore = Number((bestRez.skew * 2.2 + (bestRez.gPct / 100) * 1.5 + Math.min(riz.clusters, 6) * 0.2).toFixed(2));
        if (existing) {
          existing.start = Math.min(existing.start, s);
          existing.end = Math.max(existing.end, e);
          existing.length = existing.end - existing.start;
          existing.sequence = seq.slice(existing.start, existing.end);
          existing.score = Math.max(existing.score, rlfsScore);
        } else {
          motifs.push({
            type: 'RLOOP',
            start: s,
            end: e,
            length: e - s,
            strand,
            score: rlfsScore,
            gcSkew: Number((strand === '+' ? bestRez.skew : -bestRez.skew).toFixed(2)),
            gPercent: Number(bestRez.gPct.toFixed(1)),
            rizStart: riz.start,
            rizEnd: riz.end,
            rizClusters: riz.clusters,
            rezStart: bestRez.start,
            rezEnd: bestRez.end,
            sequence: seq.slice(s, e),
            subtypeKey: 'subRLFS'
          });
        }
      }
    }
  };

  scanStrandRLFS('+');
  scanStrandRLFS('-');
  motifs.sort((a, b) => a.start - b.start);

  return { gcSkewProfile, motifs };
}

/**
 * 3. Z-DNA Propensity Scanner (Alternating Purine–Pyrimidine Tracts)
 * Dinucleotide weights: CG/GC = +2.2, CA/TG/GT/AC = +1.1, TA/AT = +0.4
 * Detects alternating (RY)n stretches >= 10 nt favored under negative supercoiling.
 */
const Z_DINUC_WEIGHT = {
  CG: 2.2, GC: 2.2,
  CA: 1.1, TG: 1.1, GT: 1.1, AC: 1.1,
  TA: 0.4, AT: 0.4
};

function isPurine(ch) {
  return ch === 'A' || ch === 'G';
}

export function scanZDNA(seq) {
  const n = seq.length;
  const stepWeights = new Float64Array(Math.max(0, n - 1));
  for (let i = 0; i < n - 1; i++) {
    const dinuc = seq[i] + seq[i + 1];
    stepWeights[i] = Z_DINUC_WEIGHT[dinuc] || 0;
  }

  // Smooth 10-bp per-base Z-DNA propensity profile (0 .. ~2.2 scale)
  const zProfile = new Float64Array(n);
  const w = 10;
  const half = 5;
  for (let i = 0; i < n; i++) {
    const s = Math.max(0, i - half);
    const e = Math.min(n - 1, s + w);
    let sum = 0;
    let altCount = 0;
    for (let k = s; k < e; k++) {
      if (stepWeights[k] > 0) {
        sum += stepWeights[k];
        altCount++;
      } else {
        sum -= 0.45;
      }
    }
    const avg = e > s ? Math.max(0, sum / (e - s)) : 0;
    zProfile[i] = altCount >= Math.floor((e - s) * 0.7) ? avg : avg * 0.35;
  }

  // Detect uninterrupted alternating (RY)n stretches >= 10 nt with sufficient CG/CA propensity
  const motifs = [];
  let i = 0;
  while (i < n - 1) {
    if (isPurine(seq[i]) !== isPurine(seq[i + 1])) {
      let j = i + 1;
      let totalWeight = stepWeights[i];
      let cgSteps = (seq[i] + seq[i + 1] === 'CG' || seq[i] + seq[i + 1] === 'GC') ? 1 : 0;
      while (j < n - 1 && isPurine(seq[j]) !== isPurine(seq[j + 1])) {
        totalWeight += stepWeights[j];
        const dn = seq[j] + seq[j + 1];
        if (dn === 'CG' || dn === 'GC') cgSteps++;
        j++;
      }
      const len = j - i + 1;
      const steps = len - 1;
      const meanWeight = totalWeight / steps;

      // Require >= 10 nt and meaningful Z-forming dinucleotide score (prevents pure ATAT noise unless very long)
      if (len >= 10 && totalWeight >= 10.5 && meanWeight >= 0.95) {
        motifs.push({
          type: 'ZDNA',
          start: i,
          end: j + 1,
          length: len,
          strand: '±',
          score: Number(totalWeight.toFixed(1)),
          meanWeight: Number(meanWeight.toFixed(2)),
          cgFraction: Number(((cgSteps / steps) * 100).toFixed(0)),
          sequence: seq.slice(i, j + 1),
          subtypeKey: 'subZDNA'
        });
      }
      i = j + 1;
    } else {
      i++;
    }
  }

  return { zProfile, motifs };
}

/**
 * 4. Cruciform / Inverted Repeat Scanner
 * Finds exact or near-exact inverted repeats (stem >= 6 bp, loop 0..8 nt)
 * capable of extruding into paired hairpins under negative torsional stress.
 */
export function scanCruciforms(seq, minStem = 6, maxLoop = 8) {
  const n = seq.length;
  const cruciformProfile = new Float64Array(n);
  const candidates = [];

  // Enumerate hairpin centers (loopStart .. loopEnd) and expand stems outward
  for (let loopStart = minStem; loopStart <= n - minStem; loopStart++) {
    for (let loopLen = 0; loopLen <= maxLoop; loopLen++) {
      const loopEnd = loopStart + loopLen;
      if (loopEnd + minStem > n) break;

      let left = loopStart - 1;
      let right = loopEnd;
      let stemLen = 0;
      let mismatches = 0;
      let bestStem = 0;
      let bestMismatches = 0;

      while (left >= 0 && right < n) {
        const isPair = COMPLEMENT[seq[left]] === seq[right];
        if (isPair) {
          stemLen++;
          // Valid stem end must be exact Watson-Crick pair
          if (stemLen >= minStem && (mismatches === 0 || (mismatches === 1 && stemLen >= 9))) {
            bestStem = stemLen;
            bestMismatches = mismatches;
          }
        } else {
          // Allow at most 1 internal mismatch only if already >= 3 paired bp from loop
          if (mismatches === 0 && stemLen >= 3 && left > 0 && right < n - 1 && COMPLEMENT[seq[left - 1]] === seq[right + 1]) {
            mismatches++;
            stemLen++;
          } else {
            break;
          }
        }
        left--;
        right++;
      }

      if (bestStem >= minStem) {
        const start = loopStart - bestStem;
        const end = loopEnd + bestStem;
        const sub = seq.slice(start, end);
        // Filter out pure homopolymers or alternating RY/CG Z-DNA tracts (which prefer Z-DNA over cruciform extrusion)
        const arm = seq.slice(start, loopStart);
        const uniqueBases = new Set(arm.split('')).size;
        const isPureAlt = /^(AT|TA)+$/.test(sub) || /^(CG|GC)+$/.test(sub);
        let altTransitions = 0;
        let cgSteps = 0;
        for (let t = 0; t < sub.length - 1; t++) {
          if (isPurine(sub[t]) !== isPurine(sub[t + 1])) altTransitions++;
          const dn = sub[t] + sub[t + 1];
          if (dn === 'CG' || dn === 'GC') cgSteps++;
        }
        const altFrac = altTransitions / Math.max(1, sub.length - 1);
        const cgStepFrac = cgSteps / Math.max(1, sub.length - 1);
        if (uniqueBases < 3 || isPureAlt || (altFrac >= 0.85 && cgStepFrac >= 0.45)) continue;

        const gcCount = (arm.match(/[GC]/g) || []).length;
        const gcFrac = gcCount / arm.length;
        // Thermodynamic cruciform score favors longer stems, short loops (3-6 nt optimal), and balanced GC
        const loopPenalty = Math.abs(loopLen - 4) * 0.25;
        const score = Number((bestStem * (1.1 + gcFrac * 0.45) - bestMismatches * 2.2 - loopPenalty).toFixed(1));

        if (score >= 7.2) {
          candidates.push({
            type: 'CRUCIFORM',
            start,
            end,
            length: end - start,
            strand: '±',
            stemLen: bestStem,
            loopLen,
            mismatches: bestMismatches,
            score,
            leftArm: seq.slice(start, loopStart),
            loopSeq: seq.slice(loopStart, loopEnd),
            rightArm: seq.slice(loopEnd, end),
            sequence: sub,
            subtypeKey: bestMismatches === 0 ? 'subCruciformExact' : 'subCruciformNear'
          });
        }
      }
    }
  }

  // Non-maximum suppression: keep strongest non-overlapping cruciforms
  candidates.sort((a, b) => b.score - a.score || b.stemLen - a.stemLen);
  const motifs = [];
  for (const c of candidates) {
    const overlaps = motifs.some((ex) => Math.min(ex.end, c.end) - Math.max(ex.start, c.start) > 2);
    if (!overlaps) {
      motifs.push(c);
      for (let k = c.start; k < c.end; k++) {
        // Profile peaks across stem arms and dips slightly in apical loop
        const inLoop = k >= c.start + c.stemLen && k < c.end - c.stemLen;
        const val = inLoop ? c.score * 0.45 : c.score;
        if (val > cruciformProfile[k]) cruciformProfile[k] = val;
      }
    }
  }

  motifs.sort((a, b) => a.start - b.start);
  return { cruciformProfile, motifs };
}

/**
 * Superhelical Tension (sigma) Free-Energy & Extrusion Probability Model
 * Negative supercoiling behind elongating RNAPII lowers ΔG_extrusion:
 *   ΔG_eff = ΔG_0 - K_sc * |sigma| * classSensitivity
 *   P_extrusion = 1 / (1 + exp(ΔG_eff / RT))   (RT = 0.616 kcal/mol at 310 K)
 */
const RT_37C = 0.616;

function annotateThermodynamics(motif, sigma) {
  const absSigma = Math.abs(sigma);
  let deltaG0 = 2.0; // Base free energy penalty at relaxed sigma = 0 (kcal/mol)
  let torsionGain = 65.0; // Supercoiling stabilization slope (kcal/mol per unit |sigma|)

  if (motif.type === 'G4') {
    // High G4Hunter score lowers intrinsic G4 folding free energy; canonical quartets fold even at modest |sigma|
    const scoreBoost = (motif.absScore - 1.1) * 3.1 + (motif.canonical ? 1.15 : 0);
    deltaG0 = 2.9 - scoreBoost;
    torsionGain = 52.0 + Math.min(motif.length, 45) * 0.45;
  } else if (motif.type === 'RLOOP') {
    // R-loops strongly depend on transcriptional supercoiling behind RNAPII
    deltaG0 = 4.6 - motif.score * 0.85;
    torsionGain = 78.0 + Math.min(motif.length, 130) * 0.18;
  } else if (motif.type === 'ZDNA') {
    // Z-DNA has the largest twist unwinding per bp (-1.78 turns/10 bp): steep sigmoidal switch under negative sigma!
    deltaG0 = 6.2 - Math.min(motif.score, 40) * 0.12;
    torsionGain = 115.0 + Math.min(motif.length, 28) * 1.1;
  } else if (motif.type === 'CRUCIFORM') {
    // Cruciform extrusion requires high initiation energy (nucleation) overcome by negative supercoiling
    deltaG0 = 5.9 - motif.stemLen * 0.28 + motif.mismatches * 1.3;
    torsionGain = 92.0 + motif.stemLen * 1.5;
  }

  const deltaGEff = deltaG0 - torsionGain * absSigma;
  const prob = 1 / (1 + Math.exp(deltaGEff / RT_37C));

  return {
    ...motif,
    deltaG0: Number(deltaG0.toFixed(2)),
    deltaGEff: Number(deltaGEff.toFixed(2)),
    extrusionProb: Number(Math.max(0.01, Math.min(0.99, prob)).toFixed(3))
  };
}

/**
 * Full Non-B DNA Biophysical Scan Pipeline
 */
export function runNonBScan(seq, options = {}) {
  const sigma = typeof options.sigma === 'number' ? options.sigma : -0.055;
  const g4Threshold = typeof options.g4Threshold === 'number' ? options.g4Threshold : 1.2;
  const enabledClasses = options.enabledClasses || {
    G4: true,
    RLOOP: true,
    ZDNA: true,
    CRUCIFORM: true
  };

  const g4Res = scanG4Hunter(seq, g4Threshold, sigma, 25);
  const rloopRes = scanRLoops(seq, 40);
  const zdnaRes = scanZDNA(seq);
  const crucRes = scanCruciforms(seq, 6, 8);

  const allRaw = [
    ...g4Res.motifs,
    ...rloopRes.motifs,
    ...zdnaRes.motifs,
    ...crucRes.motifs
  ];

  // Annotate thermodynamics and assign stable unique IDs
  const allMotifs = allRaw
    .map((m) => annotateThermodynamics(m, sigma))
    .sort((a, b) => a.start - b.start || a.type.localeCompare(b.type))
    .map((m, idx) => ({ ...m, id: `${m.type}_${m.start}_${m.end}_${idx}` }));

  const visibleMotifs = allMotifs.filter((m) => enabledClasses[m.type]);

  // Compute Peak G4Hunter score across entire sequence
  let peakG4Signed = 0;
  let peakG4Pos = 0;
  for (let i = 0; i < g4Res.profile.length; i++) {
    if (Math.abs(g4Res.profile[i]) > Math.abs(peakG4Signed)) {
      peakG4Signed = g4Res.profile[i];
      peakG4Pos = i;
    }
  }

  // Class counts & nucleotide coverage
  const counts = { G4: 0, RLOOP: 0, ZDNA: 0, CRUCIFORM: 0 };
  const classCoverageSets = { G4: new Set(), RLOOP: new Set(), ZDNA: new Set(), CRUCIFORM: new Set() };
  const unionCoverage = new Set();
  let activeExtrudedCount = 0;

  for (const m of visibleMotifs) {
    counts[m.type]++;
    if (m.extrusionProb >= 0.5) activeExtrudedCount++;
    for (let k = m.start; k < m.end; k++) {
      classCoverageSets[m.type].add(k);
      unionCoverage.add(k);
    }
  }

  // Dominant topology by weighted extruded burden (coverage * mean extrusion probability + motif salience)
  let dominantType = 'NONE';
  let dominantScore = 0;
  let dominantCoveragePct = 0;
  for (const cls of ['G4', 'RLOOP', 'ZDNA', 'CRUCIFORM']) {
    const classMotifs = visibleMotifs.filter((m) => m.type === cls);
    if (classMotifs.length === 0) continue;
    const meanP = classMotifs.reduce((acc, m) => acc + m.extrusionProb, 0) / classMotifs.length;
    const covFrac = classCoverageSets[cls].size / Math.max(1, seq.length);
    const weight = (cls === 'G4' ? 1.25 : cls === 'ZDNA' || cls === 'CRUCIFORM' ? 1.35 : 0.95);
    const rankScore = (covFrac * 100 * weight + classMotifs.length * 4.5) * (0.4 + 0.6 * meanP);
    if (rankScore > dominantScore) {
      dominantScore = rankScore;
      dominantType = cls;
      dominantCoveragePct = Number(((classCoverageSets[cls].size / Math.max(1, seq.length)) * 100).toFixed(1));
    }
  }

  // Replication Fork Stalling Risk (0–100)
  // Biophysical hazard model: combines extruded structural obstacle weights, motif clustering, peak G4 stability, and supercoiling stress
  const classHazardWeight = { G4: 18, RLOOP: 24, ZDNA: 14, CRUCIFORM: 17 };
  let rawHazard = 0;
  for (const m of visibleMotifs) {
    const strength = m.type === 'G4'
      ? Math.min(2.2, m.absScore / 1.25)
      : m.type === 'RLOOP'
        ? Math.min(2.0, m.score / 1.8)
        : m.type === 'ZDNA'
          ? Math.min(1.8, m.score / 18)
          : Math.min(1.9, m.score / 11);
    rawHazard += classHazardWeight[m.type] * strength * (0.18 + 0.82 * m.extrusionProb);
  }
  // Synergy bonus when multiple Non-B classes coexist (replication-transcription collision hotspot)
  const activeClassTypes = Object.values(counts).filter((c) => c > 0).length;
  if (activeClassTypes >= 2) rawHazard += (activeClassTypes - 1) * 7.5 * (0.35 + Math.abs(sigma) * 6.5);
  // Subtle baseline hazard from high sub-threshold peak G4Hunter
  rawHazard += Math.max(0, Math.abs(peakG4Signed) - 1.0) * 6.0;

  // Smooth saturating transform into 0..100
  const forkRisk = visibleMotifs.length === 0 && Math.abs(peakG4Signed) < 0.9
    ? Math.round(Math.min(12, Math.abs(sigma) * 60 + Math.abs(peakG4Signed) * 5))
    : Math.round(Math.min(99, 100 * (1 - Math.exp(-rawHazard / 62))));

  const totalCoveragePct = Number(((unionCoverage.size / Math.max(1, seq.length)) * 100).toFixed(1));

  return {
    sequence: seq,
    length: seq.length,
    sigma,
    g4Threshold,
    effectiveG4Threshold: Number(g4Res.effectiveThreshold.toFixed(2)),
    profiles: {
      g4: g4Res.profile,
      g4Base: g4Res.baseScores,
      gcSkew: rloopRes.gcSkewProfile,
      zdna: zdnaRes.zProfile,
      cruciform: crucRes.cruciformProfile
    },
    allMotifs,
    motifs: visibleMotifs,
    kpis: {
      totalMotifs: visibleMotifs.length,
      activeExtruded: activeExtrudedCount,
      counts,
      peakG4Score: Number(peakG4Signed.toFixed(2)),
      peakG4Abs: Number(Math.abs(peakG4Signed).toFixed(2)),
      peakG4Pos,
      forkRisk,
      dominantType,
      dominantCoveragePct,
      totalCoveragePct
    }
  };
}

/**
 * Targeted One-Click Hotspot Disruptor ("Hotspotları Boz")
 * Applies minimal targeted nucleotide substitutions to break G-quartets, RIZ clusters,
 * alternating (RY)n Z-DNA runs, and cruciform inverted-repeat stems.
 */
export function disruptHotspots(seq, analysis) {
  const chars = seq.split('');
  const mutatedPositions = new Map();

  const mutatePos = (pos, newBase, reason, motifType) => {
    if (pos < 0 || pos >= chars.length) return;
    const oldBase = chars[pos];
    if (oldBase === newBase) return;
    chars[pos] = newBase;
    mutatedPositions.set(pos, { pos, from: seq[pos], to: newBase, reason, motifType });
  };

  // Run up to 2 passes to ensure deeply dense G4/R-loop arrays are cleanly stabilized with minimal edits
  let currentScan = analysis;
  for (let pass = 0; pass < 2; pass++) {
    for (const m of currentScan.motifs) {
      if (m.type === 'G4') {
        // Disrupt central base of every G3+ (or C3+) quartet run inside G4 motif
        const target = m.strand === '+' ? 'G' : 'C';
        const sub = m.strand === '+' ? 'A' : 'T';
        let i = m.start;
        while (i < m.end) {
          if (chars[i] === target) {
            let j = i;
            while (j < m.end && chars[j] === target) j++;
            const runLen = j - i;
            if (runLen >= 3) {
              // Break central guanine (or every 3rd base in long runs)
              for (let p = i + 1; p < j; p += 3) {
                mutatePos(p, sub, 'G-quartet core disruption', 'G4');
              }
            }
            i = j;
          } else {
            i++;
          }
        }
      } else if (m.type === 'RLOOP') {
        // Break GGG+ clusters in RIZ and reduce extreme G/C skew inside REZ
        const target = m.strand === '+' ? 'G' : 'C';
        const sub = m.strand === '+' ? 'T' : 'A';
        // Break RIZ G-clusters first
        let i = m.start;
        while (i < m.end) {
          if (chars[i] === target) {
            let j = i;
            while (j < m.end && chars[j] === target) j++;
            if (j - i >= 3) {
              mutatePos(i + Math.floor((j - i) / 2), sub, 'RLFS RIZ cluster disruption', 'RLOOP');
            }
            i = j;
          } else {
            i++;
          }
        }
      } else if (m.type === 'ZDNA') {
        // Break alternating purine-pyrimidine phase every 5 nt inside the tract
        for (let p = m.start + 3; p < m.end - 2; p += 5) {
          // Flip purine <-> pyrimidine so chars[p] matches chars[p-1] class
          const prevPur = isPurine(chars[p - 1]);
          const replacement = prevPur ? 'A' : 'T';
          if (chars[p] !== replacement) {
            mutatePos(p, replacement, 'Z-DNA (RY)n phase break', 'ZDNA');
          }
        }
      } else if (m.type === 'CRUCIFORM') {
        // Disrupt stem complementarity along the 5' arm at 2-3 evenly spaced sites
        const armStart = m.start;
        const step = Math.max(3, Math.floor(m.stemLen / 3));
        for (let offset = 2; offset < m.stemLen - 1; offset += step) {
          const p = armStart + offset;
          // Substitute with its own Watson-Crick complement on the same strand (guaranteed mismatch with opposite arm!)
          const replacement = COMPLEMENT[chars[p]] || 'A';
          mutatePos(p, replacement, 'Cruciform stem mismatch', 'CRUCIFORM');
        }
      }
    }

    const nextSeq = chars.join('');
    currentScan = runNonBScan(nextSeq, {
      sigma: analysis.sigma,
      g4Threshold: analysis.g4Threshold,
      enabledClasses: { G4: true, RLOOP: true, ZDNA: true, CRUCIFORM: true }
    });
    if (currentScan.motifs.length === 0) break;
  }

  return {
    mutatedSeq: chars.join(''),
    mutations: Array.from(mutatedPositions.values()).sort((a, b) => a.pos - b.pos)
  };
}

/**
 * Export Format Builders (.bed, .csv, .json, .fasta)
 */
export function exportToBED(analysis, locusName = 'NonB_Locus') {
  const chrom = locusName.replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 32) || 'NonB_Locus';
  const header = `track name="NonB-Radar_${chrom}" description="Non-B DNA Topology Calls (sigma=${analysis.sigma.toFixed(3)})" itemRgb="On"\n`;
  const rgbMap = {
    G4: '217,119,6',
    RLOOP: '225,29,72',
    ZDNA: '124,58,237',
    CRUCIFORM: '13,148,136'
  };
  const lines = analysis.motifs.map((m) => {
    const scoreInt = Math.min(1000, Math.round(m.extrusionProb * 1000));
    const strand = m.strand === '±' ? '.' : m.strand;
    const name = `${m.type}_P${Math.round(m.extrusionProb * 100)}`;
    return [chrom, m.start, m.end, name, scoreInt, strand, m.start, m.end, rgbMap[m.type]].join('\t');
  });
  return header + lines.join('\n') + '\n';
}

export function exportToCSV(analysis) {
  const rows = ['position_1based,base,g4hunter_base,g4hunter_w25,gc_skew_w40,zdna_propensity,cruciform_signal,overlapping_motifs'];
  const { sequence, profiles, motifs } = analysis;
  for (let i = 0; i < sequence.length; i++) {
    const tags = motifs
      .filter((m) => i >= m.start && i < m.end)
      .map((m) => m.type)
      .join('|') || 'B-DNA';
    rows.push([
      i + 1,
      sequence[i],
      profiles.g4Base[i],
      profiles.g4[i].toFixed(4),
      profiles.gcSkew[i].toFixed(4),
      profiles.zdna[i].toFixed(4),
      profiles.cruciform[i].toFixed(4),
      tags
    ].join(','));
  }
  return rows.join('\n') + '\n';
}

export function exportToJSON(analysis, meta = {}) {
  return JSON.stringify({
    tool: 'NonB-Radar',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    locus: meta,
    parameters: {
      superhelicalTensionSigma: analysis.sigma,
      g4HunterThreshold: analysis.g4Threshold,
      effectiveG4Threshold: analysis.effectiveG4Threshold
    },
    summaryKPIs: analysis.kpis,
    detectedMotifs: analysis.motifs
  }, null, 2);
}

export function exportToFASTA(seq, header = 'NonB_Radar_Sequence') {
  const cleanHeader = header.replace(/[\r\n]+/g, ' ').trim();
  const wrapped = seq.match(/.{1,60}/g) || [seq];
  return `>${cleanHeader} | length=${seq.length}bp\n${wrapped.join('\n')}\n`;
}
