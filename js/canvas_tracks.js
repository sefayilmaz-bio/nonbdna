/**
 * NonB-Radar — Synchronized HiDPI Multi-Track Genomic Profile Canvas
 *
 * Track 1: G4Hunter Score (-4 .. +4) with dynamic threshold guides & gold/slate fills
 * Track 2: GC-Skew (-1 .. +1) with crimson/slate fills + overlaid Z-DNA & Cruciform peaks
 * Track 3: Interactive Non-B DNA Feature Architecture lanes (clickable to highlight & inspect)
 */

import { NONB_COLORS } from './nonb_scanner.js';

export class TracksCanvas {
  constructor(canvas, tooltipEl, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.callbacks = callbacks;

    this.analysis = null;
    this.t = (k) => k;
    this.selectedMotifId = null;
    this.hoverBp = null;
    this.featureBoxes = [];

    this.padLeft = 56;
    this.padRight = 24;
    this.width = 900;
    this.height = 368;

    this._bindEvents();
    this._setupResize();
  }

  setTranslator(t) {
    this.t = t;
    this.render();
  }

  setData(analysis, selectedMotifId = null) {
    this.analysis = analysis;
    this.selectedMotifId = selectedMotifId;
    this.render();
  }

  setSelectedMotif(motifId) {
    this.selectedMotifId = motifId;
    this.render();
  }

  setExternalHoverPos(bpIndex) {
    if (this.hoverBp === bpIndex) return;
    this.hoverBp = bpIndex;
    this.render();
  }

