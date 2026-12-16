/* Gráficos SVG leves, sem bibliotecas externas.
   Série única por gráfico (sem legenda); linhas de referência tracejadas e rotuladas;
   tooltip ao passar o dedo/mouse. As cores vêm do tema (--chart-main). */
(function () {
  const { D, esc } = UI;
  // Desenha na largura real do contêiner: o texto mantém o tamanho legível no celular.
  const widthOf = el => Math.max(260, Math.round(el.clientWidth || el.getBoundingClientRect().width || 600));

  function niceStep(range) {
    const raw = range / 4, mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const n = raw / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  }
  const fmtNum = (v, dec = 1) => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: dec });

  function tooltip(el) {
    let tip = el.querySelector('.chart-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; el.appendChild(tip); }
    return tip;
  }

  // ---------- linha temporal ----------
  // opts: { points: [{x:'YYYY-MM-DD', y:Number, label?}], refs: [{y, label}], unit, height, dec }
  function line(el, opts) {
    const W = widthOf(el);
    const pts = opts.points.slice().sort((a, b) => a.x.localeCompare(b.x));
    const H = opts.height || 220, padL = 44, padR = 16, padT = 16, padB = 28;
    if (!pts.length) { el.innerHTML = `<div class="chart-empty">${esc(opts.empty || 'Sem registros ainda.')}</div>`; return; }
    const x0 = pts[0].x, x1 = pts[pts.length - 1].x;
    const span = Math.max(1, D.diff(x0, x1));
    const ys = pts.map(p => p.y).concat((opts.refs || []).filter(r => r.inDomain !== false).map(r => r.y));
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo < 2) { lo -= 1; hi += 1; }
    const step = niceStep(hi - lo);
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const sx = k => padL + (pts.length === 1 ? (W - padL - padR) / 2 : D.diff(x0, k) / span * (W - padL - padR));
    const sy = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);

    let grid = '';
    for (let v = lo; v <= hi + 1e-9; v += step) grid += `<line x1="${padL}" x2="${W - padR}" y1="${sy(v)}" y2="${sy(v)}" class="c-grid"/><text x="${padL - 8}" y="${sy(v) + 4}" text-anchor="end" class="c-axis">${fmtNum(v, 0)}</text>`;
    const xl = [x0]; if (span > 20) xl.push(D.add(x0, Math.round(span / 2))); if (x1 !== x0) xl.push(x1);
    const xlabels = xl.map((k, i) => `<text x="${sx(k)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === xl.length - 1 ? 'end' : 'middle'}" class="c-axis">${esc(D.fmt(k))}</text>`).join('');
    const refs = (opts.refs || []).filter(r => r.y >= lo && r.y <= hi).map(r => `<line x1="${padL}" x2="${W - padR}" y1="${sy(r.y)}" y2="${sy(r.y)}" class="c-ref"/><text x="${padL + 6}" y="${sy(r.y) - 5}" text-anchor="start" class="c-ref-label">${esc(r.label)}</text>`).join('');
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
    const showDots = pts.length <= 40;
    const dots = pts.map((p, i) => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="${showDots || i === pts.length - 1 ? 4.5 : 0}" class="c-dot"/>`).join('');
    const last = pts[pts.length - 1];

    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(opts.aria || 'Gráfico de linha')}">
      ${grid}${xlabels}${refs}
      <path d="${path}" class="c-line"/>${dots}
      <text x="${Math.min(sx(last.x), W - padR)}" y="${sy(last.y) - 10}" text-anchor="end" class="c-last">${fmtNum(last.y, opts.dec ?? 1)}${esc(opts.unit || '')}</text>
      <line class="c-cross" y1="${padT}" y2="${H - padB}" x1="-10" x2="-10"/>
      <rect x="${padL}" y="0" width="${W - padL - padR}" height="${H}" fill="transparent" class="c-hit"/>
    </svg>`;
    const svg = el.querySelector('svg'), cross = el.querySelector('.c-cross'), tip = tooltip(el);
    const move = ev => {
      const r = svg.getBoundingClientRect(), vx = (ev.clientX - r.left) / r.width * W;
      let best = pts[0], bd = Infinity;
      for (const p of pts) { const d = Math.abs(sx(p.x) - vx); if (d < bd) { bd = d; best = p; } }
      cross.setAttribute('x1', sx(best.x)); cross.setAttribute('x2', sx(best.x));
      tip.innerHTML = `<b>${fmtNum(best.y, opts.dec ?? 1)}${esc(opts.unit || '')}</b><span>${esc(D.fmt(best.x, { day: 'numeric', month: 'short', year: 'numeric' }))}${best.label ? ' · ' + esc(best.label) : ''}</span>`;
      tip.style.opacity = 1;
      const px = sx(best.x) / W * r.width, py = sy(best.y) / H * r.height;
      tip.style.left = Math.min(Math.max(px, 50), r.width - 50) + 'px'; tip.style.top = py + 'px';
    };
    const hide = () => { tip.style.opacity = 0; cross.setAttribute('x1', -10); cross.setAttribute('x2', -10); };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', hide);
  }

  // ---------- barras ----------
  // opts: { bars: [{label, value, tip}], ref: {y, label}, unit, height }
  function bars(el, opts) {
    const W = widthOf(el);
    const H = opts.height || 180, padL = 36, padR = 10, padT = 18, padB = 26;
    const bs = opts.bars;
    if (!bs.length) { el.innerHTML = `<div class="chart-empty">${esc(opts.empty || 'Sem registros ainda.')}</div>`; return; }
    let hi = Math.max(1, ...bs.map(b => b.value), opts.ref ? opts.ref.y : 0);
    let lo = Math.min(0, ...bs.map(b => b.value));
    const step = niceStep(hi - lo); hi = Math.ceil(hi / step) * step; lo = Math.floor(lo / step) * step;
    const sy = v => padT + (hi - v) / (hi - lo) * (H - padT - padB);
    const slot = (W - padL - padR) / bs.length, bw = Math.min(42, slot - 6);
    // muitos rótulos em tela estreita: mostra um sim, um não
    const every = slot < 30 ? 2 : 1;
    let grid = '';
    for (let v = lo; v <= hi + 1e-9; v += step) grid += `<line x1="${padL}" x2="${W - padR}" y1="${sy(v)}" y2="${sy(v)}" class="c-grid${Math.abs(v) < 1e-9 && lo < 0 ? ' c-zero' : ''}"/><text x="${padL - 6}" y="${sy(v) + 4}" text-anchor="end" class="c-axis">${fmtNum(v, 0)}</text>`;
    const rects = bs.map((b, i) => {
      const x = padL + i * slot + (slot - bw) / 2, y0 = sy(0), y = sy(b.value), h = Math.abs(y0 - y);
      const r = Math.min(4, h / 2, bw / 2);
      // ponta arredondada (4px) longe do eixo; base reta, ancorada no zero
      let d = '';
      if (h > 0 && b.value > 0) d = `M${x},${y0} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${y0} Z`;
      else if (h > 0) d = `M${x},${y0} V${y - r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y - r} V${y0} Z`;
      return `<g class="c-barg" data-i="${i}"><rect x="${padL + i * slot}" y="${padT}" width="${slot}" height="${H - padT - padB}" fill="transparent"/>${d ? `<path d="${d}" class="c-bar ${b.muted ? 'muted' : ''} ${b.value < 0 ? 'neg' : ''}"/>` : ''}
        ${i % every === 0 || i === bs.length - 1 ? `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" class="c-axis">${esc(b.label)}</text>` : ''}</g>`;
    }).join('');
    const ref = opts.ref ? `<line x1="${padL}" x2="${W - padR}" y1="${sy(opts.ref.y)}" y2="${sy(opts.ref.y)}" class="c-ref"/><text x="${W - padR}" y="${sy(opts.ref.y) - 5}" text-anchor="end" class="c-ref-label">${esc(opts.ref.label)}</text>` : '';
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(opts.aria || 'Gráfico de barras')}">${grid}${rects}${ref}</svg>`;
    const svg = el.querySelector('svg'), tip = tooltip(el);
    svg.querySelectorAll('.c-barg').forEach(g => {
      const show = () => {
        const b = bs[g.dataset.i], r = svg.getBoundingClientRect(), i = Number(g.dataset.i);
        tip.innerHTML = `<b>${esc(b.tip || fmtNum(b.value) + (opts.unit || ''))}</b>`;
        tip.style.opacity = 1;
        tip.style.left = Math.min(Math.max((padL + (i + .5) * slot) / W * r.width, 50), r.width - 50) + 'px';
        tip.style.top = sy(Math.max(0, b.value)) / H * r.height + 'px';
      };
      g.addEventListener('pointerenter', show); g.addEventListener('pointerdown', show);
    });
    svg.addEventListener('pointerleave', () => { tip.style.opacity = 0; });
  }

  window.Charts = { line, bars, fmtNum };
})();
