/* Look How Far I've Come: retrospectiva mensal (dados do mês + perguntas) e visão do ano inteiro. */
(function () {
  const { D, esc, icon, empty, formModal, toast, AREAS } = UI;
  const S = () => Store.state;
  const QUESTIONS = [
    ['proud', 'Do que mais me orgulho neste mês?'],
    ['hard', 'O que consegui fazer que antes parecia difícil?'],
    ['notwork', 'O que não funcionou?'],
    ['improve', 'O que quero melhorar no próximo mês?'],
    ['biggest', 'Qual foi minha maior conquista?'],
  ];
  const inMonth = (k, ym) => k && k.startsWith(ym);
  const prevMonth = ym => { const [y, m] = ym.split('-').map(Number); return D.key(new Date(y, m - 2, 1)).slice(0, 7); };
  const nextMonth = ym => { const [y, m] = ym.split('-').map(Number); return D.key(new Date(y, m, 1)).slice(0, 7); };

  // Números do mês, só a partir do que foi registrado.
  function monthData(ym) {
    const s = S();
    const habitChecks = Object.entries(s.habitLog).filter(([k]) => inMonth(k, ym)).reduce((a, [, v]) => a + Object.keys(v).length, 0);
    const acts = s.activity.log.filter(a => inMonth(a.date, ym));
    const studyMin = s.career.studyLog.filter(l => inMonth(l.date, ym)).reduce((a, l) => a + Number(l.minutes || 0), 0) + s.mandarin.sessions.filter(l => inMonth(l.date, ym)).reduce((a, l) => a + Number(l.minutes || 0), 0);
    const mzNew = s.mandarin.cards.filter(c => inMonth((c.createdAt || '').slice(0, 10), ym)).length;
    const mzRev = s.mandarin.reviewLog.filter(r => inMonth(r.date, ym)).length;
    const apps = s.career.apps.filter(a => inMonth(a.appliedAt, ym)).length;
    const ws = H.weights().filter(w => inMonth(w.date, ym));
    const weight = ws.length >= 2 ? ws[ws.length - 1].kg - ws[0].kg : null;
    const fin = C.monthSummary(ym);
    const wins = s.wins.filter(w => inMonth(w.date, ym));
    const resets = Object.keys(s.reset.days).filter(k => inMonth(k, ym)).length;
    const items = s.career.tracks.flatMap(t => C.trackItems(t)).filter(i => inMonth(i.doneAt, ym)).length;
    const active = [...G.activeDays()].filter(k => inMonth(k, ym)).length;
    return { habitChecks, acts: acts.length, actMin: acts.reduce((a, x) => a + Number(x.minutes || 0), 0), studyMin, mzNew, mzRev, apps, weight, fin, wins, resets, items, active };
  }

  function monthView() {
    const ym = Pages.retro.ym || D.month(), d = monthData(ym), rv = S().reviews.monthly[ym];
    const stat = (v, l) => `<div class="stat"><b>${v}</b><span class="small muted">${l}</span></div>`;
    return `
      <div class="row" style="margin-bottom:12px"><button class="icon-btn" data-ym="prev" aria-label="Mês anterior">${icon('chevL')}</button><b style="flex:1;text-align:center">${esc(D.monthName(ym))}</b>${ym !== D.month() ? '<button class="btn ghost sm" data-ym="now">Hoje</button>' : ''}<button class="icon-btn" data-ym="next" aria-label="Próximo mês" ${ym >= D.month() ? 'disabled style="opacity:.3"' : ''}>${icon('chevR')}</button></div>
      <div class="grid g-3">
        <section class="card span-2">
          <div class="card-head"><div><h3>O mês em números</h3><div class="tiny muted">só o que você registrou</div></div></div>
          <div class="grid g-4" style="gap:18px">
            ${stat(d.active, 'dias ativos')}${stat(d.habitChecks, 'hábitos cumpridos')}${stat(d.acts, 'atividades físicas')}${stat(D.hours(d.studyMin), 'de estudo')}
            ${stat(d.items, 'itens de trilha concluídos')}${stat(d.mzNew, 'palavras novas de mandarim')}${stat(d.apps, 'candidaturas')}${stat(d.wins.length, 'vitórias')}
          </div>
          ${d.weight !== null ? `<p class="small" style="margin-top:14px">Peso no mês: <b>${d.weight > 0 ? '+' : ''}${Charts.fmtNum(d.weight, 1)} kg</b> entre o primeiro e o último registro.</p>` : ''}
          ${d.fin.count ? `<p class="small" style="margin-top:4px">Finanças: saldo de <b>${d.fin.net < 0 ? '−' : ''}${C.money(Math.abs(d.fin.net))}</b>.</p>` : ''}
          ${d.resets ? `<p class="small muted" style="margin-top:4px">${d.resets} ${d.resets === 1 ? 'Reset Day' : 'Reset Days'}: você soube parar e recomeçar.</p>` : ''}
        </section>
        <section class="card">
          <div class="card-head"><h3>Vitórias do mês</h3></div>
          ${d.wins.length ? d.wins.slice(-8).reverse().map(w => `<div class="act-card"><span style="color:var(--rose-deep);display:grid">${icon(w.important ? 'star' : 'sparkle').replace('<svg', '<svg width="16" height="16"')}</span><div class="grow small">${esc(w.text)}</div></div>`).join('') : '<p class="small muted">Nenhuma registrada. Pense em uma agora: você com certeza tem.</p>'}
        </section>
        <section class="card" style="grid-column:1/-1">
          <div class="card-head"><div><h3>Retrospectiva</h3><div class="tiny muted">${rv ? 'feita em ' + esc(D.fmt(rv.date)) : 'leva uns 5 minutos'}</div></div><button class="btn ${rv ? 'ghost' : ''} sm" data-review>${rv ? 'Editar' : 'Responder'}</button></div>
          ${rv ? QUESTIONS.map(([k, q]) => rv[k] ? `<div style="margin-bottom:12px"><div class="tiny muted" style="font-weight:600">${q}</div><div class="small" style="white-space:pre-wrap">${esc(rv[k])}</div></div>` : '').join('') + (rv.word ? `<div class="tiny muted" style="font-weight:600">Palavra do mês</div><div style="font-size:1.3rem;font-weight:700;color:var(--rose-deep)">${esc(rv.word)}</div>` : '')
            : `<p class="small muted">${QUESTIONS.map(([, q]) => q).join(' ')}</p>`}
        </section>
      </div>`;
  }

  function yearView() {
    const s = S(), Y = L.year(), ys = `${Y}-01-01`;
    const start = (s.createdAt || '').slice(0, 10) || D.today();
    const w = H.weights(), first = w[0], last = w[w.length - 1];
    const built = L.activeHabits().filter(h => D.diff(h.startDate || h.createdAt.slice(0, 10), D.today()) >= 21 && (L.consistency(h, 30) || 0) >= 70);
    const items = s.career.tracks.flatMap(t => C.trackItems(t)).filter(i => i.status === 'done').length;
    const studyMin = s.career.studyLog.reduce((a, l) => a + Number(l.minutes || 0), 0) + s.mandarin.sessions.reduce((a, l) => a + Number(l.minutes || 0), 0);
    const mz = M.stats(), apps = s.career.apps.filter(a => a.appliedAt).length;
    const pub = s.portfolio.projects.filter(p => p.status === 'publicado').length, certs = s.career.certs.filter(c => c.status === 'conquistada');
    const saved = s.finance.goals.reduce((a, g) => a + C.goalSaved(g), 0), reserve = s.finance.goals.find(g => g.reserve);
    const photos = s.body.photos.slice().sort((a, b) => a.date.localeCompare(b.date));
    const moments = [...s.wins.filter(x => x.important).map(x => ({ date: x.date, text: x.text })), ...Object.entries(s.reviews.monthly).filter(([, r]) => r.biggest).map(([ym, r]) => ({ date: ym + '-28', text: r.biggest, month: ym }))].sort((a, b) => a.date.localeCompare(b.date));
    const months = Object.keys(s.reviews.monthly).sort();
    const sec = (title, body) => `<section class="card"><div class="card-head"><h3>${title}</h3></div>${body}</section>`;
    const kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
    return `
      <section class="card tinted" style="margin-bottom:14px">
        <div class="eyebrow">${Y}</div><h2 style="margin:4px 0 6px">Olha o quanto você já caminhou</h2>
        <p class="small muted" style="margin:0">Você começou a registrar em ${esc(D.fmt(start, { day: 'numeric', month: 'long', year: 'numeric' }))}. Desde então: ${G.activeDays().size} dias com algum passo dado, ${s.wins.length} vitórias e nível ${G.level().n} (${esc(G.level().name)}).</p>
      </section>
      <div class="grid g-3">
        ${sec('Como comecei', `${kv('Início', esc(D.fmt(start, { day: 'numeric', month: 'short', year: 'numeric' })))}${s.body.setup ? kv('Peso inicial', Charts.fmtNum(s.body.setup.weight, 1) + ' kg') : ''}${kv('Frase', `<span class="quote-text" style="font-weight:500">“${esc(s.profile.phrase)}”</span>`)}`)}
        ${sec('Corpo e movimento', `${first && last && first !== last ? kv('Peso', `${Charts.fmtNum(first.kg, 1)} → ${Charts.fmtNum(last.kg, 1)} kg`) : kv('Peso', last ? Charts.fmtNum(last.kg, 1) + ' kg' : '—')}${kv('Atividades', s.activity.log.length)}${kv('Minutos de movimento', s.activity.log.reduce((a, x) => a + Number(x.minutes || 0), 0))}${kv('Marcos de peso', s.body.milestonesHit.length ? s.body.milestonesHit.map(m => '−' + m + ' kg').join(', ') : '—')}`)}
        ${sec('Hábitos que construí', built.length ? built.map(h => `<div class="kv"><span>${esc(h.title)}</span><b>${L.consistency(h, 30)}%</b></div>`).join('') + '<p class="tiny muted" style="margin-top:6px">Ativos há 3+ semanas, com 70%+ de consistência no último mês.</p>' : '<p class="small muted">Um hábito entra aqui depois de 3 semanas com 70% de consistência. Ele vai chegar.</p>')}
        ${sec('O que aprendi', `${kv('Horas de estudo', D.hours(studyMin))}${kv('Itens de trilha concluídos', items)}${kv('Cartões de mandarim', `${mz.total} (${mz.mature} maduros)`)}${kv('Certificações', certs.length ? certs.map(c => esc(c.name)).join(', ') : '—')}${kv('Cursos concluídos', s.portfolio.courses.length)}`)}
        ${sec('Evolução profissional', `${kv('Candidaturas enviadas', apps)}${kv('Processos seletivos', s.career.apps.filter(a => ['processo', 'oferta'].includes(a.status) || (a.history || []).some(h => h.status === 'processo')).length)}${kv('Projetos publicados', pub)}${kv('Conquistas descritas', s.portfolio.experiences.reduce((a, x) => a + (x.bullets || []).length, 0))}${kv('Presença profissional', Pages.portfolio.checksPct() + '%')}`)}
        ${sec('Evolução financeira', `${kv('Guardado em metas', C.money(saved))}${reserve ? kv('Reserva de emergência', Math.round(C.goalSaved(reserve) / reserve.target * 100) + '%') : kv('Reserva de emergência', '—')}${kv('Meses no azul', C.lastMonths(12).filter(m => m.inc > 0 && m.net > 0).length)}`)}
      </div>
      ${photos.length >= 2 ? `<section class="card" style="margin-top:14px"><div class="card-head"><h3>Antes e agora</h3></div><div class="grid g-2" style="grid-template-columns:1fr 1fr">${[photos[0], photos[photos.length - 1]].map(p => `<figure style="margin:0"><img data-img="${p.imageId}" alt="Foto de ${esc(D.fmt(p.date))}" style="border-radius:14px;aspect-ratio:3/4;object-fit:cover;width:100%"><figcaption class="tiny muted" style="text-align:center;margin-top:4px">${esc(D.fmt(p.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</figcaption></figure>`).join('')}</div></section>` : ''}
      <section class="card" style="margin-top:14px">
        <div class="card-head"><div><h3>Momentos importantes</h3><div class="tiny muted">vitórias marcadas com estrela e a maior conquista de cada mês</div></div></div>
        ${moments.length ? moments.map(m => `<div class="act-card"><span class="tiny muted" style="min-width:64px;text-transform:capitalize">${esc(m.month ? D.monthName(m.month).split(' ')[0].toLowerCase() : D.fmt(m.date))}</span><div class="grow small">${esc(m.text)}</div></div>`).join('') : '<p class="small muted">Em Minha semana, toque na estrela de uma vitória para marcá-la como momento importante.</p>'}
      </section>
      ${months.length ? `<section class="card" style="margin-top:14px"><div class="card-head"><h3>Palavras de cada mês</h3></div><div class="row wrap" style="gap:8px">${months.map(m => S().reviews.monthly[m].word ? `<span class="tag" style="font-size:.85rem">${esc(D.monthName(m).split(' ')[0])}: ${esc(S().reviews.monthly[m].word)}</span>` : '').join('')}</div></section>` : ''}`;
  }

  function reviewModal(ym) {
    const rv = S().reviews.monthly[ym] || {};
    formModal({
      title: 'Retrospectiva de ' + D.monthName(ym).toLowerCase(),
      intro: 'Sem resposta certa. Escreva como se estivesse conversando com alguém de confiança.',
      values: rv,
      fields: [...QUESTIONS.map(([k, q]) => ({ name: k, label: q, type: 'textarea', max: 2000 })), { name: 'word', label: 'Uma palavra para este mês', max: 40 }],
      onSubmit(v) {
        if (!Object.values(v).some(x => String(x).trim())) return 'Responda pelo menos uma pergunta.';
        Store.update(s => { s.reviews.monthly[ym] = { ...v, date: D.today() }; });
        toast('Retrospectiva guardada. Ela vai fazer parte da sua história do ano.', 'ok'); App.refresh();
      },
    });
  }

  window.Pages = window.Pages || {};
  Pages.retro = {
    title: 'Retrospectiva', tab: 'mes', ym: null,
    reviewModal, prevMonth,
    render(root) {
      const tab = Pages.retro.tab;
      root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Look how far I've come</div><h1>Retrospectiva</h1></div></div>
        <div class="theme-switch" style="max-width:320px;grid-template-columns:1fr 1fr;margin-bottom:16px"><button class="${tab === 'mes' ? 'active' : ''}" data-rtab="mes">Mês</button><button class="${tab === 'ano' ? 'active' : ''}" data-rtab="ano">Ano</button></div>
        ${tab === 'mes' ? monthView() : yearView()}`;
      App.hydrateImages(root);
      root.onclick = e => {
        const t = e.target.closest('button'); if (!t || t.disabled) return;
        const ds = t.dataset, ym = Pages.retro.ym || D.month();
        if (ds.rtab) { Pages.retro.tab = ds.rtab; return App.refresh(); }
        if (ds.ym) { Pages.retro.ym = ds.ym === 'now' ? null : ds.ym === 'prev' ? prevMonth(ym) : nextMonth(ym); if (Pages.retro.ym === D.month()) Pages.retro.ym = null; return App.refresh(); }
        if (t.hasAttribute('data-review')) return reviewModal(ym);
      };
    },
  };
})();