  _setupResize() {
    const resize = () => {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssW = Math.max(320, Math.floor(rect.width));
      const cssH = cssW < 640 ? 340 : 372;
      this.width = cssW;
      this.height = cssH;
      this.canvas.width = Math.floor(cssW * dpr);
      this.canvas.height = Math.floor(cssH * dpr);
      this.canvas.style.width = `${cssW}px`;
      this.canvas.style.height = `${cssH}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.render();
    };
    resize();
    this._resizeObserver = new ResizeObserver(resize);
    this._resizeObserver.observe(this.canvas.parentElement);
  }

  _bpToX(bp) {
    if (!this.analysis || this.analysis.length <= 1) return this.padLeft;
    const usable = this.width - this.padLeft - this.padRight;
    return this.padLeft + (bp / this.analysis.length) * usable;
  }

  _xToBp(x) {
    if (!this.analysis) return null;
    const usable = this.width - this.padLeft - this.padRight;
    const frac = (x - this.padLeft) / usable;
    if (frac < 0 || frac > 1) return null;
    return Math.max(0, Math.min(this.analysis.length - 1, Math.floor(frac * this.analysis.length)));
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const bp = this._xToBp(mx);
      this.hoverBp = bp;
      if (this.callbacks.onHoverBp) this.callbacks.onHoverBp(bp);

      const hitFeature = this._hitTestFeature(mx, my);
      this.canvas.style.cursor = hitFeature ? 'pointer' : (bp !== null ? 'crosshair' : 'default');

      if (bp !== null) {
        this._showTooltip(bp, hitFeature, mx, my);
      } else {
        this._hideTooltip();
      }
      this.render();
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoverBp = null;
      this._hideTooltip();
      if (this.callbacks.onHoverBp) this.callbacks.onHoverBp(null);
      this.render();
    });

    this.canvas.addEventListener('click', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      const hit = this._hitTestFeature(mx, my);
      if (hit && this.callbacks.onSelectMotif) {
        this.callbacks.onSelectMotif(hit.motif.id);
        return;
      }

      // Clicking inside Track 1 or 2 also selects any motif overlapping that bp coordinate
      const bp = this._xToBp(mx);
      if (bp !== null && this.callbacks.onSelectMotif) {
        const overlapping = this.analysis.motifs.find((m) => bp >= m.start && bp < m.end);
        if (overlapping) this.callbacks.onSelectMotif(overlapping.id);
      }
    });
  }

  _hitTestFeature(mx, my) {
    for (let i = this.featureBoxes.length - 1; i >= 0; i--) {
      const fb = this.featureBoxes[i];
      if (mx >= fb.x - 2 && mx <= fb.x + fb.w + 2 && my >= fb.y - 2 && my <= fb.y + fb.h + 2) {
        return fb;
      }
    }
    return null;
  }

  _showTooltip(bp, hitFeature, mx, my) {
    if (!this.tooltipEl || !this.analysis) return;
    const base = this.analysis.sequence[bp];
    const g4 = this.analysis.profiles.g4[bp];
    const skew = this.analysis.profiles.gcSkew[bp];
    const zVal = this.analysis.profiles.zdna[bp];

    const overlapping = hitFeature
      ? [hitFeature.motif]
      : this.analysis.motifs.filter((m) => bp >= m.start && bp < m.end);

    const motifLine = overlapping.length > 0
      ? overlapping.map((m) => `<span class="tt-pill" style="background:${NONB_COLORS[m.type]}">${m.type} (${Math.round(m.extrusionProb * 100)}%)</span>`).join(' ')
      : '<span class="tt-muted">B-DNA</span>';

    this.tooltipEl.innerHTML = `
      <div class="tt-header">
        <strong>${this.t('ttBase')} ${bp + 1} bp</strong>
        <span class="tt-base-chip">${base}</span>
      </div>
      <div class="tt-grid">
        <span>${this.t('ttG4Score')}</span><strong>${g4 >= 0 ? '+' : ''}${g4.toFixed(2)}</strong>
        <span>${this.t('ttGcSkew')}</span><strong>${skew >= 0 ? '+' : ''}${skew.toFixed(2)}</strong>
        <span>${this.t('ttZScore')}</span><strong>${zVal.toFixed(2)}</strong>
      </div>
      <div class="tt-motifs-row">${motifLine}</div>
    `;

    const left = Math.min(this.width - 215, Math.max(12, mx + 14));
    const top = my > this.height * 0.56 ? Math.max(10, my - 122) : Math.min(this.height - 122, my + 14);
    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
    this.tooltipEl.classList.add('visible');
  }

  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  render() {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    if (!this.analysis) return;

    const plotW = W - this.padLeft - this.padRight;
    const seqLen = this.analysis.length;
    this.featureBoxes = [];

    // Vertical layout geometry for the 3 stacked tracks
    const t1 = { top: 24, height: 102 };
    const t2 = { top: 152, height: 102 };
    const t3 = { top: 278, height: 70 };

    // Shared light vertical coordinate grid
    const step = seqLen > 500 ? 100 : 50;
    ctx.save();
    ctx.strokeStyle = '#EFECE6';
    ctx.lineWidth = 1;
    for (let bp = 0; bp <= seqLen; bp += step) {
      const x = this._bpToX(bp);
      ctx.beginPath();
      ctx.moveTo(x, t1.top);
      ctx.lineTo(x, t3.top + t3.height);
      ctx.stroke();
    }
    ctx.restore();

    // Draw Track 1: G4Hunter (-4 .. +4)
    this._drawG4Track(ctx, t1, plotW);

    // Draw Track 2: GC-Skew (-1 .. +1) + Z-DNA & Cruciform Overlays
    this._drawTrack2(ctx, t2, plotW);

    // Draw Track 3: Non-B Feature Architecture Lanes
    this._drawFeatureTrack(ctx, t3, plotW);

    // Bottom X-axis bp coordinates
    ctx.save();
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6B7280';
    ctx.textAlign = 'center';
    for (let bp = 0; bp <= seqLen; bp += step) {
      const x = this._bpToX(bp);
      ctx.fillText(`${bp} bp`, x, H - 6);
    }
    ctx.restore();

    // Synchronized Vertical Hairline Crosshair
    if (this.hoverBp !== null) {
      const hx = this._bpToX(this.hoverBp);
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 20, 24, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, t1.top);
      ctx.lineTo(hx, t3.top + t3.height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Live dot on G4Hunter curve
      const g4Val = this.analysis.profiles.g4[this.hoverBp];
      const g4Y = t1.top + t1.height * 0.5 - (g4Val / 4) * (t1.height * 0.48);
      ctx.fillStyle = g4Val >= 0 ? NONB_COLORS.G4 : '#475569';
      ctx.beginPath();
      ctx.arc(hx, g4Y, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Live dot on GC-Skew curve
      const skewVal = this.analysis.profiles.gcSkew[this.hoverBp];
      const skewY = t2.top + t2.height * 0.5 - skewVal * (t2.height * 0.46);
      ctx.fillStyle = skewVal >= 0 ? NONB_COLORS.RLOOP : '#475569';
      ctx.beginPath();
      ctx.arc(hx, skewY, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawG4Track(ctx, box, plotW) {
    const { top, height } = box;
    const midY = top + height / 2;
    const halfH = height * 0.48;
    const profile = this.analysis.profiles.g4;
    const thr = this.analysis.effectiveG4Threshold;
    const n = profile.length;

    ctx.save();
    // Subtle track card frame
    ctx.fillStyle = '#FCFBF9';
    ctx.strokeStyle = '#E6E2DA';
    ctx.lineWidth = 1;
    ctx.fillRect(this.padLeft, top, plotW, height);
    ctx.strokeRect(this.padLeft, top, plotW, height);

    // Track header title
    ctx.font = '600 11px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#141418';
    ctx.textAlign = 'left';
    ctx.fillText(this.t('track1Name'), this.padLeft, top - 7);

    // Y-axis ticks (+4, +2, 0, -2, -4)
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6B7280';
    ctx.textAlign = 'right';
    for (const v of [4, 2, 0, -2, -4]) {
      const y = midY - (v / 4) * halfH;
      ctx.fillText(v > 0 ? `+${v}` : `${v}`, this.padLeft - 8, y + 3);
      if (v === 0) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.padLeft, y);
        ctx.lineTo(this.padLeft + plotW, y);
        ctx.stroke();
      }
    }

    // Threshold dashed lines (+thr and -thr)
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    for (const sign of [1, -1]) {
      const ty = midY - ((sign * thr) / 4) * halfH;
      ctx.beginPath();
      ctx.moveTo(this.padLeft, ty);
      ctx.lineTo(this.padLeft + plotW, ty);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Threshold numeric badge on right edge
    ctx.fillStyle = '#B45309';
    ctx.font = '600 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`±${thr.toFixed(2)}`, this.padLeft + plotW - 6, midY - (thr / 4) * halfH - 4);

    // Positive (Gold) & Negative (Slate) signed area fills
    // Positive clip
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.padLeft, top, plotW, height / 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(this._bpToX(0), midY);
    for (let i = 0; i < n; i++) {
      const x = this._bpToX(i + 0.5);
      const y = midY - (Math.max(-4, Math.min(4, profile[i])) / 4) * halfH;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this._bpToX(n), midY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(217, 119, 6, 0.24)';
    ctx.fill();
    ctx.restore();

    // Negative clip
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.padLeft, midY, plotW, height / 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(this._bpToX(0), midY);
    for (let i = 0; i < n; i++) {
      const x = this._bpToX(i + 0.5);
      const y = midY - (Math.max(-4, Math.min(4, profile[i])) / 4) * halfH;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this._bpToX(n), midY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(71, 85, 105, 0.20)';
    ctx.fill();
    ctx.restore();

    // Crisp curve stroke
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = this._bpToX(i + 0.5);
      const y = midY - (Math.max(-4, Math.min(4, profile[i])) / 4) * halfH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = NONB_COLORS.G4;
    ctx.stroke();

    // Peak marker dot
    const pkPos = this.analysis.kpis.peakG4Pos;
    const pkVal = this.analysis.kpis.peakG4Score;
    if (Math.abs(pkVal) > 0.4) {
      const px = this._bpToX(pkPos + 0.5);
      const py = midY - (pkVal / 4) * halfH;
      ctx.fillStyle = pkVal >= 0 ? '#B45309' : '#334155';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawTrack2(ctx, box, plotW) {
    const { top, height } = box;
    const midY = top + height / 2;
    const halfH = height * 0.46;
    const skew = this.analysis.profiles.gcSkew;
    const zdna = this.analysis.profiles.zdna;
    const cruc = this.analysis.profiles.cruciform;
    const n = skew.length;

    ctx.save();
    ctx.fillStyle = '#FCFBF9';
    ctx.strokeStyle = '#E6E2DA';
    ctx.lineWidth = 1;
    ctx.fillRect(this.padLeft, top, plotW, height);
    ctx.strokeRect(this.padLeft, top, plotW, height);

    // Header + compact inline signal key
    ctx.font = '600 11px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#141418';
    ctx.textAlign = 'left';
    ctx.fillText(this.t('track2Name'), this.padLeft, top - 7);

    // Right-aligned mini legend dots for Track 2
    const legendItems = [
      { color: NONB_COLORS.RLOOP, label: this.t('legendGcPos') },
      { color: NONB_COLORS.ZDNA, label: this.t('legendZdna') },
      { color: NONB_COLORS.CRUCIFORM, label: this.t('legendCruciform') }
    ];
    let lx = this.padLeft + plotW;
    ctx.font = '500 9.5px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'right';
    for (let i = legendItems.length - 1; i >= 0; i--) {
      const item = legendItems[i];
      ctx.fillStyle = '#5A5B66';
      ctx.fillText(item.label, lx, top - 7);
      const tw = ctx.measureText(item.label).width;
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(lx - tw - 6, top - 10.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      lx -= tw + 20;
    }

    // Y-axis ticks (+1.0, 0, -1.0)
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6B7280';
    ctx.textAlign = 'right';
    for (const v of [1, 0.5, 0, -0.5, -1]) {
      const y = midY - v * halfH;
      if (v === 1 || v === 0 || v === -1) {
        ctx.fillText(v > 0 ? '+1.0' : v < 0 ? '-1.0' : '0.0', this.padLeft - 8, y + 3);
      }
      if (v === 0) {
        ctx.strokeStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.moveTo(this.padLeft, y);
        ctx.lineTo(this.padLeft + plotW, y);
        ctx.stroke();
      }
    }

    // RLFS GC-Skew +0.20 guide
    const rlfsY = midY - 0.2 * halfH;
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(this.padLeft, rlfsY);
    ctx.lineTo(this.padLeft + plotW, rlfsY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Positive GC-Skew crimson area
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.padLeft, top, plotW, height / 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(this._bpToX(0), midY);
    for (let i = 0; i < n; i++) {
      ctx.lineTo(this._bpToX(i + 0.5), midY - skew[i] * halfH);
    }
    ctx.lineTo(this._bpToX(n), midY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(225, 29, 72, 0.20)';
    ctx.fill();
    ctx.restore();

    // Negative GC-Skew slate area
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.padLeft, midY, plotW, height / 2);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(this._bpToX(0), midY);
    for (let i = 0; i < n; i++) {
      ctx.lineTo(this._bpToX(i + 0.5), midY - skew[i] * halfH);
    }
    ctx.lineTo(this._bpToX(n), midY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(100, 116, 139, 0.18)';
    ctx.fill();
    ctx.restore();

    // GC-Skew main curve
    ctx.strokeStyle = NONB_COLORS.RLOOP;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x = this._bpToX(i + 0.5);
      const y = midY - skew[i] * halfH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Overlay Z-DNA Propensity Signal (violet peaks rising from midY)
    ctx.beginPath();
    let hasZ = false;
    for (let i = 0; i < n; i++) {
      const val = Math.min(1, zdna[i] / 2.2);
      if (val > 0.18) hasZ = true;
      const x = this._bpToX(i + 0.5);
      const y = midY - val * halfH * 0.92;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (hasZ) {
      ctx.strokeStyle = NONB_COLORS.ZDNA;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }

    // Overlay Cruciform Inverted Repeat Peak Markers (teal stem-loop columns & diamonds)
    for (let i = 0; i < n; i++) {
      if (cruc[i] > 1) {
        const val = Math.min(1, cruc[i] / 18);
        const x = this._bpToX(i + 0.5);
        const barH = val * halfH * 0.9;
        ctx.fillStyle = 'rgba(13, 148, 136, 0.32)';
        ctx.fillRect(x - 1.2, midY - barH, 2.4, barH);
      }
    }
    for (const m of this.analysis.motifs) {
      if (m.type === 'CRUCIFORM') {
        const cx = this._bpToX((m.start + m.end) / 2);
        const peakY = top + 12;
        ctx.fillStyle = NONB_COLORS.CRUCIFORM;
        ctx.beginPath();
        ctx.moveTo(cx, peakY - 4);
        ctx.lineTo(cx + 4.5, peakY);
        ctx.lineTo(cx, peakY + 4);
        ctx.lineTo(cx - 4.5, peakY);
        ctx.closePath();
        ctx.fill();
      } else if (m.type === 'ZDNA') {
        const cx = this._bpToX((m.start + m.end) / 2);
        const peakY = top + 12;
        ctx.fillStyle = NONB_COLORS.ZDNA;
        ctx.beginPath();
        ctx.moveTo(cx, peakY - 4);
        ctx.lineTo(cx + 4, peakY + 3.5);
        ctx.lineTo(cx - 4, peakY + 3.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  _drawFeatureTrack(ctx, box, plotW) {
    const { top, height } = box;
    const classes = ['G4', 'RLOOP', 'ZDNA', 'CRUCIFORM'];
    const labels = {
      G4: this.t('classG4Short'),
      RLOOP: this.t('classRLoopShort'),
      ZDNA: this.t('classZDNAShort'),
      CRUCIFORM: this.t('classCruciformShort')
    };
    const laneH = height / classes.length;

    ctx.save();
    ctx.fillStyle = '#FCFBF9';
    ctx.strokeStyle = '#E6E2DA';
    ctx.lineWidth = 1;
    ctx.fillRect(this.padLeft, top, plotW, height);
    ctx.strokeRect(this.padLeft, top, plotW, height);

    ctx.font = '600 11px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#141418';
    ctx.textAlign = 'left';
    ctx.fillText(this.t('track3Name'), this.padLeft, top - 7);

    // Draw horizontal lane dividers & left class names
    classes.forEach((cls, idx) => {
      const ly = top + idx * laneH;
      if (idx > 0) {
        ctx.strokeStyle = '#F0EDE6';
        ctx.beginPath();
        ctx.moveTo(this.padLeft, ly);
        ctx.lineTo(this.padLeft + plotW, ly);
        ctx.stroke();
      }
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = NONB_COLORS[cls];
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[cls], this.padLeft - 8, ly + laneH / 2);
    });

    // Draw clickable motif architecture blocks
    for (const m of this.analysis.motifs) {
      const laneIdx = classes.indexOf(m.type);
      if (laneIdx === -1) continue;
      const x1 = this._bpToX(m.start);
      const x2 = this._bpToX(m.end);
      const w = Math.max(6, x2 - x1);
      const y = top + laneIdx * laneH + 2.5;
      const h = laneH - 5;
      const isSelected = m.id === this.selectedMotifId;
      const col = NONB_COLORS[m.type];

      ctx.save();
      ctx.globalAlpha = isSelected ? 1.0 : 0.45 + 0.55 * m.extrusionProb;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(x1, y, w, h, 3);
      ctx.fill();
      ctx.restore();

      if (isSelected) {
        ctx.strokeStyle = '#141418';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(x1 - 1, y - 1, w + 2, h + 2, 3.5);
        ctx.stroke();
      }

      if (w >= 34) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.round(m.extrusionProb * 100)}%`, x1 + w / 2, y + h / 2 + 0.5);
      }

      this.featureBoxes.push({ motif: m, x: x1, y, w, h });
    }

    ctx.restore();
  }

  destroy() {
    if (this._resizeObserver) this._resizeObserver.disconnect();
  }
}
