// KasBOS — Lightweight Dependency-Free SVG Charts (Sand & Dark Navy Palette)
window.BOSCharts = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const MINUS = '\u2212';

  const css = (el, name, fb) => getComputedStyle(el).getPropertyValue(name).trim() || fb;
  const svgEl = (tag, attrs = {}, parent = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v != null) n.setAttribute(k, v);
    }
    if (parent) parent.appendChild(n);
    return n;
  };
  const svgText = (parent, str, attrs) => {
    const t = svgEl('text', attrs, parent);
    t.textContent = str;
    return t;
  };

  function niceTicks(min, max, count = 4) {
    if (max <= min) max = min + 1;
    const raw = (max - min) / count;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
    const lo = Math.floor(min / step) * step;
    let hi = Math.ceil(max / step) * step;
    if (hi <= max) hi += step;
    const out = [];
    for (let v = lo; v <= hi + step * 0.001; v += step) out.push(+v.toFixed(6));
    return out;
  }

  function measure(s, str, size = 12, weight = 400) {
    const t = svgText(s, str, { x: -999, y: -999, 'font-size': size, 'font-weight': weight, visibility: 'hidden' });
    let wd = 0;
    try { wd = t.getComputedTextLength(); } catch {}
    t.remove();
    return wd > 0 ? wd : String(str).length * size * 0.56;
  }

  function makeTooltip(el) {
    let tip = el.querySelector('.chart-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tip';
      tip.style.cssText = [
        'position:absolute',
        'pointer-events:none',
        'z-index:5',
        'padding:7px 10px',
        'font:inherit',
        'font-size:12px',
        'line-height:1.4',
        'border-radius:6px',
        'white-space:nowrap',
        'opacity:0',
        'transition:opacity 120ms ease',
        'background:var(--navy-900,#0F2342)',
        'color:#FAF7F0',
        'box-shadow:0 6px 18px rgba(11,27,51,0.18)',
      ].join(';');
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.appendChild(tip);
    }
    return tip;
  }

  function watchResize(el, draw) {
    if (el._ro) el._ro.disconnect();
    let lastW = el.clientWidth;
    if (typeof ResizeObserver !== 'undefined') {
      el._ro = new ResizeObserver(() => {
        if (el.clientWidth && el.clientWidth !== lastW) {
          lastW = el.clientWidth;
          draw();
        }
      });
      el._ro.observe(el);
    }
  }

  function buildLegend(items, target) {
    if (!target) return null;
    const ul = document.createElement('ul');
    ul.style.cssText = 'list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--muted)';
    for (const it of items) {
      const li = document.createElement('li');
      li.style.cssText = 'display:inline-flex;align-items:center;gap:6px;white-space:nowrap';
      const sw = svgEl('svg', { width: it.w || 12, height: 10, 'aria-hidden': 'true' });
      it.draw(sw);
      li.append(sw, document.createTextNode(it.label));
      ul.appendChild(li);
    }
    target.replaceChildren(ul);
    return ul;
  }

  // 1. Diverging Bar Chart: Pemasukan (Debit, Navy) above zero & Pengeluaran (Kredit, Dune Sand) below zero
  function diverging(el, {
    labels,
    up,
    down,
    above = 'Masuk (Debit)',
    below = 'Keluar (Kredit)',
    format = window.BOSFormat.rp,
    tickFormat = window.BOSFormat.rpCompact,
    height = 236,
    annotations = [],
    legendTarget = null,
  }) {
    const colUp = css(el, '--chart-1', '#16345E');
    const colDown = css(el, '--chart-2', '#B59D72');
    const gridCol = css(el, '--grid', '#EAE4D6');
    const axisInk = css(el, '--axis-ink', '#536175');

    const draw = () => {
      el.innerHTML = '';
      const w = Math.max(280, el.clientWidth || 640);
      const h = height;
      const s = svgEl('svg', {
        viewBox: `0 0 ${w} ${h}`,
        width: '100%',
        height: h,
        role: 'img',
        'aria-label': `Grafik ${above} dan ${below} per bulan`,
        style: 'display:block;overflow:visible;font-variant-numeric:tabular-nums',
      }, el);

      const hiUp = Math.max(10_000_000, ...up);
      const hiDown = Math.max(10_000_000, ...down);
      const rawTicks = niceTicks(-hiDown, hiUp, 4);
      const step = rawTicks[1] - rawTicks[0];
      const yt = [...rawTicks];
      if (!yt.includes(0)) {
        yt.push(0);
        yt.sort((a, b) => a - b);
      }
      if (yt[0] > -hiDown) yt.unshift(+(yt[0] - step).toFixed(6));

      const tickLbl = (v) => (v > 0 ? '+' : v < 0 ? MINUS : '') + tickFormat(Math.abs(v));
      const padL = Math.max(58, 12 + Math.max(...yt.map((v) => measure(s, tickLbl(v), 11.5))));
      const padT = annotations.length ? 26 : 14;
      const padB = 28;
      const padR = 8;

      const plotW = w - padL - padR;
      const band = plotW / labels.length;
      const bw = Math.max(8, Math.min(30, band * 0.56));
      const x = (i) => padL + band * i + band / 2;
      const y = (v) => padT + (h - padT - padB) * (1 - (v - yt[0]) / (yt[yt.length - 1] - yt[0]));

      // Horizontal gridlines & Y ticks
      for (const v of yt) {
        const yy = y(v);
        svgEl('line', {
          x1: padL,
          x2: w - padR,
          y1: yy,
          y2: yy,
          stroke: v === 0 ? axisInk : gridCol,
          'stroke-width': 1,
          opacity: v === 0 ? 0.65 : 1,
          'shape-rendering': 'crispEdges',
        }, s);
        svgText(s, tickLbl(v), {
          x: padL - 8,
          y: yy + 4,
          'text-anchor': 'end',
          'font-size': 11.5,
          fill: axisInk,
        });
      }

      // X labels (flat, even spacing)
      const labelStep = w < 440 ? 2 : 1;
      labels.forEach((lab, i) => {
        if (i % labelStep !== 0 && i !== labels.length - 1) return;
        svgText(s, lab, {
          x: x(i),
          y: h - 6,
          'text-anchor': 'middle',
          'font-size': 11.5,
          fill: axisInk,
        });
      });

      // Bars
      const y0 = y(0);
      const barsGroup = svgEl('g', {}, s);
      labels.forEach((lab, i) => {
        if (up[i] > 0) {
          const barH = Math.max(2, y0 - y(up[i]) - 1);
          svgEl('rect', {
            x: x(i) - bw / 2,
            y: y0 - barH - 1,
            width: bw,
            height: barH,
            fill: colUp,
            'shape-rendering': 'crispEdges',
          }, barsGroup);
        }
        if (down[i] > 0) {
          const barH = Math.max(2, y(-down[i]) - y0 - 1);
          svgEl('rect', {
            x: x(i) - bw / 2,
            y: y0 + 1,
            width: bw,
            height: barH,
            fill: colDown,
            'shape-rendering': 'crispEdges',
          }, barsGroup);
        }
      });

      // Annotations above plot (e.g. Pencairan BOS Tahap 1 & 2)
      for (const a of annotations) {
        if (a.at == null || a.at < 0 || a.at >= labels.length) continue;
        const ax = x(a.at);
        const topBarY = up[a.at] > 0 ? y(up[a.at]) - 3 : y0 - 4;
        svgEl('line', {
          x1: ax,
          x2: ax,
          y1: 14,
          y2: Math.max(16, topBarY),
          stroke: axisInk,
          'stroke-width': 1,
          'stroke-dasharray': '2 2',
          opacity: 0.65,
        }, s);
        const tw = measure(s, a.label, 11);
        const lx = Math.min(w - padR - tw, Math.max(padL, ax + 5));
        svgText(s, a.label, { x: lx, y: 12, 'font-size': 11, 'font-weight': 500, fill: css(el, '--navy-900', '#0F2342') });
      }

      // Interactive hover highlight + tooltip
      const tip = makeTooltip(el);
      const hoverBand = svgEl('rect', {
        x: 0, y: padT, width: band, height: h - padT - padB,
        fill: colUp, opacity: 0, 'pointer-events': 'none',
      }, s);
      const hit = svgEl('rect', {
        x: padL, y: padT, width: plotW, height: h - padT - padB,
        fill: 'transparent',
      }, s);

      hit.addEventListener('pointermove', (ev) => {
        const r = s.getBoundingClientRect();
        const px = ((ev.clientX - r.left) / r.width) * w;
        const idx = Math.max(0, Math.min(labels.length - 1, Math.floor((px - padL) / band)));
        hoverBand.setAttribute('x', padL + idx * band);
        hoverBand.setAttribute('opacity', '0.055');
        const net = up[idx] - down[idx];
        tip.innerHTML = `<div style="color:#D8CEB8;margin-bottom:3px">${window.BOSFormat.MONTHS_LONG[idx]} 2026</div>`
          + `<div>Debit: <strong>+${format(up[idx])}</strong></div>`
          + `<div>Kredit: <strong>${MINUS}${format(down[idx])}</strong></div>`
          + `<div style="border-top:1px solid rgba(237,231,218,0.2);margin-top:4px;padding-top:3px">Selisih: <strong>${window.BOSFormat.rpSigned(net, true)}</strong></div>`;
        const leftPx = Math.min(((x(idx) / w) * r.width) + 14, r.width - tip.offsetWidth - 6);
        tip.style.left = `${Math.max(4, leftPx)}px`;
        tip.style.top = '8px';
        tip.style.opacity = '1';
      });
      hit.addEventListener('pointerleave', () => {
        hoverBand.setAttribute('opacity', '0');
        tip.style.opacity = '0';
      });
    };

    draw();
    watchResize(el, draw);
    buildLegend([
      { label: above, draw: (sw) => svgEl('rect', { x: 0, y: 1, width: 10, height: 8, rx: 1, fill: colUp }, sw) },
      { label: below, draw: (sw) => svgEl('rect', { x: 0, y: 1, width: 10, height: 8, rx: 1, fill: colDown }, sw) },
    ], legendTarget);
  }

  // 2. Step / Straight Line Chart: Posisi Saldo Berjalan Kas BOS
  function line(el, {
    labels,
    values,
    name = 'Saldo Kas BOS',
    format = window.BOSFormat.rp,
    tickFormat = window.BOSFormat.rpCompact,
    height = 236,
    step = false,
    fill = true,
    legendTarget = null,
  }) {
    const colMain = css(el, '--chart-1', '#16345E');
    const gridCol = css(el, '--grid', '#EAE4D6');
    const axisInk = css(el, '--axis-ink', '#536175');

    if (legendTarget) legendTarget.innerHTML = '';

    const draw = () => {
      el.innerHTML = '';
      const w = Math.max(280, el.clientWidth || 640);
      const h = height;
      const s = svgEl('svg', {
        viewBox: `0 0 ${w} ${h}`,
        width: '100%',
        height: h,
        role: 'img',
        'aria-label': `Grafik ${name} per bulan`,
        style: 'display:block;overflow:visible;font-variant-numeric:tabular-nums',
      }, el);

      const hi = Math.max(10_000_000, ...values);
      const lo = Math.min(0, ...values);
      const yt = niceTicks(lo, hi, 4);
      const padL = Math.max(58, 12 + Math.max(...yt.map((v) => measure(s, tickFormat(v), 11.5))));
      const padT = 16;
      const padB = 28;
      const padR = 10;

      const x = (i) => padL + (i * (w - padL - padR)) / Math.max(1, labels.length - 1);
      const y = (v) => padT + (h - padT - padB) * (1 - (v - yt[0]) / (yt[yt.length - 1] - yt[0]));

      for (const v of yt) {
        const yy = y(v);
        svgEl('line', { x1: padL, x2: w - padR, y1: yy, y2: yy, stroke: gridCol, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }, s);
        svgText(s, tickFormat(v), { x: padL - 8, y: yy + 4, 'text-anchor': 'end', 'font-size': 11.5, fill: axisInk });
      }

      const labelStep = w < 440 ? 2 : 1;
      labels.forEach((lab, i) => {
        if (i % labelStep !== 0 && i !== labels.length - 1) return;
        const anchor = i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle';
        svgText(s, lab, { x: x(i), y: h - 6, 'text-anchor': anchor, 'font-size': 11.5, fill: axisInk });
      });

      const pts = values.map((v, i) => [x(i), y(v)]);
      let d = '';
      pts.forEach((p, i) => {
        if (i === 0) d += `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
        else if (step) d += `L${p[0].toFixed(1)} ${pts[i - 1][1].toFixed(1)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
        else d += `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      });

      if (fill) {
        const baseY = y(yt[0]);
        svgEl('path', {
          d: `${d}L${pts[pts.length - 1][0].toFixed(1)} ${baseY.toFixed(1)}L${pts[0][0].toFixed(1)} ${baseY.toFixed(1)}Z`,
          fill: colMain,
          opacity: 0.09,
        }, s);
      }
      svgEl('path', {
        d,
        fill: 'none',
        stroke: colMain,
        'stroke-width': 2.2,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      }, s);

      const tip = makeTooltip(el);
      const guide = svgEl('line', { y1: padT, y2: h - padB, stroke: axisInk, 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 }, s);
      const dot = svgEl('circle', { r: 4, fill: '#FFFFFF', stroke: colMain, 'stroke-width': 2.2, opacity: 0 }, s);
      const hit = svgEl('rect', { x: padL, y: padT, width: w - padL - padR, height: h - padT - padB, fill: 'transparent' }, s);

      hit.addEventListener('pointermove', (ev) => {
        const r = s.getBoundingClientRect();
        const px = ((ev.clientX - r.left) / r.width) * w;
        const i = Math.max(0, Math.min(labels.length - 1, Math.round(((px - padL) / (w - padL - padR)) * (labels.length - 1))));
        guide.setAttribute('x1', x(i));
        guide.setAttribute('x2', x(i));
        guide.setAttribute('opacity', '0.55');
        dot.setAttribute('cx', x(i));
        dot.setAttribute('cy', y(values[i]));
        dot.setAttribute('opacity', '1');
        tip.innerHTML = `<div style="color:#D8CEB8">${window.BOSFormat.MONTHS_LONG[i]} 2026</div><div>${name}: <strong>${format(values[i])}</strong></div>`;
        const leftPx = Math.min(((x(i) / w) * r.width) + 12, r.width - tip.offsetWidth - 6);
        tip.style.left = `${Math.max(4, leftPx)}px`;
        tip.style.top = '8px';
        tip.style.opacity = '1';
      });
      hit.addEventListener('pointerleave', () => {
        tip.style.opacity = '0';
        guide.setAttribute('opacity', '0');
        dot.setAttribute('opacity', '0');
      });
    };

    draw();
    watchResize(el, draw);
  }

  // 3. Simple Column Bars (Aging / Umur Hutang & Piutang)
  function bars(el, {
    labels,
    values,
    highlight = [],
    dangerIndices = [],
    format = window.BOSFormat.rp,
    tickFormat = window.BOSFormat.rpCompact,
    height = 176,
  }) {
    const colMain = css(el, '--chart-1', '#16345E');
    const colMuted = css(el, '--chart-2', '#B59D72');
    const colNeg = css(el, '--negative', '#B5262C');
    const gridCol = css(el, '--grid', '#EAE4D6');
    const axisInk = css(el, '--axis-ink', '#536175');

    const draw = () => {
      el.innerHTML = '';
      const w = Math.max(240, el.clientWidth || 420);
      const h = height;
      const s = svgEl('svg', {
        viewBox: `0 0 ${w} ${h}`,
        width: '100%',
        height: h,
        role: 'img',
        'aria-label': 'Grafik batang komposisi nominal',
        style: 'display:block;overflow:visible;font-variant-numeric:tabular-nums',
      }, el);

      const maxVal = Math.max(5_000_000, ...values);
      const yt = niceTicks(0, maxVal, 3);
      const padL = Math.max(54, 10 + Math.max(...yt.map((v) => measure(s, tickFormat(v), 11.5))));
      const padT = 14;
      const padB = 26;
      const padR = 8;

      const plotW = w - padL - padR;
      const band = plotW / labels.length;
      const bw = Math.max(14, Math.min(44, band * 0.54));
      const x = (i) => padL + band * i + band / 2;
      const y = (v) => padT + (h - padT - padB) * (1 - v / yt[yt.length - 1]);

      for (const v of yt) {
        const yy = y(v);
        svgEl('line', { x1: padL, x2: w - padR, y1: yy, y2: yy, stroke: gridCol, 'stroke-width': 1, 'shape-rendering': 'crispEdges' }, s);
        svgText(s, tickFormat(v), { x: padL - 8, y: yy + 4, 'text-anchor': 'end', 'font-size': 11.5, fill: axisInk });
      }

      const tip = makeTooltip(el);
      labels.forEach((lab, i) => {
        svgText(s, lab, { x: x(i), y: h - 6, 'text-anchor': 'middle', 'font-size': 11.5, fill: axisInk });
        const fillCol = dangerIndices.includes(i)
          ? colNeg
          : (highlight.length === 0 || highlight.includes(i)) ? colMain : colMuted;
        const barH = Math.max(values[i] > 0 ? 3 : 0, y(0) - y(values[i]));
        const rect = svgEl('rect', {
          x: x(i) - bw / 2,
          y: y(0) - barH,
          width: bw,
          height: barH,
          fill: fillCol,
          'shape-rendering': 'crispEdges',
          style: 'cursor:default',
        }, s);

        rect.addEventListener('pointerenter', () => {
          const r = s.getBoundingClientRect();
          tip.innerHTML = `<div style="color:#D8CEB8">${lab}</div><div><strong>${format(values[i])}</strong></div>`;
          const leftPx = Math.min(((x(i) / w) * r.width) - 20, r.width - tip.offsetWidth - 6);
          tip.style.left = `${Math.max(4, leftPx)}px`;
          tip.style.top = '6px';
          tip.style.opacity = '1';
        });
        rect.addEventListener('pointerleave', () => { tip.style.opacity = '0'; });
      });
    };

    draw();
    watchResize(el, draw);
  }

  // 4. Plan vs Spent + Committed Track (RKAS per Komponen BOS)
  function plan(el, rows, { format = window.BOSFormat.rpCompact } = {}) {
    el.innerHTML = '';
    const ul = document.createElement('ul');
    ul.style.cssText = 'list-style:none;margin:0;padding:0;display:grid;gap:14px;font-variant-numeric:tabular-nums';

    for (const r of rows) {
      const over = r.spent > r.planned;
      const pctSpent = r.planned > 0 ? Math.min(100, (r.spent / r.planned) * 100) : 0;
      const pctCommit = r.planned > 0 ? Math.min(100 - pctSpent, ((r.committed || 0) / r.planned) * 100) : 0;
      const leftAmt = r.planned - r.spent - (r.committed || 0);

      const li = document.createElement('li');
      const head = document.createElement('div');
      head.style.cssText = 'display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:6px;font-size:13px';

      const statusText = over
        ? `<span style="color:var(--negative);font-weight:500">Lebih ${format(r.spent - r.planned)}</span>`
        : leftAmt < 0
          ? `<span style="color:var(--warning);font-weight:500">Komitmen penuh</span>`
          : `<span style="color:var(--faint)">Sisa ${format(leftAmt)}</span>`;

      head.innerHTML = `<span style="font-weight:500;color:var(--navy-900);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${window.BOSFormat.esc(r.label)}</span>`
        + `<span style="white-space:nowrap;font-size:12px"><strong style="font-weight:600;color:var(--navy-900)">${format(r.spent)}</strong> <span style="color:var(--faint)">/ ${format(r.planned)} · </span>${statusText}</span>`;

      const track = document.createElement('div');
      track.style.cssText = 'position:relative;height:8px;border-radius:999px;background:var(--rule);overflow:hidden';
      track.setAttribute('role', 'img');
      track.setAttribute('aria-label', `${r.label}: terpakai ${format(r.spent)} dari pagu ${format(r.planned)}`);
      track.innerHTML =
        `<span style="position:absolute;inset:0 auto 0 0;width:${pctSpent.toFixed(1)}%;background:${over ? 'var(--negative)' : 'var(--chart-1)'};border-radius:999px"></span>`
        + (pctCommit > 0
          ? `<span style="position:absolute;top:0;bottom:0;left:${pctSpent.toFixed(1)}%;width:${pctCommit.toFixed(1)}%;background:var(--chart-2);opacity:0.75"></span>`
          : '');

      li.append(head, track);
      ul.appendChild(li);
    }
    el.appendChild(ul);
  }

  // 5. Ranked Horizontal Bar List (Pengeluaran Terbesar per Komponen)
  function barList(el, rows, { format = window.BOSFormat.rp, total = null } = {}) {
    el.innerHTML = '';
    const max = Math.max(1, ...rows.map((r) => r.value));
    const sum = total || rows.reduce((s, r) => s + r.value, 0) || 1;
    const ol = document.createElement('ol');
    ol.style.cssText = 'list-style:none;margin:0;padding:0;display:grid;gap:4px;font-variant-numeric:tabular-nums';

    rows.forEach((r, idx) => {
      const li = document.createElement('li');
      li.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:12px';

      const track = document.createElement('span');
      track.style.cssText = 'position:relative;padding:8px 10px;border-radius:6px;isolation:isolate;min-width:0;font-size:13px';
      const fill = document.createElement('span');
      fill.style.cssText = `position:absolute;inset:0 auto 0 0;width:${((r.value / max) * 100).toFixed(1)}%;background:${idx === 0 ? 'rgba(22,52,94,0.14)' : 'var(--sand-well)'};border-radius:inherit;z-index:-1`;
      const lbl = document.createElement('span');
      lbl.style.cssText = 'display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--navy-900);font-weight:' + (idx === 0 ? '600' : '400');
      lbl.textContent = r.label;
      track.append(fill, lbl);

      const share = document.createElement('span');
      share.style.cssText = 'font-size:12px;color:var(--muted);text-align:right;min-width:44px';
      share.textContent = window.BOSFormat.pct(r.value / sum, 1);

      const val = document.createElement('span');
      val.style.cssText = 'font-size:13px;font-weight:600;color:var(--navy-900);text-align:right;min-width:108px';
      val.textContent = format(r.value);

      li.append(track, share, val);
      ol.appendChild(li);
    });
    el.appendChild(ol);
  }

  // 6. Bullet Chart: Proporsi Realisasi vs Batas/Wajib Minimal Regulasi Juknis BOS 2026
  function bullet(el, rows) {
    el.innerHTML = '';
    const ul = document.createElement('ul');
    ul.style.cssText = 'list-style:none;margin:0;padding:0;display:grid;gap:14px;font-variant-numeric:tabular-nums';
    const maxScale = Math.max(0.30, ...rows.map((r) => Math.max(r.value, r.target) * 1.2));

    for (const r of rows) {
      const overCap = r.isCap && r.value > r.target;
      const underMin = r.isMin && r.value < r.target;
      const barCol = overCap ? 'var(--negative)' : (r.isMin && r.value >= r.target) ? 'var(--positive)' : 'var(--chart-1)';
      const valCol = overCap ? 'var(--negative)' : underMin ? 'var(--warning)' : (r.isMin ? 'var(--positive)' : 'var(--navy-900)');
      const refWord = r.isCap ? 'maks.' : r.isMin ? 'min. wajib' : 'target';

      const li = document.createElement('li');
      li.style.cssText = 'display:grid;grid-template-columns:minmax(140px,36%) 1fr auto;align-items:center;gap:12px;font-size:13px';
      li.innerHTML = `
        <span style="color:var(--navy-900);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${window.BOSFormat.esc(r.label)}</span>
        <span style="position:relative;height:10px;background:var(--rule);border-radius:3px">
          <span style="position:absolute;inset:0 auto 0 0;width:${Math.min(100, (r.value / maxScale) * 100).toFixed(1)}%;background:${barCol};border-radius:3px"></span>
          <span title="${refWord} ${window.BOSFormat.pct(r.target, 0)}" style="position:absolute;top:-4px;bottom:-4px;left:${Math.min(100, (r.target / maxScale) * 100).toFixed(1)}%;width:2px;margin-left:-1px;background:var(--navy-950)"></span>
        </span>
        <span style="white-space:nowrap;font-size:12.5px">
          <strong style="color:${valCol};font-weight:600">${window.BOSFormat.pct(r.value, 1)}</strong>
          <span style="color:var(--muted)"> / ${refWord} ${window.BOSFormat.pct(r.target, 0)}</span>
        </span>
      `;
      ul.appendChild(li);
    }
    el.appendChild(ul);
  }

  return { diverging, line, bars, plan, barList, bullet };
})();
