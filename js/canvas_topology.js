/**
 * NonB-Radar — 60 FPS Interactive Non-B DNA Molecular Topology Canvas (#101218)
 *
 * Physically morphs a twisting B-DNA double helix into extruded Non-B structures
 * (G-Quadruplex isometric quartets, R-Loop RNA:DNA bubbles, left-handed zig-zag Z-DNA,
 * and opposing Cruciform stem-loop hairpins) driven by RNAPII transcriptional supercoiling.
 */

import { NONB_COLORS } from './nonb_scanner.js';

export class TopologyCanvas {
  constructor(canvas, tooltipEl, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltipEl = tooltipEl;
    this.callbacks = callbacks;

    this.analysis = null;
    this.t = (k) => k;
    this.selectedMotifId = null;
    this.hoveredMotifId = null;
    this.externalHoverPos = null; // synchronized nucleotide index from TracksCanvas

    this.isPlaying = true;
    this.time = 0;
    this.rnapFrac = 0.14;
    this.lastFrameTs = 0;
    this.rafId = null;

    // Smoothly interpolated extrusion amplitudes per motif ID
    this.extrudeState = new Map();
    // Hitboxes recomputed each frame for accurate click & hover inspection
    this.hitboxes = [];

    this.padX = 44;
    this.width = 900;
    this.height = 330;

    this._bindEvents();
    this._setupResize();
    this._startLoop();
  }

  setTranslator(t) {
    this.t = t;
  }

  setData(analysis, selectedMotifId = null) {
    this.analysis = analysis;
    this.selectedMotifId = selectedMotifId;
    // Prune stale extrusion state keys
    if (analysis) {
      const validIds = new Set(analysis.motifs.map((m) => m.id));
      for (const k of this.extrudeState.keys()) {
        if (!validIds.has(k)) this.extrudeState.delete(k);
      }
      for (const m of analysis.motifs) {
        if (!this.extrudeState.has(m.id)) {
          this.extrudeState.set(m.id, m.extrusionProb * 0.65);
        }
      }
    }
  }

  setSelectedMotif(motifId) {
    this.selectedMotifId = motifId;
  }

  setExternalHoverPos(bpIndex) {
    this.externalHoverPos = bpIndex;
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    return this.isPlaying;
  }

