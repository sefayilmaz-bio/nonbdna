/**
 * NonB-Radar — Main Application Controller
 * Coordinates bilingual i18n, real-time biophysical scanning, dual synchronized canvases,
 * interactive sequence base mutations, hotspot stabilization delta tracking, custom FASTA modal, & exports.
 */

import { createTranslator } from './i18n.js';
import { PRESETS, getPresetById } from './presets.js';
import {
  NONB_COLORS,
  cleanSequence,
  validateSequence,
  runNonBScan,
  disruptHotspots,
  exportToBED,
  exportToCSV,
  exportToJSON,
  exportToFASTA
} from './nonb_scanner.js';
import { TopologyCanvas } from './canvas_topology.js';
import { TracksCanvas } from './canvas_tracks.js';

const BASE_CYCLE = { A: 'C', C: 'G', G: 'T', T: 'A' };

const state = {
  lang: 'tr',
  presetId: 'cmyc_nhe',
  customLocusName: null,
  originalSeq: '',
  currentSeq: '',
  sigma: -0.055,
  g4Threshold: 1.2,
  enabledClasses: {
    G4: true,
    RLOOP: true,
    ZDNA: true,
    CRUCIFORM: true
  },
  analysis: null,
  baselineAnalysis: null, // Snapshot before hotspot mutation disruptor
  selectedMotifId: null,
  lastMutationDelta: null
};

let t = createTranslator(state.lang);
let topologyCanvas = null;
let tracksCanvas = null;

// Cached DOM Elements
const els = {};

function cacheElements() {
  const ids = [
    'langToggle', 'presetSelect', 'presetLocusMeta', 'presetDesc',
    'btnCustomInput', 'btnExportToggle', 'exportMenu',
    'kpiTotalValue', 'kpiTotalBadge',
    'kpiG4Value', 'kpiG4Badge',
    'kpiRiskValue', 'kpiRiskBadge', 'kpiRiskBar',
    'kpiDomValue', 'kpiDomBadge',
    'topologyCanvas', 'topologyTooltip', 'btnPlayPause',
    'tracksCanvas', 'tracksTooltip',
    'sigmaSlider', 'sigmaValue', 'sigmaStateBadge',
    'g4ThreshSlider', 'g4ThreshValue',
    'btnDisrupt', 'btnReset', 'mutationDeltaBanner',
    'inspectorBody', 'motifTableBody', 'motifTableCount',
    'sequenceGrid', 'seqMutCountBadge',
    'customModal', 'modalTitleInput', 'modalSeqInput', 'modalError',
    'btnModalSample', 'btnModalCancel', 'btnModalAnalyze', 'btnModalClose'
  ];
  for (const id of ids) els[id] = document.getElementById(id);
}

function init() {
  cacheElements();

  // Initialize dual synchronized HTML5 Canvas instruments
  topologyCanvas = new TopologyCanvas(els.topologyCanvas, els.topologyTooltip, {
    onSelectMotif: (id) => selectMotif(id),
    onHoverBp: (bp) => tracksCanvas && tracksCanvas.setExternalHoverPos(bp)
  });

  tracksCanvas = new TracksCanvas(els.tracksCanvas, els.tracksTooltip, {
    onSelectMotif: (id) => selectMotif(id),
    onHoverBp: (bp) => topologyCanvas && topologyCanvas.setExternalHoverPos(bp)
  });

  bindUIEvents();
  populatePresetSelect();
  applyLanguage();
  loadPreset(state.presetId);
}

