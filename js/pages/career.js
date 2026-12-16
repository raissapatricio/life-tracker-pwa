/* Hub de Carreira: visão geral, caminhos e navegação para vagas, estudos, certificações, portfólio e finanças. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, bar } = UI;
  const S = () => Store.state;
  const SUBS = [['', 'Visão geral'], ['caminhos', 'Caminhos'], ['vagas', 'Vagas'], ['estudos', 'Estudos'], ['certificacoes', 'Certificações'], ['portfolio', 'Portfólio'], ['financas', 'Finanças']];

  function overview() {
    const sent = C.appsSentInWeek(), goal = S().career.weeklyApps, fun = C.funnel();
    const up = C.upcoming(5), mins = C.studyMinutesInWeek(), sgoal = S().career.weeklyStudyMinutes, next = C.nextStudy();
    const pf = S().portfolio, pub = pf.projects.filter(p => p.status === 'publicado').length;
    const ms = C.monthSummary(), reserve = S().finance.goals.find(g => g.reserve);
    const best = S().career.paths.map(p => ({ p, s: C.pathScore(p) })).filter(x => x.s !== null).sort((a, b) => b.s - a.s)[0];
    return `<div class="grid g-3">
      <section class="card">
        <div class="card-head"><h3>Candidaturas</h3><a class="link-btn" href="#/carreira/vagas">vagas</a></div>
        <div class="big-num">${sent}<small>de ${goal} nesta semana</small></div>
        <div class="water-glass"><i style="width:${Math.min(100, sent / goal * 100)}%;background:var(--chart-main)"></i></div>
        <div class="row wrap tiny muted" style="gap:10px">${C.APP_STATUS.filter(s => s.id !== 'encerrada').map(s => `<span>${s.label}: <b style="color:var(--ink)">${fun[s.id] || 0}</b></span>`).join('')}</div>
        <button class="btn soft sm" data-new-app style="margin-top:10px">${icon('plus')}Nova vaga</button>
      </section>
      <section class="card">
        <div class="card-head"><h3>Próximos passos</h3></div>
        ${up.length ? up.map(u => `<a class="kv" href="${u.href}" style="text-decoration:none;color:inherit"><span>${esc(u.text)}</span><b class="small">${esc(D.fmt(u.date))}</b></a>`).join('') : '<p class="small muted">Entrevistas, prazos de inscrição e provas com data aparecem aqui.</p>'}
      </section>
      <section class="card">
        <div class="card-head"><h3>Estudo</h3><a class="link-btn" href="#/carreira/estudos">trilhas</a></div>
        <div class="big-num">${D.hours(mins)}<small>de ${D.hours(sgoal)} na semana</small></div>
        <div class="water-glass"><i style="width:${Math.min(100, mins / sgoal * 100)}%;background:var(--chart-main)"></i></div>
        ${next ? `<p class="small" style="margin:0"><span class="muted">Próximo:</span> ${esc(next.item.title)} <span class="tiny muted">· ${esc(next.track.name)}</span></p>` : '<p class="small muted" style="margin:0">Crie sua primeira trilha em Estudos.</p>'}
        <button class="btn soft sm" data-study-log style="margin-top:10px">${icon('clock')}Registrar estudo</button>
      </section>
      <section class="card">
        <div class="card-head"><h3>Portfólio</h3><a class="link-btn" href="#/carreira/portfolio">abrir</a></div>
        <div class="kv"><span>Currículo, LinkedIn e GitHub</span><b>${Pages.portfolio.checksPct()}%</b></div>
        <div class="kv"><span>Projetos publicados</span><b>${pub}</b></div>
        <div class="kv"><span>Experiências descritas</span><b>${pf.experiences.length}</b></div>
        <div class="kv"><span>Currículo atualizado</span><b>${pf.cvUpdatedAt ? esc(D.fmt(pf.cvUpdatedAt)) : '—'}</b></div>
      </section>
      <section class="card">
        <div class="card-head"><h3>Finanças do mês</h3><a class="link-btn" href="#/carreira/financas">abrir</a></div>
        <div class="kv"><span>Entradas</span><b>${C.money(ms.inc)}</b></div>
        <div class="kv"><span>Saídas</span><b>${C.money(ms.out)}</b></div>
        ${reserve ? `<div style="margin-top:10px"><div class="row tiny muted"><span>Reserva de emergência</span><span class="spacer"></span><span>${C.money(C.goalSaved(reserve))} de ${C.money(reserve.target)}</span></div>${bar(Math.min(100, C.goalSaved(reserve) / reserve.target * 100))}</div>` : '<p class="small muted" style="margin-top:8px">Sem reserva de emergência ainda.</p>'}
      </section>
      <section class="card">
        <div class="card-head"><h3>Caminho</h3><a class="link-btn" href="#/carreira/caminhos">explorar</a></div>
        ${best ? `<p class="small muted" style="margin:0">Pela sua avaliação, o caminho mais forte hoje é</p><div class="big-num" style="font-size:1.35rem;margin:6px 0">${esc(best.p.name)}</div>${bar(best.s)}<p class="tiny muted" style="margin-top:6px">Reavalie conforme pesquisar vagas: a decisão pode mudar, e tudo bem.</p>`
          : '<p class="small muted" style="margin:0">Ainda em dúvida entre dados, IA, software e TI? Compare os caminhos com critérios claros.</p><a class="btn sm" href="#/carreira/caminhos" style="margin-top:10px">Comparar caminhos</a>'}
      </section>
    </div>`;
  }

  // ---------- caminhos ----------
  function pathModal(path) {
    const isNew = !path, p = path || {};
    formModal({
      title: isNew ? 'Novo caminho' : p.name,
      intro: 'Dê de 1 a 5 em cada critério. Baseie-se nas vagas que você encontra, não só na intuição. Deixe em branco o que ainda não sabe.',
      values: { name: p.name || '', notes: p.notes || '', ...Object.fromEntries(C.CRITERIA.map(c => [c.id, (p.scores || {})[c.id] ? String(p.scores[c.id]) : ''])) },
      fields: [
        ...(isNew ? [{ name: 'name', label: 'Caminho', required: true, max: 60 }] : []),
        ...C.CRITERIA.map(c => ({ name: c.id, label: c.label, type: 'chips', hint: c.hint, options: [{ value: '', label: '?' }, ...[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: String(n) }))] })),
        { name: 'notes', label: 'Anotações', type: 'textarea', max: 2000, placeholder: 'O que você descobriu: tipos de vaga, ferramentas pedidas, pessoas da área com quem conversou…' },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.career.paths = s.career.paths.filter(x => x.id !== p.id); }); App.refresh(); },
      onSubmit(v) {
        const scores = {}; C.CRITERIA.forEach(c => { if (v[c.id]) scores[c.id] = Number(v[c.id]); });
        Store.update(s => { if (isNew) s.career.paths.push({ id: uid(), name: v.name, scores, notes: v.notes }); else Object.assign(s.career.paths.find(x => x.id === p.id), { scores, notes: v.notes }); });
        App.refresh();
      },
    });
  }

  function pathsView() {
    const paths = S().career.paths.map(p => ({ p, s: C.pathScore(p) })).sort((a, b) => (b.s ?? -1) - (a.s ?? -1));
    const have = new Set(S().career.paths.map(p => p.name)), missing = C.PATHS.filter(n => !have.has(n));
    return `<section class="card tinted" style="margin-bottom:14px">
        <h3>Como decidir com mais clareza</h3>
        <p class="small muted" style="margin:6px 0 0">Avalie cada caminho pelos critérios que importam para você. O app calcula uma nota ponderada e mostra o que as vagas que você salvou dizem sobre cada área. Não é uma resposta definitiva: é um jeito de transformar dúvida em informação.</p>
      </section>
      <section class="card" style="margin-bottom:14px">
        <div class="card-head"><div><h3>Quanto cada critério pesa para você</h3><div class="tiny muted">1 = pouco · 3 = muito</div></div></div>
        ${C.CRITERIA.map(c => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="small" style="flex:1">${c.label}</span>${[1, 2, 3].map(w => `<button class="btn ${C.weight(c.id) === w ? '' : 'ghost'} sm" data-w="${c.id}:${w}" style="min-width:38px" aria-label="${c.label}: peso ${w}">${w}</button>`).join('')}</div>`).join('')}
      </section>
      <div class="row wrap" style="margin-bottom:10px"><h2 style="flex:1">Caminhos</h2>${missing.length ? `<button class="btn ghost sm" data-add-paths>Sugestões (${missing.length})</button>` : ''}<button class="btn sm" data-new-path>${icon('plus')}Caminho</button></div>
      ${paths.length ? `<div class="grid g-2">${paths.map(({ p, s }) => { const ev = C.pathEvidence(p.name); return `<section class="card" data-pid="${p.id}" style="cursor:pointer;padding:16px">
        <div class="row"><b style="flex:1">${esc(p.name)}</b><span class="big-num" style="font-size:1.3rem">${s === null ? '—' : s}</span></div>
        <div style="margin:8px 0">${bar(s || 0)}</div>
        <div class="row wrap tiny muted" style="gap:8px">${C.CRITERIA.map(c => `<span>${c.label}: <b style="color:var(--ink)">${(p.scores || {})[c.id] || '?'}</b></span>`).join('')}</div>
        ${ev ? `<div class="info-box" style="margin-top:10px;font-size:.78rem">Das suas vagas salvas: ${ev.n} ${ev.n === 1 ? 'vaga' : 'vagas'} · ${ev.remotePct}% remotas ou híbridas${ev.salAvg ? ` · média informada ${C.money(ev.salAvg)} (${ev.salN})` : ''}</div>` : '<p class="tiny muted" style="margin:8px 0 0">Salve vagas com essa área para ver dados reais aqui.</p>'}
      </section>`; }).join('')}</div>` : `<div class="card">${empty('Nenhum caminho ainda', 'Adicione as sugestões (dados, IA, software, TI, educação) e avalie cada uma.')}</div>`}`;
  }

  window.Pages = window.Pages || {};
  Pages.career = {
    title: 'Carreira',
    render(root, sub) {
      sub = sub || '';
      if (!SUBS.some(([v]) => v === sub)) sub = '';
      root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Independência, passo a passo</div><h1>Carreira</h1></div></div>
        <nav class="subnav" aria-label="Áreas de carreira">${SUBS.map(([v, l]) => `<a href="#/carreira${v ? '/' + v : ''}" class="${sub === v ? 'active' : ''}" ${sub === v ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
        <div data-sub></div>`;
      const box = root.querySelector('[data-sub]');
      const map = { vagas: () => Pages.jobs.render(box), estudos: () => Pages.studies.render(box, 'trilhas'), certificacoes: () => Pages.studies.render(box, 'certs'), portfolio: () => Pages.portfolio.render(box), financas: () => Pages.finance.render(box) };
      if (map[sub]) { if (sub !== 'estudos' && sub !== 'certificacoes') { Pages.studies.track = null; Pages.studies.cert = null; } map[sub](); root.onclick = null; return; }

      box.innerHTML = sub === 'caminhos' ? pathsView() : overview();
      box.onclick = e => {
        const t = e.target.closest('button, [data-pid]'); if (!t) return;
        const ds = t.dataset;
        if (t.hasAttribute('data-new-app')) return Pages.jobs.appModal();
        if (t.hasAttribute('data-study-log')) return Pages.studies.logModal();
        if (ds.w) { const [id, w] = ds.w.split(':'); Store.update(s => { s.career.weights[id] = Number(w); }); return App.refresh(); }
        if (t.hasAttribute('data-new-path')) return pathModal();
        if (ds.pid) return pathModal(S().career.paths.find(p => p.id === ds.pid));
        if (t.hasAttribute('data-add-paths')) { const have = new Set(S().career.paths.map(p => p.name)); Store.update(s => C.PATHS.filter(n => !have.has(n)).forEach(n => s.career.paths.push({ id: uid(), name: n, scores: {}, notes: '' }))); toast('Caminhos adicionados. Toque em cada um para avaliar.', 'ok'); return App.refresh(); }
      };
    },
  };
})();