  _setupResize() {
    const resize = () => {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssW = Math.max(320, Math.floor(rect.width));
      const cssH = cssW < 640 ? 280 : 336;
      this.width = cssW;
      this.height = cssH;
      this.canvas.width = Math.floor(cssW * dpr);
      this.canvas.height = Math.floor(cssH * dpr);
      this.canvas.style.width = `${cssW}px`;
      this.canvas.style.height = `${cssH}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    this._resizeObserver = new ResizeObserver(resize);
    this._resizeObserver.observe(this.canvas.parentElement);
  }

  _bindEvents() {
    this.canvas.addEventListener('mousemove', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Convert x -> nucleotide coordinate
      const bp = this._xToBp(mx);
      if (this.callbacks.onHoverBp) this.callbacks.onHoverBp(bp);

      const hit = this._hitTest(mx, my);
      const nextHoverId = hit ? hit.motif.id : null;
      this.hoveredMotifId = nextHoverId;
      this.canvas.style.cursor = hit ? 'pointer' : 'crosshair';

      if (hit) {
        this._showTooltip(hit.motif, mx, my);
      } else {
        this._hideTooltip();
      }
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredMotifId = null;
      this._hideTooltip();
      if (this.callbacks.onHoverBp) this.callbacks.onHoverBp(null);
    });

    this.canvas.addEventListener('click', (e) => {
      if (!this.analysis) return;
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = this._hitTest(mx, my);
      if (hit && this.callbacks.onSelectMotif) {
        this.callbacks.onSelectMotif(hit.motif.id);
      }
    });
  }

  _bpToX(bp) {
    if (!this.analysis || this.analysis.length <= 1) return this.padX;
    const usable = this.width - this.padX * 2;
    return this.padX + (bp / this.analysis.length) * usable;
  }

  _xToBp(x) {
    if (!this.analysis) return null;
    const usable = this.width - this.padX * 2;
    const frac = (x - this.padX) / usable;
    if (frac < 0 || frac > 1) return null;
    return Math.max(0, Math.min(this.analysis.length - 1, Math.floor(frac * this.analysis.length)));
  }

  _hitTest(mx, my) {
    // Check from topmost (last drawn) to bottommost
    for (let i = this.hitboxes.length - 1; i >= 0; i--) {
      const hb = this.hitboxes[i];
      if (mx >= hb.x - 6 && mx <= hb.x + hb.w + 6 && my >= hb.y - 6 && my <= hb.y + hb.h + 6) {
        return hb;
      }
    }
    return null;
  }

  _showTooltip(motif, mx, my) {
    if (!this.tooltipEl) return;
    const color = NONB_COLORS[motif.type] || '#D97706';
    const className = this.t(`class${motif.type === 'RLOOP' ? 'RLoop' : motif.type === 'ZDNA' ? 'ZDNA' : motif.type === 'CRUCIFORM' ? 'Cruciform' : 'G4'}`);
    const probPct = Math.round(motif.extrusionProb * 100);
    const signG = motif.deltaGEff > 0 ? `+${motif.deltaGEff}` : `${motif.deltaGEff}`;

    this.tooltipEl.innerHTML = `
      <div class="tt-header">
        <span class="tt-dot" style="background:${color}"></span>
        <strong>${className}</strong>
        <span class="tt-strand">${motif.strand}</span>
      </div>
      <div class="tt-grid">
        <span>${this.t('inspCoord')}</span><strong>${motif.start + 1}–${motif.end} bp (${motif.length} nt)</strong>
        <span>${this.t('inspScore')}</span><strong>${motif.score}</strong>
        <span>${this.t('ttDeltaG')}</span><strong>${signG} kcal/mol</strong>
        <span>${this.t('ttProb')}</span><strong style="color:${color}">${probPct}%</strong>
      </div>
      <div class="tt-foot">${this.t('ttClickInspect')}</div>
    `;

    const left = Math.min(this.width - 230, Math.max(12, mx + 14));
    const top = my > this.height * 0.52 ? Math.max(12, my - 132) : Math.min(this.height - 132, my + 16);
    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
    this.tooltipEl.classList.add('visible');
  }

  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.remove('visible');
  }

  _startLoop() {
    const step = (ts) => {
      const dt = this.lastFrameTs ? Math.min(0.05, (ts - this.lastFrameTs) / 1000) : 0.016;
      this.lastFrameTs = ts;

      if (this.isPlaying) {
        const absSigma = this.analysis ? Math.abs(this.analysis.sigma) : 0.055;
        this.time += dt * (1.1 + absSigma * 9.0);
        // RNAPII glides faster at physiological/high transcription stress
        const speed = 0.032 + absSigma * 0.52;
        this.rnapFrac = (this.rnapFrac + dt * speed) % 1.08;
      }

      // Smoothly interpolate motif extrusion amplitudes toward Boltzmann P(sigma)
      if (this.analysis) {
        for (const m of this.analysis.motifs) {
          const cur = this.extrudeState.get(m.id) ?? m.extrusionProb;
          const next = cur + (m.extrusionProb - cur) * Math.min(1, dt * 7.5);
          this.extrudeState.set(m.id, next);
        }
      }

      this.render();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  render() {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    const cy = Math.round(H * 0.54);

    // 1. Dark Obsidian Stage Background
    ctx.clearRect(0, 0, W, H);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#0E1016');
    bgGrad.addColorStop(0.55, '#11141C');
    bgGrad.addColorStop(1, '#0C0E14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    if (!this.analysis) return;

    const absSigma = Math.abs(this.analysis.sigma);
    const seqLen = this.analysis.length;
    const usableW = W - this.padX * 2;
    this.hitboxes = [];

    // 2. Subtle Scientific Grid & Coordinate Ruler
    this._drawGridAndRuler(ctx, W, H, cy, seqLen, absSigma);

    // 3. Ambient Negative Supercoiling Wave Field behind RNAPII
    const rnapX = this.padX + Math.min(1, this.rnapFrac) * usableW;
    this._drawSupercoilField(ctx, W, cy, rnapX, absSigma);

    // 4. Identify Motif Exclusion Zones so B-DNA smoothly morphs at strongly extruded motifs
    const motifs = this.analysis.motifs;

    // 5. Render Twisting B-DNA Double Helix (attenuated / opened inside extruded motif spans)
    this._drawBDNAHelix(ctx, cy, motifs, absSigma);

    // 6. Layer Non-B Topologies cleanly: R-Loop bubbles first -> Z-DNA -> Cruciform -> G-Quadruplex on top
    const drawOrder = ['RLOOP', 'ZDNA', 'CRUCIFORM', 'G4'];
    for (const cls of drawOrder) {
      for (const m of motifs) {
        if (m.type !== cls) continue;
        const extrude = this.extrudeState.get(m.id) ?? m.extrusionProb;
        const x1 = this._bpToX(m.start);
        const x2 = this._bpToX(m.end);
        const isSelected = m.id === this.selectedMotifId;
        const isHovered = m.id === this.hoveredMotifId;

        if (cls === 'RLOOP') {
          this._drawRLoop(ctx, m, x1, x2, cy, extrude, isSelected, isHovered);
        } else if (cls === 'ZDNA') {
          this._drawZDNA(ctx, m, x1, x2, cy, extrude, isSelected, isHovered);
        } else if (cls === 'CRUCIFORM') {
          this._drawCruciform(ctx, m, x1, x2, cy, extrude, isSelected, isHovered);
        } else if (cls === 'G4') {
          this._drawGQuadruplex(ctx, m, x1, x2, cy, extrude, isSelected, isHovered);
        }
      }
    }

    // 7. Animated RNAPII Holoenzyme Complex Gliding Along Duplex
    if (this.rnapFrac <= 1.02) {
      this._drawRNAPII(ctx, rnapX, cy, absSigma);
    }

    // 8. Synchronized Crosshair from Multi-Track Profile Hover
    if (this.externalHoverPos !== null) {
      const hx = this._bpToX(this.externalHoverPos);
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 247, 244, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, 30);
      ctx.lineTo(hx, H - 16);
      ctx.stroke();

      ctx.fillStyle = 'rgba(248, 247, 244, 0.85)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${this.externalHoverPos + 1} bp`, Math.max(42, Math.min(W - 42, hx)), 24);
      ctx.restore();
    }