function bindUIEvents() {
  // Language switch TR / EN
  els.langToggle.addEventListener('click', () => {
    state.lang = state.lang === 'tr' ? 'en' : 'tr';
    t = createTranslator(state.lang);
    applyLanguage();
    recomputeAndRender(false);
  });

  // Preset dropdown
  els.presetSelect.addEventListener('change', (e) => {
    loadPreset(e.target.value);
  });

  // Superhelical Tension (sigma) slider
  els.sigmaSlider.addEventListener('input', (e) => {
    state.sigma = parseFloat(e.target.value);
    els.sigmaValue.textContent = state.sigma.toFixed(3);
    recomputeAndRender(false);
  });

  // G4Hunter threshold slider
  els.g4ThreshSlider.addEventListener('input', (e) => {
    state.g4Threshold = parseFloat(e.target.value);
    els.g4ThreshValue.textContent = state.g4Threshold.toFixed(2);
    recomputeAndRender(false);
  });

  // Topology class filter pills
  document.querySelectorAll('.class-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cls = btn.dataset.class;
      state.enabledClasses[cls] = !state.enabledClasses[cls];
      btn.classList.toggle('active', state.enabledClasses[cls]);
      btn.setAttribute('aria-pressed', String(state.enabledClasses[cls]));
      recomputeAndRender(false);
    });
  });

  // Animation Play / Pause
  els.btnPlayPause.addEventListener('click', () => {
    const playing = topologyCanvas.togglePlay();
    updatePlayButtonLabel(playing);
  });

  // One-Click Hotspot Disruptor
  els.btnDisrupt.addEventListener('click', () => {
    if (!state.analysis || state.analysis.motifs.length === 0) return;
    const before = state.analysis;
    const { mutatedSeq, mutations } = disruptHotspots(state.currentSeq, before);
    if (mutations.length === 0) return;

    state.currentSeq = mutatedSeq;
    const after = runNonBScan(state.currentSeq, {
      sigma: state.sigma,
      g4Threshold: state.g4Threshold,
      enabledClasses: state.enabledClasses
    });

    state.lastMutationDelta = {
      count: mutations.length,
      motifsBefore: before.kpis.totalMotifs,
      motifsAfter: after.kpis.totalMotifs,
      riskBefore: before.kpis.forkRisk,
      riskAfter: after.kpis.forkRisk,
      peakBefore: before.kpis.peakG4Abs,
      peakAfter: after.kpis.peakG4Abs
    };

    state.selectedMotifId = null;
    recomputeAndRender(true);
  });

  // Restore Original Sequence
  els.btnReset.addEventListener('click', () => {
    state.currentSeq = state.originalSeq;
    state.lastMutationDelta = null;
    state.selectedMotifId = null;
    recomputeAndRender(true);
  });

  // Export Menu dropdown
  els.btnExportToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = els.exportMenu.classList.toggle('open');
    els.btnExportToggle.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('click', () => {
    els.exportMenu.classList.remove('open');
    els.btnExportToggle.setAttribute('aria-expanded', 'false');
  });

  els.exportMenu.querySelectorAll('button[data-export]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleExport(btn.dataset.export);
      els.exportMenu.classList.remove('open');
    });
  });

  // Custom FASTA Input Modal
  els.btnCustomInput.addEventListener('click', openCustomModal);
  els.btnModalCancel.addEventListener('click', closeCustomModal);
  els.btnModalClose.addEventListener('click', closeCustomModal);
  els.customModal.addEventListener('click', (e) => {
    if (e.target === els.customModal) closeCustomModal();
  });

  els.btnModalSample.addEventListener('click', () => {
    els.modalTitleInput.value = state.lang === 'tr' ? 'Özel Onkogen Promotör Hibriti' : 'Custom Oncogene Promoter Hybrid';
    els.modalSeqInput.value =
      '>Custom_NonB_Hybrid_240bp\n' +
      'AATCTTCATACTATCAACTGGGGAGGGTGGGGAGGGTGGGGAAGGTATCAATCTTACACT\n' +
      'CGCGCGCACGCGCGCGCACGCGTATCAATCTTACACTATCATACTAATCTTCATGCGATC\n' +
      'GTACGATTAATCGTACGATCGCATTATCAATCTTACATGGGATGGGATGGGATGGGAGAG\n' +
      'GAGAGGAAGAGGAGAGGAAGAGGAGAGGAGAGGAGAGGAAGAGGAGAGGAAGATCTTACT';
    els.modalError.textContent = '';
    els.modalError.classList.remove('visible');
  });

  els.btnModalAnalyze.addEventListener('click', () => {
    const raw = els.modalSeqInput.value;
    const cleaned = cleanSequence(raw);
    const check = validateSequence(cleaned);
    if (!check.valid) {
      els.modalError.textContent = t(check.errorKey);
      els.modalError.classList.add('visible');
      return;
    }

    // Extract optional FASTA header if user left name blank
    const headerMatch = raw.match(/^>\s*(.+)$/m);
    const title = els.modalTitleInput.value.trim() || (headerMatch ? headerMatch[1].trim() : 'Custom Locus');

    state.presetId = 'custom';
    state.customLocusName = title;
    state.originalSeq = cleaned;
    state.currentSeq = cleaned;
    state.lastMutationDelta = null;
    state.selectedMotifId = null;

    updatePresetHeaderMeta();
    closeCustomModal();
    recomputeAndRender(true);
  });

  // Keyboard Escape closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.customModal.classList.contains('open')) {
      closeCustomModal();
    }
  });
}

