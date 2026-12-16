/* Componentes reutilizáveis: datas, ícones, modal, formulários com validação, toast. */
(function () {
  // ---------------- utilidades ----------------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // ---------------- datas (sempre no fuso local) ----------------
  const pad = n => String(n).padStart(2, '0');
  const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  const D = {
    key(d = new Date()) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; },
    parse(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); },
    today() { return D.key(); },
    add(k, days) { const d = D.parse(k); d.setDate(d.getDate() + days); return D.key(d); },
    weekday(k) { return D.parse(k).getDay(); },
    monday(k = D.today()) { const wd = D.weekday(k); return D.add(k, wd === 0 ? -6 : 1 - wd); },
    weekDays(k) { const m = D.monday(k); return [0, 1, 2, 3, 4, 5, 6].map(i => D.add(m, i)); },
    month(k = D.today()) { return k.slice(0, 7); },
    quarter(k = D.today()) { return Math.floor((Number(k.slice(5, 7)) - 1) / 3) + 1; },
    diff(a, b) { return Math.round((D.parse(b) - D.parse(a)) / 86400000); },
    valid(k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) && !isNaN(D.parse(k)); },
    fmt(k, opts = { day: 'numeric', month: 'short' }) { return D.parse(k).toLocaleDateString('pt-BR', opts); },
    long(k) { return cap(D.parse(k).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })); },
    monthName(ym) { const [y, m] = ym.split('-').map(Number); return cap(new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })); },
    cap,
    wd: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
    wdLong: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
    toMin(t) { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; },
    nowMin() { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); },
    hours(min) { const h = Math.floor(min / 60), m = min % 60; return h ? (m ? `${h}h${pad(m)}` : `${h}h`) : `${m}min`; },
  };

  // ---------------- áreas da vida ----------------
  const AREAS = {
    saude: { label: 'Saúde', color: 'var(--a-saude)', hex: '#c48b8b' },
    estudos: { label: 'Estudos', color: 'var(--a-estudos)', hex: '#8a6e9e' },
    carreira: { label: 'Carreira', color: 'var(--a-carreira)', hex: '#7b2d3b' },
    financas: { label: 'Finanças', color: 'var(--a-financas)', hex: '#a08155' },
    pessoal: { label: 'Pessoal', color: 'var(--a-pessoal)', hex: '#b97a5b' },
  };
  const areaOptions = Object.entries(AREAS).map(([v, a]) => ({ value: v, label: a.label }));
  const areaTag = a => AREAS[a] ? `<span class="tag"><span class="dot" style="background:${AREAS[a].color}"></span>${AREAS[a].label}</span>` : '';

  // ---------------- ícones (traço fino, estilo minimalista) ----------------
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    habits: '<path d="M12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9-9 4.03-9 9 4.03 9 9 9Z"/><path d="m8 12 3 3 5-6"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    vision: '<rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    flame: '<path d="M12 22c4 0 7-2.8 7-7 0-3.5-2.3-5.8-4-8-.5 2-1.5 3-3 3 .5-3-1-6-4-8 .3 3-3 5.5-3 10 0 5.6 3 10 7 10Z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    alert: '<path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17h.01"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    quote: '<path d="M7 17c-2 0-3-1.5-3-3.5C4 9 7 6.5 10 6l.5 1.5C8.5 8.5 7.5 10 7.5 11.5H10V17H7ZM16 17c-2 0-3-1.5-3-3.5C13 9 16 6.5 19 6l.5 1.5c-2 1-3 2.5-3 4h2.5V17H16Z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    heart: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.3 4 4 7.4 4c2 0 3.6 1.2 4.6 2.8C13 5.2 14.6 4 16.6 4 20 4 22.4 7.3 21.2 10.7 19.5 15.4 12 20 12 20Z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    play: '<path d="M7 4.5v15l12-7.5-12-7.5Z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19 13 11"/>',
  };
  const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ''}</svg>`;

  // ---------------- componentes visuais ----------------
  function ring(pct, size = 120, label = '', sub = '') {
    const r = size / 2 - 9, c = 2 * Math.PI * r, off = c * (1 - clamp(pct, 0, 100) / 100);
    return `<div class="ring" style="width:${size}px;height:${size}px">
      <svg width="${size}" height="${size}"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" style="stop-color:var(--rose)"/><stop offset="1" style="stop-color:var(--wine)"/></linearGradient></defs>
      <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="9"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>
      <div class="ring-label"><div><b>${label}</b><span class="tiny muted">${sub}</span></div></div></div>`;
  }
  const bar = pct => `<div class="bar"><i style="width:${clamp(pct, 0, 100)}%"></i></div>`;
  const empty = (title, text = '') => `<div class="empty"><div class="serif">${esc(title)}</div><div class="small">${text}</div></div>`;

  // ---------------- toast ----------------
  function toast(msg, type = '') {
    let box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + type; t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, type === 'error' ? 4500 : 2600);
  }

  // ---------------- modal ----------------
  function modal({ title, html = '', onMount, wide = false }) {
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}" ${wide ? 'style="max-width:720px"' : ''}>
      <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Fechar">${icon('x')}</button></div>
      <div class="modal-body">${html}</div></div>`;
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    back.addEventListener('click', e => { if (e.target === back || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(back);
    const body = back.querySelector('.modal-body');
    onMount && onMount(body, close);
    const first = body.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), textarea, select');
    if (first && window.matchMedia('(hover: hover)').matches) first.focus();
    return close;
  }

  function confirm(title, text, okLabel = 'Confirmar', danger = false) {
    return new Promise(resolve => {
      let done = false;
      modal({
        title,
        html: `<p class="muted">${text}</p><div class="modal-actions"><button class="btn ghost" data-no>Cancelar</button><button class="btn ${danger ? 'danger' : ''}" data-yes>${esc(okLabel)}</button></div>`,
        onMount(body, close) {
          body.querySelector('[data-no]').onclick = () => { done = true; close(); resolve(false); };
          body.querySelector('[data-yes]').onclick = () => { done = true; close(); resolve(true); };
          const obs = new MutationObserver(() => { if (!document.body.contains(body)) { obs.disconnect(); if (!done) resolve(false); } });
          obs.observe(document.body, { childList: true });
        },
      });
    });
  }

  // ---------------- formulários ----------------
  // field: { name, label, type, required, options, hint, placeholder, min, max, step, validate(v, values) -> msg|null, half }
  function fieldHTML(f, v) {
    const id = 'f_' + f.name;
    const req = f.required ? ' <span style="color:var(--rose-deep)">*</span>' : '';
    let input;
    const val = v ?? f.default ?? '';
    if (f.type === 'textarea') input = `<textarea class="input" id="${id}" name="${f.name}" placeholder="${esc(f.placeholder || '')}" maxlength="${f.max || 2000}">${esc(val)}</textarea>`;
    else if (f.type === 'select') input = `<select class="input" id="${id}" name="${f.name}">${f.options.map(o => `<option value="${esc(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    else if (f.type === 'chips' || f.type === 'multichips') {
      const multi = f.type === 'multichips';
      const vals = multi ? (Array.isArray(val) ? val.map(String) : []) : [String(val)];
      input = `<div class="chip-select" id="${id}">${f.options.map(o => `<label><input type="${multi ? 'checkbox' : 'radio'}" name="${f.name}" value="${esc(o.value)}" ${vals.includes(String(o.value)) ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}</div>`;
    } else if (f.type === 'checkbox') {
      return `<div class="field" data-field="${f.name}"><label class="row" style="font-weight:500;cursor:pointer"><input type="checkbox" name="${f.name}" ${val ? 'checked' : ''} style="accent-color:var(--wine);width:18px;height:18px"> ${esc(f.label)}</label>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
    } else {
      const extra = ['min', 'max', 'step'].map(a => f[a] !== undefined && f.type !== 'text' ? ` ${a}="${f[a]}"` : '').join('');
      const ml = (!f.type || f.type === 'text' || f.type === 'url') ? ` maxlength="${f.max || 200}"` : '';
      input = `<input class="input" id="${id}" name="${f.name}" type="${f.type || 'text'}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}"${extra}${ml} ${f.type === 'number' ? 'inputmode="decimal"' : ''}>`;
    }
    return `<div class="field" data-field="${f.name}"><label for="${id}">${esc(f.label)}${req}</label>${input}${f.hint ? `<span class="hint">${f.hint}</span>` : ''}<span class="err"></span></div>`;
  }

  function readForm(form, fields) {
    const out = {};
    for (const f of fields) {
      if (f.type === 'multichips') out[f.name] = [...form.querySelectorAll(`[name="${f.name}"]:checked`)].map(i => i.value);
      else if (f.type === 'chips') { const c = form.querySelector(`[name="${f.name}"]:checked`); out[f.name] = c ? c.value : ''; }
      else if (f.type === 'checkbox') out[f.name] = form.querySelector(`[name="${f.name}"]`).checked;
      else { const el = form.querySelector(`[name="${f.name}"]`); out[f.name] = el ? el.value.trim() : ''; }
      if (f.type === 'number' && out[f.name] !== '') out[f.name] = Number(String(out[f.name]).replace(',', '.'));
    }
    return out;
  }

  function validateForm(form, fields, values) {
    let ok = true, firstBad = null;
    for (const f of fields) {
      const wrap = form.querySelector(`[data-field="${f.name}"]`);
      if (!wrap) continue;
      const v = values[f.name];
      let msg = null;
      const isEmpty = v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length);
      if (f.required && isEmpty) msg = 'Campo obrigatório.';
      else if (!isEmpty && f.type === 'number' && (isNaN(v) || (f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max))) msg = `Informe um número${f.min !== undefined ? ' entre ' + f.min + ' e ' + f.max : ''}.`;
      else if (!isEmpty && f.type === 'date' && !D.valid(v)) msg = 'Data inválida.';
      else if (!isEmpty && f.type === 'url' && !/^https?:\/\/\S+$/i.test(v)) msg = 'Use um link completo, começando com http:// ou https://';
      else if (f.validate) msg = f.validate(v, values);
      wrap.classList.toggle('invalid', !!msg);
      const err = wrap.querySelector('.err');
      if (err) err.textContent = msg || '';
      if (msg) { ok = false; firstBad = firstBad || wrap; }
    }
    if (firstBad) firstBad.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return ok;
  }

  // Abre um formulário em modal. onSubmit(values) pode retornar string de erro.
  function formModal({ title, fields, values = {}, submitLabel = 'Salvar', onSubmit, onDelete, intro = '' }) {
    const rows = [];
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (f.half && fields[i + 1] && fields[i + 1].half) { rows.push(`<div class="form-row">${fieldHTML(f, values[f.name])}${fieldHTML(fields[i + 1], values[fields[i + 1].name])}</div>`); i++; }
      else rows.push(fieldHTML(f, values[f.name]));
    }
    return modal({
      title,
      html: `${intro ? `<p class="muted small">${intro}</p>` : ''}<form novalidate>${rows.join('')}
        <div class="modal-actions">${onDelete ? `<button type="button" class="btn danger" data-del style="margin-right:auto">${icon('trash')}Excluir</button>` : ''}
        <button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn">${esc(submitLabel)}</button></div></form>`,
      onMount(body, close) {
        const form = body.querySelector('form');
        form.addEventListener('submit', async e => {
          e.preventDefault();
          const vals = readForm(form, fields);
          if (!validateForm(form, fields, vals)) return;
          const btn = form.querySelector('[type=submit]');
          btn.disabled = true;
          try {
            const res = await onSubmit(vals);
            if (typeof res === 'string') { toast(res, 'error'); btn.disabled = false; return; }
            close();
          } catch (err) { console.error(err); toast(err.message || 'Algo deu errado.', 'error'); btn.disabled = false; }
        });
        form.addEventListener('input', e => { const w = e.target.closest('.field'); if (w) { w.classList.remove('invalid'); const er = w.querySelector('.err'); if (er) er.textContent = ''; } });
        const del = form.querySelector('[data-del]');
        if (del) del.onclick = async () => { if (await confirm('Excluir?', 'Essa ação não pode ser desfeita.', 'Excluir', true)) { onDelete(); close(); } };
      },
    });
  }

  // ---------------- imagens: redimensiona antes de guardar ----------------
  function compressImage(file, maxSide = 1100, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('Escolha um arquivo de imagem.'));
      if (file.size > 25 * 1024 * 1024) return reject(new Error('Imagem muito grande (máx. 25 MB).'));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Não consegui ler a imagem.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Formato de imagem não suportado.'));
        img.onload = () => {
          const s = Math.min(1, maxSide / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function download(filename, text, mime = 'application/json') {
    const blob = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  window.UI = { esc, uid, clamp, D, AREAS, areaOptions, areaTag, icon, ring, bar, empty, toast, modal, confirm, formModal, compressImage, download };
})();