    // 9. End Labels (5' / 3')
    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'right';
    ctx.fillText("5'", this.padX - 10, cy - 6);
    ctx.fillText("3'", this.padX - 10, cy + 14);
    ctx.textAlign = 'left';
    ctx.fillText("3'", W - this.padX + 10, cy - 6);
    ctx.fillText("5'", W - this.padX + 10, cy + 14);
    ctx.restore();
  }

  _drawGridAndRuler(ctx, W, H, cy, seqLen, absSigma) {
    ctx.save();
    // Subtle vertical coordinate lines
    const step = seqLen > 500 ? 100 : 50;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.textAlign = 'center';

    for (let bp = 0; bp <= seqLen; bp += step) {
      const x = this._bpToX(bp);
      ctx.beginPath();
      ctx.moveTo(x, 34);
      ctx.lineTo(x, H - 18);
      ctx.stroke();
      ctx.fillText(`${bp}`, x, H - 6);
    }

    // Center helical axis line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(this.padX, cy);
    ctx.lineTo(W - this.padX, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top-right live supercoiling telemetry readout
    ctx.textAlign = 'right';
    ctx.fillStyle = absSigma >= 0.06 ? '#F59E0B' : '#94A3B8';
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.fillText(`σ = ${this.analysis.sigma.toFixed(3)}  ·  ${seqLen} bp`, W - 16, 20);
    ctx.restore();
  }

  _drawSupercoilField(ctx, W, cy, rnapX, absSigma) {
    if (absSigma < 0.005) return;
    ctx.save();
    const usableStart = this.padX;
    const span = Math.max(0, rnapX - usableStart);
    if (span > 16) {
      // Negative supercoiling torsion waves trailing behind RNAPII
      const waveAmp = 8 + absSigma * 140;
      const grad = ctx.createLinearGradient(usableStart, cy, rnapX, cy);
      grad.addColorStop(0, 'rgba(124, 58, 237, 0.0)');
      grad.addColorStop(0.55, `rgba(217, 119, 6, ${(0.06 + absSigma * 0.8).toFixed(3)})`);
      grad.addColorStop(1, `rgba(225, 29, 72, ${(0.12 + absSigma * 1.1).toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      for (let layer = -1; layer <= 1; layer += 2) {
        ctx.beginPath();
        const samples = Math.min(180, Math.floor(span / 3));
        for (let i = 0; i <= samples; i++) {
          const frac = i / samples;
          const x = usableStart + frac * span;
          const decay = Math.sin(frac * Math.PI);
          const y = cy + layer * (22 + Math.sin(x * 0.065 - this.time * 4.2 + layer) * waveAmp * 0.35 * decay);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawBDNAHelix(ctx, cy, motifs, absSigma) {
    const startX = this.padX;
    const endX = this.width - this.padX;
    const stepPx = 3;
    const helixAmp = 15.5;
    const twistFreq = 0.095 + absSigma * 0.42;

    // Precompute motif masking per pixel x so helix smoothly opens where Non-B structures extrude
    const getSuppression = (x) => {
      const bp = this._xToBp(x);
      if (bp === null) return 0;
      let maxSup = 0;
      for (const m of motifs) {
        if (bp >= m.start && bp < m.end) {
          const ex = this.extrudeState.get(m.id) ?? m.extrusionProb;
          if (ex > maxSup) maxSup = ex;
        }
      }
      return maxSup;
    };

    // Draw base-pair rungs first
    ctx.save();
    for (let x = startX + 4; x < endX - 4; x += 9) {
      const sup = getSuppression(x);
      if (sup > 0.45) continue;
      const alpha = (1 - sup * 1.8) * 0.36;
      const phase = x * twistFreq - this.time * 1.65;
      const y1 = cy + Math.sin(phase) * helixAmp;
      const y2 = cy - Math.sin(phase) * helixAmp;
      ctx.strokeStyle = `rgba(148, 163, 184, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();
    }

    // Draw Crick (back) & Watson (front) sugar-phosphate ribbons
    const drawStrand = (phaseOffset, color, width) => {
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      for (let x = startX; x < endX - stepPx; x += stepPx) {
        const sup = getSuppression(x + stepPx * 0.5);
        if (sup > 0.65) continue;
        const alpha = Math.max(0.12, 1 - sup * 1.25);
        const p1 = x * twistFreq - this.time * 1.65 + phaseOffset;
        const p2 = (x + stepPx) * twistFreq - this.time * 1.65 + phaseOffset;
        // Subtle supercoiling vertical undulation
        const und1 = Math.sin(x * 0.022 - this.time * 2.1) * (absSigma * 22);
        const und2 = Math.sin((x + stepPx) * 0.022 - this.time * 2.1) * (absSigma * 22);
        const y1 = cy + und1 + Math.sin(p1) * helixAmp;
        const y2 = cy + und2 + Math.sin(p2) * helixAmp;

        ctx.strokeStyle = color.replace('ALPHA', alpha.toFixed(3));
        ctx.beginPath();
        ctx.moveTo(x, y1);
        ctx.lineTo(x + stepPx, y2);
        ctx.stroke();
      }
    };

    drawStrand(Math.PI, 'rgba(125, 144, 174, ALPHA)', 2.2);
    drawStrand(0, 'rgba(226, 232, 240, ALPHA)', 2.5);
    ctx.restore();
  }

  /**
   * G-Quadruplex: Stacked 3D Isometric Golden Planar G-Quartet Cubes + K+ Ion Core + ssDNA Complementary Loop
   */
  _drawGQuadruplex(ctx, m, x1, x2, cy, extrude, isSelected, isHovered) {
    const spanW = Math.max(26, x2 - x1);
    const cx = (x1 + x2) / 2;
    const scale = 0.35 + 0.65 * extrude;
    const glow = isSelected || isHovered ? 1.0 : 0.45 + 0.55 * extrude;

    // If motif is very wide (e.g., tandem TERT or Telomere array), draw 2 or 3 tandem stacked G4 units!
    const unitCount = Math.min(4, Math.max(1, Math.floor(spanW / 54)));
    const unitSpacing = spanW / unitCount;
    const halfH = 44 * scale;

    ctx.save();

    // Ambient gold halo
    const halo = ctx.createRadialGradient(cx, cy - 6 * scale, 4, cx, cy - 6 * scale, Math.max(spanW * 0.65, 42));
    halo.addColorStop(0, `rgba(245, 158, 11, ${(0.24 * glow).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(217, 119, 6, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x1 - 24, cy - 72, spanW + 48, 144);

    // Opposite complementary ssDNA strand arching cleanly underneath the G4
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1 - 4, cy + 10);
    ctx.bezierCurveTo(x1 + spanW * 0.2, cy + 36 * scale + 14, x2 - spanW * 0.2, cy + 36 * scale + 14, x2 + 4, cy + 10);
    ctx.stroke();

    // Connecting G-rich strand entering & exiting the G4 stack(s)
    ctx.strokeStyle = `rgba(251, 191, 36, ${(0.75 + 0.25 * extrude).toFixed(2)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1 - 4, cy - 10);
    ctx.lineTo(x1 + unitSpacing * 0.5 - 12, cy - 10 * scale);
    ctx.moveTo(x2 - unitSpacing * 0.5 + 12, cy - 10 * scale);
    ctx.lineTo(x2 + 4, cy - 10);
    ctx.stroke();

    // Render each stacked G-Quadruplex 3D isometric quartet block
    for (let u = 0; u < unitCount; u++) {
      const ux = x1 + unitSpacing * (u + 0.5);
      const bob = Math.sin(this.time * 2.2 + u * 1.1) * 2.0 * extrude;
      const qW = Math.min(24, Math.max(15, unitSpacing * 0.34)) * (0.7 + 0.3 * scale);
      const qD = qW * 0.44;
      const tierGap = 11.5 * scale;
      const baseTopY = cy - 18 * scale + bob;

      // Vertical propeller backbone struts connecting the 3 G-quartet tiers
      ctx.strokeStyle = `rgba(217, 119, 6, ${(0.85 * glow).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      const corners = [
        [-qW, 0], [0, -qD], [qW, 0], [0, qD]
      ];
      for (const [dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(ux + dx, baseTopY - tierGap + dy);
        ctx.lineTo(ux + dx, baseTopY + tierGap + dy);
        ctx.stroke();
      }

      // Propeller side loop arcs
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ux + qW, baseTopY - tierGap);
      ctx.bezierCurveTo(ux + qW + 10 * scale, baseTopY - tierGap * 0.6, ux + qW + 10 * scale, baseTopY + tierGap * 0.6, ux + qW, baseTopY + tierGap);
      ctx.moveTo(ux - qW, baseTopY - tierGap);
      ctx.bezierCurveTo(ux - qW - 10 * scale, baseTopY - tierGap * 0.6, ux - qW - 10 * scale, baseTopY + tierGap * 0.6, ux - qW, baseTopY + tierGap);
      ctx.stroke();

      // Draw 3 planar isometric G-quartets (bottom to top)
      for (let tier = 1; tier >= -1; tier--) {
        const ty = baseTopY + tier * tierGap;
        ctx.beginPath();
        ctx.moveTo(ux, ty - qD);
        ctx.lineTo(ux + qW, ty);
        ctx.lineTo(ux, ty + qD);
        ctx.lineTo(ux - qW, ty);
        ctx.closePath();

        const fillAlpha = (tier === -1 ? 0.34 : tier === 0 ? 0.25 : 0.18) * glow;
        ctx.fillStyle = `rgba(245, 158, 11, ${fillAlpha.toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = tier === -1 ? '#FDE68A' : '#F59E0B';
        ctx.lineWidth = tier === -1 ? 1.8 : 1.4;
        ctx.stroke();

        // 4 glowing Guanine nodes at vertices
        for (const [dx, dy] of corners) {
          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.arc(ux + dx, ty + dy, 2.2 * (0.75 + 0.25 * scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Glowing central Potassium ion (K+) stabilizing the quartet channel
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(ux, baseTopY, 3.0 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Label pill & selection frame
    const boxY = cy - halfH - 18;
    const boxH = halfH * 2 + 34;
    this._drawMotifChrome(ctx, m, x1 - 4, boxY, spanW + 8, boxH, NONB_COLORS.G4, extrude, isSelected, isHovered, 'G4');

    this.hitboxes.push({ motif: m, x: x1 - 4, y: boxY, w: spanW + 8, h: boxH });
    ctx.restore();
  }

  /**
   * R-Loop (RLFS): Displaced Crimson Non-Template ssDNA Bubble + Annealed Nascent RNA:DNA Hybrid
   */
  _drawRLoop(ctx, m, x1, x2, cy, extrude, isSelected, isHovered) {
    const spanW = Math.max(46, x2 - x1);
    const cx = (x1 + x2) / 2;
    const scale = 0.30 + 0.70 * extrude;
    const bubbleH = 54 * scale;
    const glow = isSelected || isHovered ? 1.0 : 0.45 + 0.55 * extrude;

    ctx.save();

    // Soft crimson transcription bubble glow
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, spanW * 0.58);
    grad.addColorStop(0, `rgba(225, 29, 72, ${(0.20 * glow).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, spanW * 0.56, bubbleH + 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Displaced Non-Template ssDNA strand arching upward with thermal shimmer
    ctx.strokeStyle = `rgba(251, 113, 133, ${(0.72 + 0.28 * extrude).toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const x = x1 + frac * spanW;
      const arch = Math.sin(frac * Math.PI);
      const flutter = Math.sin(frac * 12 - this.time * 3.0) * 2.5 * arch * extrude;
      const y = cy - 8 - arch * bubbleH + flutter;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Bottom Template DNA strand curving gently downward
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const x = x1 + frac * spanW;
      const arch = Math.sin(frac * Math.PI);
      const y = cy + 10 + arch * (bubbleH * 0.52);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Annealed Nascent RNA strand hybridized to Template DNA (glowing rose-magenta + trailing 5' RNA tail!)
    const rnaStartX = x1 + spanW * 0.08;
    const rnaEndX = x2 - spanW * 0.06;
    const rnaSpan = rnaEndX - rnaStartX;

    // RNA:DNA hydrogen bond rungs
    ctx.strokeStyle = `rgba(244, 63, 94, ${(0.65 * glow).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    const rungCount = Math.max(6, Math.floor(rnaSpan / 9));
    for (let i = 1; i < rungCount; i++) {
      const frac = i / rungCount;
      const rx = rnaStartX + frac * rnaSpan;
      const globalFrac = (rx - x1) / spanW;
      const arch = Math.sin(globalFrac * Math.PI);
      const yTemplate = cy + 10 + arch * (bubbleH * 0.52);
      const yRna = yTemplate - 11.5 * scale;
      ctx.beginPath();
      ctx.moveTo(rx, yTemplate - 1);
      ctx.lineTo(rx, yRna + 1);
      ctx.stroke();
    }

    // Nascent RNA backbone curve + free drifting 5' RNA tail exiting bubble
    ctx.strokeStyle = '#FB7185';
    ctx.shadowColor = '#E11D48';
    ctx.shadowBlur = 8 * glow;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    // Free 5' tail drifting up-left out of the R-loop
    const tailX0 = rnaStartX - 24 * scale;
    const tailY0 = cy - 18 * scale + Math.sin(this.time * 3.4) * 5;
    ctx.moveTo(tailX0, tailY0);
    ctx.quadraticCurveTo(rnaStartX - 8, cy + 2, rnaStartX, cy + 4);
    for (let i = 0; i <= 30; i++) {
      const frac = i / 30;
      const rx = rnaStartX + frac * rnaSpan;
      const globalFrac = (rx - x1) / spanW;
      const arch = Math.sin(globalFrac * Math.PI);
      const yTemplate = cy + 10 + arch * (bubbleH * 0.52);
      const yRna = yTemplate - 11.5 * scale + Math.sin(frac * 18 - this.time * 2.5) * 1.4;
      ctx.lineTo(rx, yRna);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Small "RNA" micro-tag near free tail
    if (extrude > 0.25) {
      ctx.fillStyle = '#FDA4AF';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('RNA', tailX0 - 4, tailY0 + 3);
    }

    const boxY = cy - bubbleH - 18;
    const boxH = bubbleH * 1.65 + 36;
    this._drawMotifChrome(ctx, m, x1, boxY, spanW, boxH, NONB_COLORS.RLOOP, extrude, isSelected, isHovered, 'R-Loop');

    this.hitboxes.push({ motif: m, x: x1, y: boxY, w: spanW, h: boxH });
    ctx.restore();
  }

  /**
   * Z-DNA: Sharp Angular Left-Handed Violet Zig-Zag Phosphate Backbone
   */
  _drawZDNA(ctx, m, x1, x2, cy, extrude, isSelected, isHovered) {
    const spanW = Math.max(26, x2 - x1);
    const cx = (x1 + x2) / 2;
    const scale = 0.35 + 0.65 * extrude;
    const amp = (17 + 10 * extrude);
    const glow = isSelected || isHovered ? 1.0 : 0.5 + 0.5 * extrude;

    ctx.save();

    // Violet torsional glow
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(spanW * 0.7, 36));
    grad.addColorStop(0, `rgba(124, 58, 237, ${(0.28 * glow).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(124, 58, 237, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x1 - 20, cy - 54, spanW + 40, 108);

    // Compute sharp alternating zig-zag vertices (left-handed backbone motif)
    const segs = Math.max(6, Math.min(18, Math.floor(spanW / 6.5)));
    const ptsTop = [];
    const ptsBot = [];
    const pulse = Math.sin(this.time * 3.1) * 1.5 * extrude;

    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const x = x1 + frac * spanW;
      const zig = (i % 2 === 0 ? -1 : 1);
      // Left-handed staggered sharp chevrons
      ptsTop.push({ x, y: cy - amp * 0.55 + zig * (amp * 0.52) + pulse });
      ptsBot.push({ x, y: cy + amp * 0.55 - zig * (amp * 0.52) - pulse });
    }

    // Crisp slanted syn/anti base-pair struts
    ctx.strokeStyle = `rgba(196, 181, 253, ${(0.55 * glow).toFixed(2)})`;
    ctx.lineWidth = 1.3;
    for (let i = 1; i < segs; i++) {
      ctx.beginPath();
      ctx.moveTo(ptsTop[i].x, ptsTop[i].y);
      ctx.lineTo(ptsBot[i].x, ptsBot[i].y);
      ctx.stroke();
    }

    // Draw razor-sharp violet zig-zag backbones
    const drawZig = (pts, strokeCol) => {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'miter';
      ctx.shadowColor = '#7C3AED';
      ctx.shadowBlur = 9 * glow;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Highlight sharp phosphate elbow vertices
      ctx.fillStyle = '#DDD6FE';
      for (let i = 1; i < pts.length - 1; i++) {
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, 2.0 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawZig(ptsBot, '#8B5CF6');
    drawZig(ptsTop, '#C4B5FD');

    const boxY = cy - amp - 18;
    const boxH = amp * 2 + 36;
    this._drawMotifChrome(ctx, m, x1 - 4, boxY, spanW + 8, boxH, NONB_COLORS.ZDNA, extrude, isSelected, isHovered, 'Z-DNA');

    this.hitboxes.push({ motif: m, x: x1 - 4, y: boxY, w: spanW + 8, h: boxH });
    ctx.restore();
  }

  /**
   * Cruciform: Symmetric Opposing Teal Stem-Loop Hairpins Extruding Up & Down from 4-Way Junction
   */
  _drawCruciform(ctx, m, x1, x2, cy, extrude, isSelected, isHovered) {
    const spanW = Math.max(26, x2 - x1);
    const cx = (x1 + x2) / 2;
    const scale = 0.28 + 0.72 * extrude;
    const stemH = Math.min(72, 26 + m.stemLen * 3.2) * scale;
    const halfGap = 6.5;
    const loopR = (7.5 + Math.min(m.loopLen, 8) * 0.55) * (0.7 + 0.3 * scale);
    const glow = isSelected || isHovered ? 1.0 : 0.45 + 0.55 * extrude;
    const sway = Math.sin(this.time * 2.4 + cx * 0.03) * 2.2 * extrude;

    ctx.save();

    // Teal ambient glow around the 4-way junction
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, stemH + 20);
    grad.addColorStop(0, `rgba(13, 148, 136, ${(0.28 * glow).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(13, 148, 136, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, stemH + 20, 0, Math.PI * 2);
    ctx.fill();

    // Helper to draw one extruded hairpin (dir = -1 upward, +1 downward)
    const drawHairpin = (dir) => {
      const tipX = cx + sway * dir;
      const baseY = cy + dir * 10;
      const tipY = baseY + dir * stemH;

      // Stem base-pair rungs
      const rungCount = Math.max(4, Math.min(10, Math.floor(m.stemLen * 0.7)));
      ctx.strokeStyle = `rgba(94, 234, 212, ${(0.70 * glow).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      for (let i = 1; i <= rungCount; i++) {
        const f = i / (rungCount + 1);
        const rx = cx + sway * dir * f;
        const ry = baseY + dir * stemH * f;
        ctx.beginPath();
        ctx.moveTo(rx - halfGap, ry);
        ctx.lineTo(rx + halfGap, ry);
        ctx.stroke();
      }

      // Hairpin continuous ribbon from left flank -> up stem -> apical loop -> down stem -> right flank
      ctx.strokeStyle = dir === -1 ? '#2DD4BF' : '#14B8A6';
      ctx.shadowColor = '#0D9488';
      ctx.shadowBlur = 9 * glow;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1 - 3, baseY);
      ctx.quadraticCurveTo(cx - halfGap - 6, baseY, cx - halfGap, baseY + dir * 6);
      ctx.lineTo(tipX - halfGap, tipY);
      // Apical single-stranded loop arc
      if (dir === -1) {
        ctx.arc(tipX, tipY - loopR * 0.45, loopR, Math.PI * 0.78, Math.PI * 0.22, false);
      } else {
        ctx.arc(tipX, tipY + loopR * 0.45, loopR, -Math.PI * 0.78, -Math.PI * 0.22, true);
      }
      ctx.lineTo(cx + halfGap, baseY + dir * 6);
      ctx.quadraticCurveTo(cx + halfGap + 6, baseY, x2 + 3, baseY);
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    drawHairpin(-1);
    drawHairpin(1);

    // Central 4-way Holliday junction core spark
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(cx, cy, 3.0 * scale, 0, Math.PI * 2);
    ctx.fill();

    const boxY = cy - stemH - loopR - 22;
    const boxH = (stemH + loopR + 22) * 2;
    const boxW = Math.max(spanW + 10, 44);
    const boxX = cx - boxW / 2;
    this._drawMotifChrome(ctx, m, boxX, boxY, boxW, boxH, NONB_COLORS.CRUCIFORM, extrude, isSelected, isHovered, this.t('classCruciformShort'));

    this.hitboxes.push({ motif: m, x: boxX, y: boxY, w: boxW, h: boxH });
    ctx.restore();
  }

  _drawMotifChrome(ctx, m, x, y, w, h, color, extrude, isSelected, isHovered, shortLabel) {
    const safeY = Math.max(26, y);
    const safeH = Math.min(this.height - safeY - 20, h);

    if (isSelected || isHovered) {
      ctx.save();
      ctx.strokeStyle = isSelected ? '#F8F7F4' : color;
      ctx.lineWidth = isSelected ? 1.6 : 1.2;
      ctx.setLineDash(isSelected ? [] : [4, 3]);
      ctx.beginPath();
      ctx.roundRect(x, safeY, w, safeH, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Floating crisp topology label badge above the motif
    const cx = x + w / 2;
    const badgeY = Math.max(18, safeY - 7);
    const probPct = Math.round(extrude * 100);
    const labelText = `${shortLabel} ${probPct}%`;

    ctx.save();
    ctx.font = '600 9.5px "JetBrains Mono", monospace';
    const textW = ctx.measureText(labelText).width;
    const pillW = textW + 12;
    const pillH = 16;
    const px = Math.max(10, Math.min(this.width - pillW - 10, cx - pillW / 2));
    const py = badgeY - pillH / 2;

    ctx.fillStyle = isSelected ? color : 'rgba(16, 18, 24, 0.88)';
    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected || isHovered ? 1.4 : 0.9;
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSelected ? '#FFFFFF' : '#F8F7F4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, px + pillW / 2, py + pillH / 2 + 0.5);
    ctx.restore();
  }

  /**
   * Animated RNA Polymerase II Complex gliding along the strand generating negative supercoils behind it
   */
  _drawRNAPII(ctx, x, cy, absSigma) {
    ctx.save();
    const bob = Math.sin(this.time * 4.5) * 1.8;
    const py = cy + bob;

    // Enzyme aura
    const aura = ctx.createRadialGradient(x, py, 4, x, py, 34);
    aura.addColorStop(0, 'rgba(248, 250, 252, 0.22)');
    aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, py, 34, 0, Math.PI * 2);
    ctx.fill();

    // Nascent mRNA exit tail trailing behind RNAPII
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, py - 8);
    ctx.bezierCurveTo(
      x - 26, py - 24 + Math.sin(this.time * 5) * 4,
      x - 42, py - 14 - Math.sin(this.time * 5) * 5,
      x - 58, py - 30 + Math.cos(this.time * 4) * 5
    );
    ctx.stroke();

    // Multi-subunit translucent holoenzyme body
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, py, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Secondary clamp subunit
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 6, py - 6, 9, 6.5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '700 8.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Pol II', x, py + 1);

    // Direction chevron
    if (absSigma > 0.005) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 24, py - 4);
      ctx.lineTo(x + 28, py);
      ctx.lineTo(x + 24, py + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._resizeObserver) this._resizeObserver.disconnect();
  }
}