function populatePresetSelect() {
  const curVal = state.presetId;
  els.presetSelect.innerHTML = '';
  for (const p of PRESETS) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = t(`presets.${p.id}.name`);
    els.presetSelect.appendChild(opt);
  }
  if (curVal !== 'custom') {
    els.presetSelect.value = curVal;
  }
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  els.langToggle.textContent = state.lang === 'tr' ? 'TR / EN' : 'EN / TR';
  els.langToggle.title = t('langToggleTitle');

  // Translate all declarative data-i18n elements
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (typeof val === 'string') el.textContent = val;
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = t(key);
    if (typeof val === 'string') el.placeholder = val;
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    const val = t(key);
    if (typeof val === 'string') el.title = val;
  });

  populatePresetSelect();
  updatePresetHeaderMeta();
  updatePlayButtonLabel(topologyCanvas ? topologyCanvas.isPlaying : true);

  if (topologyCanvas) topologyCanvas.setTranslator(t);
  if (tracksCanvas) tracksCanvas.setTranslator(t);
}

function updatePlayButtonLabel(isPlaying) {
  els.btnPlayPause.innerHTML = isPlaying
    ? `<span class="icon-glyph">❚❚</span> ${t('stagePause')}`
    : `<span class="icon-glyph">▶</span> ${t('stagePlay')}`;
}

function loadPreset(id) {
  const preset = getPresetById(id);
  state.presetId = preset.id;
  state.customLocusName = null;
  state.originalSeq = preset.sequence;
  state.currentSeq = preset.sequence;
  state.sigma = preset.defaultSigma;
  state.lastMutationDelta = null;
  state.selectedMotifId = null;

  els.presetSelect.value = preset.id;
  els.sigmaSlider.value = String(state.sigma);
  els.sigmaValue.textContent = state.sigma.toFixed(3);
  els.g4ThreshSlider.value = String(state.g4Threshold);
  els.g4ThreshValue.textContent = state.g4Threshold.toFixed(2);

  updatePresetHeaderMeta();
  recomputeAndRender(true);
}

function updatePresetHeaderMeta() {
  if (state.presetId === 'custom') {
    els.presetLocusMeta.textContent = `${state.customLocusName} · ${state.currentSeq.length} nt`;
    els.presetDesc.textContent = state.lang === 'tr'
      ? 'Kullanıcı tarafından yüklenen özel genomik dizi üzerinde canlı dört-sınıflı Non-B DNA taraması.'
      : 'Live four-class Non-B DNA biophysical scan on user-supplied custom genomic sequence.';
  } else {
    els.presetLocusMeta.textContent = `${t(`presets.${state.presetId}.locus`)} · ${state.currentSeq.length} nt`;
    els.presetDesc.textContent = t(`presets.${state.presetId}.description`);
  }
}

