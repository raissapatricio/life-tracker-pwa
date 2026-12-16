/* Movimento: atividades gratuitas em casa (dança, caminhada, alongamento, treinos iniciantes). */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid } = UI;
  const S = () => Store.state;
  const ENERGY = { baixa: 1, media: 2, alta: 3 };
  const ENERGY_LABEL = { baixa: 'Pouca energia', media: 'Energia média', alta: 'Muita energia' };
  // Links são buscas no YouTube (não vídeos específicos), para você escolher o que gostar.
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
  const LIB = [
    { title: 'Dançar uma música', type: 'danca', minutes: 4, energy: 'baixa', desc: 'Sua música favorita, sem coreografia. Vale como o mínimo do dia.' },
    { title: 'Alongamento leve para iniciantes', type: 'alongamento', minutes: 10, energy: 'baixa', desc: 'Solta o corpo e ajuda com tensão nas costas.', q: 'alongamento para iniciantes 10 minutos' },
    { title: 'Alongamento antes de dormir', type: 'alongamento', minutes: 8, energy: 'baixa', desc: 'Calmo, ajuda a desacelerar.', q: 'alongamento antes de dormir relaxante' },
    { title: 'Caminhada leve no bairro', type: 'caminhada', minutes: 20, energy: 'baixa', desc: 'Ritmo de conversa. Tênis confortável e água.' },
    { title: 'Dança aeróbica para iniciantes', type: 'danca', minutes: 15, energy: 'media', desc: 'Prefira vídeos de baixo impacto para começar.', q: 'dança aeróbica iniciantes baixo impacto 15 minutos' },
    { title: 'Treino em casa sem saltos', type: 'casa', minutes: 20, energy: 'media', desc: 'Sem saltos poupa os joelhos. Ótimo para começar.', q: 'treino em casa iniciante sem saltos baixo impacto 20 minutos' },
    { title: 'Caminhada dentro de casa', type: 'caminhada', minutes: 30, energy: 'media', desc: 'Para dias de chuva ou sem tempo de sair.', q: 'caminhada em casa 30 minutos iniciante' },
    { title: 'Caminhada mais longa', type: 'caminhada', minutes: 45, energy: 'media', desc: 'Leve um fone com música ou podcast.' },
    { title: 'Aula de dança fitness', type: 'danca', minutes: 30, energy: 'alta', desc: 'Para os dias de energia lá em cima.', q: 'aula de dança fitness 30 minutos' },
    { title: 'Treino em casa corpo todo', type: 'casa', minutes: 30, energy: 'alta', desc: 'Sem equipamento. Pare se sentir dor, não só cansaço.', q: 'treino em casa iniciante corpo todo 30 minutos sem equipamento' },
  ];

  function logModal(entry, preset = {}) {
    const isNew = !entry, e = entry || {};
    formModal({
      title: isNew ? 'Registrar atividade' : 'Editar atividade',
      values: { type: 'danca', date: D.today(), minutes: 15, feeling: 'bom', ...preset, ...e },
      fields: [
        { name: 'type', label: 'Tipo', type: 'chips', required: true, options: Object.entries(H.ACT_TYPES).map(([v, a]) => ({ value: v, label: a.label })) },
        { name: 'title', label: 'Descrição (opcional)', max: 80, placeholder: 'Ex.: Dança aeróbica' },
        { name: 'minutes', label: 'Duração (min)', type: 'number', min: 1, max: 600, step: 1, required: true, half: true },
        { name: 'date', label: 'Data', type: 'date', required: true, half: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'feeling', label: 'Como foi?', type: 'chips', options: [{ value: 'leve', label: 'Leve' }, { value: 'bom', label: 'Na medida' }, { value: 'puxado', label: 'Puxado' }] },
        { name: 'link', label: 'Link do vídeo (opcional)', type: 'url', max: 300 },
        { name: 'note', label: 'Observação', max: 200 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.activity.log = s.activity.log.filter(a => a.id !== e.id); }); App.refresh(); },
      onSubmit(v) {
        const before = H.weekActivity().days;
        Store.update(s => { if (isNew) s.activity.log.push({ id: uid(), ...v }); else Object.assign(s.activity.log.find(a => a.id === e.id), v); });
        const wa = H.weekActivity(), goal = S().activity.weeklyDays;
        if (isNew && before < goal && wa.days >= goal) {
          Store.update(s => s.wins.push({ id: uid(), date: D.today(), area: 'saude', text: `Bati minha meta de movimento da semana (${goal} dias)` }));
          toast('Meta da semana batida! Registrei nas suas vitórias.', 'ok');
        } else toast(v.minutes <= 5 ? 'Registrado. Poucos minutos também contam.' : 'Movimento registrado.', 'ok');
        App.refresh();
      },
    });
  }

  function savedModal(item) {
    const isNew = !item, it = item || {};
    formModal({
      title: isNew ? 'Salvar vídeo favorito' : 'Editar vídeo',
      values: { type: 'danca', minutes: 15, ...it },
      fields: [
        { name: 'title', label: 'Nome', required: true, max: 80 },
        { name: 'url', label: 'Link', type: 'url', required: true, max: 300 },
        { name: 'type', label: 'Tipo', type: 'chips', options: Object.entries(H.ACT_TYPES).map(([v, a]) => ({ value: v, label: a.label })) },
        { name: 'minutes', label: 'Duração (min)', type: 'number', min: 1, max: 300, step: 1 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.activity.saved = s.activity.saved.filter(x => x.id !== it.id); }); App.refresh(); },
      onSubmit(v) { Store.update(s => { if (isNew) s.activity.saved.push({ id: uid(), ...v }); else Object.assign(s.activity.saved.find(x => x.id === it.id), v); }); toast('Vídeo salvo.', 'ok'); App.refresh(); },
    });
  }

  function monthCal(ym) {
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1), daysIn = new Date(y, m, 0).getDate();
    const offset = (first.getDay() + 6) % 7, active = H.activeDaysIn(ym), today = D.today();
    let cells = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(d => `<div class="h">${d}</div>`).join('');
    for (let i = 0; i < offset; i++) cells += '<div class="c out"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const k = `${ym}-${String(d).padStart(2, '0')}`;
      cells += `<div class="c ${active.has(k) ? 'on' : ''} ${k === today ? 'today' : ''}" title="${esc(D.fmt(k))}${active.has(k) ? ' · ativa' : ''}">${d}</div>`;
    }
    return `<div class="month-cal">${cells}</div><p class="tiny muted" style="margin-top:8px">${active.size} ${active.size === 1 ? 'dia ativo' : 'dias ativos'} em ${esc(D.monthName(ym).toLowerCase())}.</p>`;
  }

  window.Pages = window.Pages || {};
  Pages.move = {
    time: 15, energy: 'media', ym: null,
    logModal,
    render(root) {
      const a = S().activity, wa = H.weekActivity(), streak = H.weekStreak();
      const ym = Pages.move.ym || D.month();
      const lib = LIB.filter(l => l.minutes <= Pages.move.time && ENERGY[l.energy] <= ENERGY[Pages.move.energy]);
      const series = H.weeklySeries(8);
      const recent = a.log.slice().sort((x, y) => y.date.localeCompare(x.date)).slice(0, 15);
      const dayPct = Math.min(100, wa.days / a.weeklyDays * 100);
      const msg = wa.days >= a.weeklyDays ? 'Meta da semana batida. Tudo a mais é bônus.' : wa.days === 0 ? (D.weekday(D.today()) >= 4 ? 'A semana não está perdida: um movimento pequeno hoje já conta.' : 'Comece pequeno: uma música dançada já é um dia ativo.') : `Faltam ${a.weeklyDays - wa.days} ${a.weeklyDays - wa.days === 1 ? 'dia' : 'dias'} para a meta da semana.`;

      root.innerHTML = `
        <div class="grid g-3">
          <section class="card">
            <div class="card-head"><h3>Esta semana</h3><button class="btn sm" data-log>${icon('plus')}Registrar</button></div>
            <div class="big-num">${wa.days}<small>de ${a.weeklyDays} dias</small></div>
            <div class="water-glass"><i style="width:${dayPct}%;background:var(--chart-main)"></i></div>
            <div class="kv"><span>Minutos</span><b>${wa.minutes} de ${a.weeklyMinutes}</b></div>
            ${streak > 1 ? `<div class="kv"><span>Semanas seguidas na meta</span><b>${streak}</b></div>` : ''}
            <p class="small muted" style="margin-top:8px">${msg}</p>
            <button class="link-btn tiny" data-goals>ajustar metas</button>
          </section>

          <section class="card span-2">
            <div class="card-head"><div><h3>O que fazer agora?</h3><div class="tiny muted">Escolha seu tempo e sua energia de hoje.</div></div></div>
            <div class="row wrap" style="gap:6px;margin-bottom:6px">${[5, 15, 30, 45].map(t => `<button class="btn ${Pages.move.time === t ? '' : 'ghost'} sm" data-time="${t}">${t === 45 ? '45+ min' : t + ' min'}</button>`).join('')}</div>
            <div class="row wrap" style="gap:6px;margin-bottom:8px">${Object.keys(ENERGY).map(en => `<button class="btn ${Pages.move.energy === en ? 'soft' : 'ghost'} sm" data-energy="${en}">${ENERGY_LABEL[en]}</button>`).join('')}</div>
            ${lib.length ? lib.map(l => `<div class="act-card">
              <span style="color:var(--rose-deep);display:grid;padding-top:2px">${icon(H.ACT_TYPES[l.type].icon).replace('<svg', '<svg width="20" height="20"')}</span>
              <div class="grow"><b class="small">${esc(l.title)}</b> <span class="tiny muted">· ${l.minutes} min</span><div class="tiny muted">${esc(l.desc)}</div>
                <div class="row wrap" style="gap:6px;margin-top:6px">${l.q ? `<a class="btn ghost sm" href="${yt(l.q)}" target="_blank" rel="noopener noreferrer">Buscar vídeos</a>` : ''}<button class="btn soft sm" data-did="${LIB.indexOf(l)}">Fiz essa!</button></div></div></div>`).join('')
              : '<p class="small muted">Com tão pouco tempo e energia, que tal só dançar uma música? Já conta.</p>'}
            <p class="tiny muted" style="margin-top:8px">"Buscar vídeos" abre uma busca no YouTube, onde você escolhe o vídeo. Sentiu dor (não só cansaço)? Pare e, se continuar, procure orientação de saúde.</p>
          </section>

          <section class="card span-2">
            <div class="card-head"><div><h3>Minutos por semana</h3><div class="tiny muted">últimas 8 semanas</div></div></div>
            <div class="chart-wrap" data-chart="weeks"></div>
          </section>

          <section class="card">
            <div class="card-head"><h3>${esc(D.monthName(ym))}</h3>
              <div class="row" style="gap:0"><button class="icon-btn" data-ym="-1" aria-label="Mês anterior">${icon('chevL')}</button><button class="icon-btn" data-ym="1" aria-label="Próximo mês">${icon('chevR')}</button></div></div>
            ${monthCal(ym)}
          </section>

          <section class="card span-2">
            <div class="card-head"><h3>Histórico</h3></div>
            ${recent.length ? recent.map(r => `<div class="act-card" data-act-id="${r.id}" style="cursor:pointer">
              <span style="color:var(--rose-deep);display:grid;padding-top:2px">${icon(H.ACT_TYPES[r.type].icon).replace('<svg', '<svg width="18" height="18"')}</span>
              <div class="grow"><b class="small">${esc(r.title || H.ACT_TYPES[r.type].label)}</b><div class="tiny muted">${esc(D.fmt(r.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${r.minutes} min${r.feeling ? ' · ' + ({ leve: 'leve', bom: 'na medida', puxado: 'puxado' })[r.feeling] : ''}</div></div>
              ${r.link ? `<a class="icon-btn" href="${esc(r.link)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir vídeo" onclick="event.stopPropagation()">${icon('play')}</a>` : ''}</div>`).join('')
              : empty('Nenhuma atividade ainda', 'Registre a primeira, mesmo que sejam 5 minutos.')}
          </section>

          <section class="card">
            <div class="card-head"><h3>Meus vídeos</h3><button class="link-btn" data-saved-new>+ salvar</button></div>
            ${a.saved.length ? a.saved.map(v => `<div class="act-card"><div class="grow"><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" class="small" style="font-weight:600">${esc(v.title)}</a><div class="tiny muted">${H.ACT_TYPES[v.type] ? H.ACT_TYPES[v.type].label : ''}${v.minutes ? ' · ' + v.minutes + ' min' : ''}</div></div>
              <button class="btn soft sm" data-saved-did="${v.id}">Fiz</button><button class="icon-btn" data-saved-edit="${v.id}" aria-label="Editar">${icon('edit')}</button></div>`).join('')
              : '<p class="small muted">Achou um vídeo que gostou? Salve o link aqui para achar rápido.</p>'}
          </section>
        </div>`;

      Charts.bars(root.querySelector('[data-chart="weeks"]'), {
        bars: series.map((w, i) => ({ label: i === series.length - 1 ? 'esta' : D.fmt(w.monday, { day: 'numeric', month: 'numeric' }), value: w.minutes, tip: `${w.minutes} min · ${w.days} ${w.days === 1 ? 'dia' : 'dias'} · semana de ${D.fmt(w.monday)}`, muted: i === series.length - 1 })),
        ref: { y: a.weeklyMinutes, label: `meta · ${a.weeklyMinutes} min` }, unit: ' min', aria: 'Minutos de atividade por semana',
      });

      root.onclick = e => {
        const t = e.target.closest('button, [data-act-id]');
        if (!t) return;
        const ds = t.dataset;
        if (t.hasAttribute('data-log')) return logModal();
        if (ds.time) { Pages.move.time = Number(ds.time); return App.refresh(); }
        if (ds.energy) { Pages.move.energy = ds.energy; return App.refresh(); }
        if (ds.did !== undefined) { const l = LIB[ds.did]; return logModal(null, { type: l.type, title: l.title, minutes: l.minutes }); }
        if (ds.ym) { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + Number(ds.ym), 1); Pages.move.ym = D.key(d).slice(0, 7); return App.refresh(); }
        if (ds.actId) return logModal(S().activity.log.find(x => x.id === ds.actId));
        if (t.hasAttribute('data-saved-new')) return savedModal();
        if (ds.savedEdit) return savedModal(a.saved.find(x => x.id === ds.savedEdit));
        if (ds.savedDid) { const v = a.saved.find(x => x.id === ds.savedDid); return logModal(null, { type: v.type, title: v.title, minutes: v.minutes || 15, link: v.url }); }
        if (t.hasAttribute('data-goals')) return formModal({
          title: 'Metas de movimento',
          intro: 'Comece com uma meta que você consegue bater mesmo numa semana corrida. Dá para aumentar depois.',
          values: { weeklyDays: a.weeklyDays, weeklyMinutes: a.weeklyMinutes },
          fields: [
            { name: 'weeklyDays', label: 'Dias ativos por semana', type: 'number', min: 1, max: 7, step: 1, required: true },
            { name: 'weeklyMinutes', label: 'Minutos por semana', type: 'number', min: 5, max: 1500, step: 5, required: true, hint: 'Uma referência comum de saúde é chegar, com o tempo, a 150 minutos por semana de atividade moderada. Chegue lá aos poucos.' },
          ],
          onSubmit(v) { Store.update(s => { s.activity.weeklyDays = v.weeklyDays; s.activity.weeklyMinutes = v.weeklyMinutes; }); App.refresh(); },
        });
      };
    },
  };
})();