function recomputeAndRender(autoSelectFirst = false) {
  state.analysis = runNonBScan(state.currentSeq, {
    sigma: state.sigma,
    g4Threshold: state.g4Threshold,
    enabledClasses: state.enabledClasses
  });

  // Preserve valid selection or auto-select strongest motif on fresh preset load
  const stillExists = state.analysis.motifs.some((m) => m.id === state.selectedMotifId);
  if (!stillExists) {
    if (autoSelectFirst && state.analysis.motifs.length > 0) {
      const top = [...state.analysis.motifs].sort((a, b) => b.extrusionProb - a.extrusionProb)[0];
      state.selectedMotifId = top.id;
    } else {
      state.selectedMotifId = null;
    }
  }

  // Update Canvases
  topologyCanvas.setData(state.analysis, state.selectedMotifId);
  tracksCanvas.setData(state.analysis, state.selectedMotifId);

  // Update UI Instruments
  renderKPIs();
  renderSigmaStatus();
  renderMutationBanner();
  renderInspector();
  renderMotifTable();
  renderSequenceViewer();

  const hasDiff = state.currentSeq !== state.originalSeq;
  els.btnReset.disabled = !hasDiff;
  els.btnDisrupt.disabled = state.analysis.motifs.length === 0;
}

function selectMotif(motifId) {
  state.selectedMotifId = motifId;
  topologyCanvas.setSelectedMotif(motifId);
  tracksCanvas.setSelectedMotif(motifId);
  renderInspector();
  renderMotifTable();
  renderSequenceViewer();
}

function renderKPIs() {
  const { kpis } = state.analysis;

  // 1. Total Non-B Structures
  els.kpiTotalValue.textContent = `${kpis.totalMotifs}`;
  els.kpiTotalBadge.textContent = `${kpis.activeExtruded} ${t('kpiTotalActive')}`;
  els.kpiTotalBadge.className = `kpi-badge ${kpis.activeExtruded > 0 ? 'badge-amber' : 'badge-neutral'}`;

  // 2. Peak G4Hunter Score
  const signedG4 = kpis.peakG4Score >= 0 ? `+${kpis.peakG4Score.toFixed(2)}` : kpis.peakG4Score.toFixed(2);
  els.kpiG4Value.textContent = signedG4;
  if (kpis.peakG4Abs >= state.analysis.effectiveG4Threshold) {
    els.kpiG4Badge.textContent = kpis.peakG4Score >= 0 ? t('kpiG4StrandPlus') : t('kpiG4StrandMinus');
    els.kpiG4Badge.className = 'kpi-badge badge-gold';
  } else {
    els.kpiG4Badge.textContent = t('kpiG4Neutral');
    els.kpiG4Badge.className = 'kpi-badge badge-neutral';
  }

  // 3. Replication Fork Stalling Risk (0-100)
  els.kpiRiskValue.textContent = `${kpis.forkRisk}`;
  els.kpiRiskBar.style.width = `${kpis.forkRisk}%`;
  if (kpis.forkRisk >= 75) {
    els.kpiRiskBadge.textContent = t('kpiRiskCrit');
    els.kpiRiskBadge.className = 'kpi-badge badge-crimson';
    els.kpiRiskBar.style.background = '#E11D48';
  } else if (kpis.forkRisk >= 50) {
    els.kpiRiskBadge.textContent = t('kpiRiskHigh');
    els.kpiRiskBadge.className = 'kpi-badge badge-amber';
    els.kpiRiskBar.style.background = '#D97706';
  } else if (kpis.forkRisk >= 25) {
    els.kpiRiskBadge.textContent = t('kpiRiskMod');
    els.kpiRiskBadge.className = 'kpi-badge badge-violet';
    els.kpiRiskBar.style.background = '#7C3AED';
  } else {
    els.kpiRiskBadge.textContent = t('kpiRiskLow');
    els.kpiRiskBadge.className = 'kpi-badge badge-teal';
    els.kpiRiskBar.style.background = '#0D9488';
  }

  // 4. Dominant Topology
  const domMap = {
    G4: { label: t('classG4Short'), cls: 'badge-gold' },
    RLOOP: { label: t('classRLoopShort'), cls: 'badge-crimson' },
    ZDNA: { label: t('classZDNAShort'), cls: 'badge-violet' },
    CRUCIFORM: { label: t('classCruciformShort'), cls: 'badge-teal' },
    NONE: { label: t('kpiDomNone'), cls: 'badge-neutral' }
  };
  const dom = domMap[kpis.dominantType] || domMap.NONE;
  els.kpiDomValue.textContent = dom.label;
  els.kpiDomBadge.textContent = kpis.dominantType === 'NONE'
    ? '0.0% Non-B'
    : `${kpis.dominantCoveragePct}% ${t('kpiDomCoverage')}`;
  els.kpiDomBadge.className = `kpi-badge ${dom.cls}`;
}

function renderSigmaStatus() {
  const absS = Math.abs(state.sigma);
  let key = 'sigmaStateRelaxed';
  let cls = 'badge-neutral';
  if (absS >= 0.075) {
    key = 'sigmaStateExtreme';
    cls = 'badge-crimson';
  } else if (absS >= 0.05) {
    key = 'sigmaStateHigh';
    cls = 'badge-amber';
  } else if (absS >= 0.025) {
    key = 'sigmaStatePhysio';
    cls = 'badge-teal';
  }
  els.sigmaStateBadge.textContent = t(key);
  els.sigmaStateBadge.className = `mini-badge ${cls}`;
}

function renderMutationBanner() {
  const d = state.lastMutationDelta;
  if (!d) {
    els.mutationDeltaBanner.classList.remove('visible');
    els.mutationDeltaBanner.innerHTML = '';
    return;
  }

  els.mutationDeltaBanner.classList.add('visible');
  els.mutationDeltaBanner.innerHTML = `
    <div class="delta-head">
      <strong>${t('mutationBannerTitle')}</strong>
      <span>${d.count} ${t('mutationBannerSub')}</span>
    </div>
    <div class="delta-metrics">
      <div class="delta-chip">
        <span>${t('deltaMotifs')}</span>
        <strong>${d.motifsBefore} → ${d.motifsAfter}</strong>
      </div>
      <div class="delta-chip">
        <span>${t('deltaRisk')}</span>
        <strong>${d.riskBefore} → ${d.riskAfter}</strong>
      </div>
      <div class="delta-chip">
        <span>${t('deltaPeakG4')}</span>
        <strong>${d.peakBefore.toFixed(2)} → ${d.peakAfter.toFixed(2)}</strong>
      </div>
    </div>
  `;
}

function getClassDisplayName(type) {
  if (type === 'G4') return t('classG4');
  if (type === 'RLOOP') return t('classRLoop');
  if (type === 'ZDNA') return t('classZDNA');
  if (type === 'CRUCIFORM') return t('classCruciform');
  return type;
}

function renderInspector() {
  const motif = state.analysis.motifs.find((m) => m.id === state.selectedMotifId);
  if (!motif) {
    els.inspectorBody.innerHTML = `<p class="inspector-empty">${t('inspectorEmpty')}</p>`;
    return;
  }

  const color = NONB_COLORS[motif.type];
  const probPct = Math.round(motif.extrusionProb * 100);
  const signG = motif.deltaGEff > 0 ? `+${motif.deltaGEff}` : `${motif.deltaGEff}`;

  let extraMeta = t(motif.subtypeKey);
  if (motif.type === 'G4') {
    extraMeta += ` · ${motif.tracts}× G/C3+`;
  } else if (motif.type === 'RLOOP') {
    extraMeta += ` · GC-Skew ${motif.gcSkew >= 0 ? '+' : ''}${motif.gcSkew}, G% ${motif.gPercent}%`;
  } else if (motif.type === 'ZDNA') {
    extraMeta += ` · CG/GC ${motif.cgFraction}%`;
  } else if (motif.type === 'CRUCIFORM') {
    extraMeta += ` · ${motif.stemLen} bp stem / ${motif.loopLen} nt loop`;
  }

  els.inspectorBody.innerHTML = `
    <div class="insp-top">
      <span class="type-pill" style="background:${color}">${getClassDisplayName(motif.type)}</span>
      <span class="insp-prob-badge" style="color:${color};border-color:${color}40;background:${color}12">
        P(σ) = ${probPct}%
      </span>
    </div>
    <div class="insp-stats">
      <div class="insp-kv"><span>${t('inspCoord')}</span><strong>${motif.start + 1}–${motif.end} bp</strong></div>
      <div class="insp-kv"><span>${t('inspLength')}</span><strong>${motif.length} nt</strong></div>
      <div class="insp-kv"><span>${t('inspStrand')}</span><strong>${motif.strand}</strong></div>
      <div class="insp-kv"><span>${t('inspScore')}</span><strong>${motif.score}</strong></div>
      <div class="insp-kv"><span>${t('inspDeltaG')}</span><strong>${signG} kcal/mol</strong></div>
      <div class="insp-kv"><span>${t('inspProb')}</span><strong>${probPct}%</strong></div>
    </div>
    <div class="insp-subtype">
      <span>${t('inspSubtype')}:</span> <strong>${extraMeta}</strong>
    </div>
    <div class="insp-seq-box">
      <div class="insp-seq-label">${t('inspSeq')}</div>
      <code class="insp-seq-code" style="border-left-color:${color}">${motif.sequence}</code>
    </div>
  `;
}

function renderMotifTable() {
  const motifs = state.analysis.motifs;
  els.motifTableCount.textContent = `${motifs.length} ${t('tableCountSuffix')}`;

  if (motifs.length === 0) {
    els.motifTableBody.innerHTML = `<tr><td colspan="7" class="table-empty">${t('tableEmpty')}</td></tr>`;
    return;
  }

  els.motifTableBody.innerHTML = motifs.map((m) => {
    const color = NONB_COLORS[m.type];
    const probPct = Math.round(m.extrusionProb * 100);
    const isSel = m.id === state.selectedMotifId;

    let detail = t(m.subtypeKey);
    if (m.type === 'RLOOP') detail = `RIZ ${m.rizClusters}×G3+ · Skew ${m.gcSkew >= 0 ? '+' : ''}${m.gcSkew}`;
    if (m.type === 'CRUCIFORM') detail = `${m.stemLen}bp stem · ${m.loopLen}nt loop`;
    if (m.type === 'ZDNA') detail = `${m.cgFraction}% CG/GC (RY)n`;

    return `
      <tr class="motif-row ${isSel ? 'selected' : ''}" data-motif-id="${m.id}">
        <td>
          <span class="table-type-tag" style="--tag-color:${color}">
            <span class="dot"></span>${getClassDisplayName(m.type)}
          </span>
        </td>
        <td class="mono">${m.start + 1}–${m.end}</td>
        <td class="mono">${m.length} nt</td>
        <td class="mono">${m.strand}</td>
        <td class="mono fw-600">${m.score}</td>
        <td>
          <div class="prob-cell">
            <div class="prob-bar-bg"><div class="prob-bar-fill" style="width:${probPct}%;background:${color}"></div></div>
            <span class="mono">${probPct}%</span>
          </div>
        </td>
        <td class="detail-cell">${detail}</td>
      </tr>
    `;
  }).join('');

  els.motifTableBody.querySelectorAll('tr.motif-row').forEach((row) => {
    row.addEventListener('click', () => {
      selectMotif(row.dataset.motifId);
    });
  });
}

function renderSequenceViewer() {
  const seq = state.currentSeq;
  const orig = state.originalSeq;
  const motifs = state.analysis.motifs;
  const selectedMotif = motifs.find((m) => m.id === state.selectedMotifId);

  // Assign highest-priority visible motif class per nucleotide position
  const priority = { G4: 4, CRUCIFORM: 3, ZDNA: 2, RLOOP: 1 };
  const baseClass = new Array(seq.length).fill(null);
  for (const m of motifs) {
    for (let i = m.start; i < m.end; i++) {
      if (!baseClass[i] || priority[m.type] > priority[baseClass[i]]) {
        baseClass[i] = m.type;
      }
    }
  }

  let mutCount = 0;
  const frag = document.createDocumentFragment();
  const blockSize = 10;

  for (let i = 0; i < seq.length; i += blockSize) {
    const group = document.createElement('span');
    group.className = 'seq-block';

    const idxLabel = document.createElement('span');
    idxLabel.className = 'seq-pos-idx';
    idxLabel.textContent = String(i + 1);
    group.appendChild(idxLabel);

    const basesWrap = document.createElement('span');
    basesWrap.className = 'seq-bases-wrap';

    const end = Math.min(seq.length, i + blockSize);
    for (let p = i; p < end; p++) {
      const ch = seq[p];
      const isMut = orig[p] && ch !== orig[p];
      if (isMut) mutCount++;

      const cls = baseClass[p];
      const inSelected = selectedMotif && p >= selectedMotif.start && p < selectedMotif.end;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nt-btn';
      if (cls) btn.classList.add(`nt-${cls.toLowerCase()}`);
      if (isMut) btn.classList.add('nt-mutated');
      if (inSelected) btn.classList.add('nt-selected');
      btn.textContent = ch;
      btn.dataset.pos = String(p);
      btn.title = isMut
        ? `${p + 1} bp: ${ch} (${t('ttOriginalBase')}: ${orig[p]}) · ${t('ttClickMutate')}`
        : `${p + 1} bp: ${ch} · ${t('ttClickMutate')}`;

      btn.addEventListener('click', () => mutateSingleBase(p));
      btn.addEventListener('mouseenter', () => {
        topologyCanvas.setExternalHoverPos(p);
        tracksCanvas.setExternalHoverPos(p);
      });
      btn.addEventListener('mouseleave', () => {
        topologyCanvas.setExternalHoverPos(null);
        tracksCanvas.setExternalHoverPos(null);
      });

      basesWrap.appendChild(btn);
    }

    group.appendChild(basesWrap);
    frag.appendChild(group);
  }

  els.sequenceGrid.innerHTML = '';
  els.sequenceGrid.appendChild(frag);

  if (mutCount > 0) {
    els.seqMutCountBadge.textContent = `${mutCount} ${t('mutationCountWord')}`;
    els.seqMutCountBadge.classList.add('visible');
  } else {
    els.seqMutCountBadge.classList.remove('visible');
  }
}

function mutateSingleBase(pos) {
  const chars = state.currentSeq.split('');
  chars[pos] = BASE_CYCLE[chars[pos]] || 'A';
  state.currentSeq = chars.join('');
  state.lastMutationDelta = null;
  recomputeAndRender(false);
}

function openCustomModal() {
  els.modalError.textContent = '';
  els.modalError.classList.remove('visible');
  els.customModal.classList.add('open');
  els.customModal.setAttribute('aria-hidden', 'false');
  els.modalSeqInput.focus();
}

function closeCustomModal() {
  els.customModal.classList.remove('open');
  els.customModal.setAttribute('aria-hidden', 'true');
}

function handleExport(format) {
  if (!state.analysis) return;
  const locusSlug = state.presetId === 'custom'
    ? (state.customLocusName || 'custom_locus').replace(/[^A-Za-z0-9_-]+/g, '_')
    : state.presetId;

  let content = '';
  let mime = 'text/plain;charset=utf-8';
  let ext = 'txt';

  if (format === 'bed') {
    content = exportToBED(state.analysis, locusSlug);
    ext = 'bed';
  } else if (format === 'csv') {
    content = exportToCSV(state.analysis);
    mime = 'text/csv;charset=utf-8';
    ext = 'csv';
  } else if (format === 'json') {
    content = exportToJSON(state.analysis, {
      id: state.presetId,
      name: state.presetId === 'custom' ? state.customLocusName : t(`presets.${state.presetId}.name`),
      mutated: state.currentSeq !== state.originalSeq
    });
    mime = 'application/json;charset=utf-8';
    ext = 'json';
  } else if (format === 'fasta') {
    const header = state.presetId === 'custom' ? state.customLocusName : t(`presets.${state.presetId}.shortName`);
    content = exportToFASTA(state.currentSeq, `NonB-Radar_${header}`);
    ext = 'fasta';
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nonb_radar_${locusSlug}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener('DOMContentLoaded', init);
