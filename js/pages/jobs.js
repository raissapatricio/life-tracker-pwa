/* Vagas (candidaturas) e concursos públicos. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, bar } = UI;
  const S = () => Store.state;
  const MODES = { remoto: 'Remoto', hibrido: 'Híbrido', presencial: 'Presencial' };
  const LEVELS = ['Estágio', 'Júnior', 'Trainee', 'Aprendiz', 'Outro'];
  const stLabel = id => (C.APP_STATUS.find(s => s.id === id) || {}).label || id;
  const cLabel = id => (C.CONC_STATUS.find(s => s.id === id) || {}).label || id;

  function appModal(app) {
    const isNew = !app, a = app || {};
    formModal({
      title: isNew ? 'Nova vaga' : 'Editar vaga',
      values: { level: 'Estágio', mode: 'remoto', status: 'salva', path: '', ...a },
      fields: [
        { name: 'role', label: 'Cargo', required: true, max: 100, placeholder: 'Ex.: Estagiária de Dados' },
        { name: 'company', label: 'Empresa', required: true, max: 80 },
        { name: 'level', label: 'Nível', type: 'select', half: true, options: LEVELS.map(l => ({ value: l, label: l })) },
        { name: 'path', label: 'Área', type: 'select', half: true, options: [{ value: '', label: '—' }, ...C.PATHS.map(p => ({ value: p, label: p }))] },
        { name: 'mode', label: 'Modalidade', type: 'chips', options: Object.entries(MODES).map(([v, l]) => ({ value: v, label: l })) },
        { name: 'salary', label: 'Salário/bolsa (R$ por mês)', type: 'number', min: 0, max: 100000, step: 50, hint: 'Se a vaga informar. Ajuda a comparar áreas em "Caminhos".' },
        { name: 'link', label: 'Link da vaga', type: 'url', max: 400 },
        { name: 'requirements', label: 'Requisitos', type: 'textarea', max: 2000, placeholder: 'Cole os requisitos principais.' },
        { name: 'match', label: 'Quanto dos requisitos você atende? (%)', type: 'number', min: 0, max: 100, step: 5, hint: 'Requisitos costumam ser uma lista de desejos, não uma exigência total. Atende boa parte e quer aprender o resto? Candidate-se.' },
        { name: 'status', label: 'Situação', type: 'select', half: true, options: C.APP_STATUS.map(s => ({ value: s.id, label: s.label })) },
        { name: 'appliedAt', label: 'Data da candidatura', type: 'date', half: true, validate: v => v && v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'nextStep', label: 'Próximo passo', max: 100, placeholder: 'Ex.: Entrevista com RH', half: true },
        { name: 'nextDate', label: 'Data do próximo passo', type: 'date', half: true },
        { name: 'notes', label: 'Observações', type: 'textarea', max: 2000 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.career.apps = s.career.apps.filter(x => x.id !== a.id); }); App.refresh(); },
      onSubmit(v) {
        if (v.status !== 'salva' && !v.appliedAt) v.appliedAt = D.today();
        const wasSent = a.status && a.status !== 'salva';
        Store.update(s => {
          if (isNew) s.career.apps.push({ id: uid(), createdAt: new Date().toISOString(), history: [{ date: D.today(), status: v.status }], ...v });
          else { const t = s.career.apps.find(x => x.id === a.id); if (t.status !== v.status) (t.history = t.history || []).push({ date: D.today(), status: v.status }); Object.assign(t, v); }
        });
        celebrate(v.status, wasSent);
        App.refresh();
      },
    });
  }

  // Candidatar-se dá medo: cada envio vira uma pequena vitória.
  function celebrate(status, wasSent) {
    if (status === 'enviada' && !wasSent) {
      const n = C.appsSentInWeek(), goal = S().career.weeklyApps;
      Store.update(s => s.wins.push({ id: uid(), date: D.today(), area: 'carreira', text: 'Enviei uma candidatura (mesmo com medo)' }));
      toast(n >= goal ? `Meta de candidaturas da semana batida (${n}/${goal})!` : `Candidatura enviada (${n}/${goal} na semana). Coragem conta.`, 'ok');
    } else if (status === 'processo') toast('Você avançou no processo. Isso já é resultado do seu esforço.', 'ok');
    else if (status === 'oferta') { Store.update(s => s.wins.push({ id: uid(), date: D.today(), area: 'carreira', text: 'Recebi uma oferta de trabalho!' })); toast('Uma oferta! Registrei nas suas vitórias.', 'ok'); }
    else toast('Vaga salva.', 'ok');
  }

  function concModal(conc) {
    const isNew = !conc, c = conc || {};
    formModal({
      title: isNew ? 'Novo concurso' : 'Editar concurso',
      values: { status: 'acompanhando', ...c },
      fields: [
        { name: 'org', label: 'Órgão', required: true, max: 100, placeholder: 'Ex.: Prefeitura, instituto federal, tribunal' },
        { name: 'role', label: 'Cargo', required: true, max: 100 },
        { name: 'board', label: 'Banca', max: 60, half: true },
        { name: 'status', label: 'Situação', type: 'select', half: true, options: C.CONC_STATUS.map(s => ({ value: s.id, label: s.label })) },
        { name: 'salary', label: 'Salário (R$)', type: 'number', min: 0, max: 100000, step: 50, half: true },
        { name: 'fee', label: 'Taxa de inscrição (R$)', type: 'number', min: 0, max: 5000, step: 1, half: true, hint: 'Veja no edital se há isenção.' },
        { name: 'regEnd', label: 'Inscrições até', type: 'date', half: true },
        { name: 'examDate', label: 'Data da prova', type: 'date', half: true },
        { name: 'link', label: 'Link do edital', type: 'url', max: 400 },
        { name: 'notes', label: 'Conteúdo da prova e observações', type: 'textarea', max: 3000 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.career.concursos = s.career.concursos.filter(x => x.id !== c.id); }); App.refresh(); },
      onSubmit(v) {
        Store.update(s => { if (isNew) s.career.concursos.push({ id: uid(), ...v }); else Object.assign(s.career.concursos.find(x => x.id === c.id), v); });
        toast('Concurso salvo.', 'ok'); App.refresh();
      },
    });
  }

  const daysTo = k => { const n = D.diff(D.today(), k); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n > 0 ? `em ${n} dias` : `há ${-n} dias`; };

  function appsView() {
    const f = Pages.jobs.filter, all = S().career.apps;
    const list = all.filter(a => f === 'ativas' ? a.status !== 'encerrada' : f ? a.status === f : true)
      .sort((x, y) => (x.nextDate || '9').localeCompare(y.nextDate || '9') || (y.createdAt || '').localeCompare(x.createdAt || ''));
    const sent = C.appsSentInWeek(), goal = S().career.weeklyApps, fun = C.funnel();
    return `
      <section class="card tinted" style="margin-bottom:14px">
        <div class="row wrap"><div style="flex:1;min-width:200px"><div class="eyebrow">Candidaturas desta semana</div><div class="big-num" style="margin-top:4px">${sent}<small>de ${goal}</small></div></div>
          <button class="btn" data-new-app>${icon('plus')}Nova vaga</button></div>
        <div class="water-glass"><i style="width:${Math.min(100, sent / goal * 100)}%;background:var(--chart-main)"></i></div>
        <p class="small muted" style="margin:0">Você não precisa atender 100% dos requisitos. O pior que pode acontecer é um "não", e cada candidatura é treino. <button class="link-btn tiny" data-app-goal>ajustar meta</button></p>
      </section>
      <div class="tabs">${[['ativas', 'Ativas'], ...C.APP_STATUS.map(s => [s.id, s.label]), ['', 'Todas']].map(([v, l]) => `<button class="${f === v ? 'active' : ''}" data-af="${v}">${l}${v && v !== 'ativas' ? ` <span class="muted">${fun[v] || 0}</span>` : ''}</button>`).join('')}</div>
      ${list.length ? `<div class="grid g-2">${list.map(a => `<section class="card" data-app="${a.id}" style="cursor:pointer;padding:16px">
        <div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(a.role)}</b><div class="small muted">${esc(a.company)}</div></div><span class="tag">${esc(stLabel(a.status))}</span></div>
        <div class="row wrap" style="gap:6px;margin-top:8px">${a.level ? `<span class="tag">${esc(a.level)}</span>` : ''}${a.mode ? `<span class="tag">${MODES[a.mode]}</span>` : ''}${a.path ? `<span class="tag">${esc(a.path)}</span>` : ''}${a.salary ? `<span class="tag">${C.money(a.salary)}</span>` : ''}</div>
        ${a.match !== '' && a.match != null ? `<div class="row" style="margin-top:10px"><span class="tiny muted" style="width:120px">Requisitos que atendo</span><div style="flex:1">${bar(a.match)}</div><span class="tiny muted">${a.match}%</span></div>` : ''}
        ${a.nextDate && a.status !== 'encerrada' ? `<div class="small" style="margin-top:8px">${icon('clock').replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} ${esc(a.nextStep || 'Próximo passo')} · <b>${esc(D.fmt(a.nextDate))}</b> <span class="muted">(${daysTo(a.nextDate)})</span></div>` : ''}
        <div class="row wrap" style="gap:6px;margin-top:10px">
          ${a.status === 'salva' ? `<button class="btn sm" data-sent="${a.id}">Marquei como enviada</button>` : ''}
          ${a.link ? `<a class="btn ghost sm" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">Abrir vaga</a>` : ''}
        </div>
      </section>`).join('')}</div>`
        : `<div class="card">${empty(all.length ? 'Nada neste filtro' : 'Nenhuma vaga ainda', 'Salve vagas que te interessam, mesmo que ainda não se sinta pronta(o). Ver o que o mercado pede também orienta seus estudos.')}</div>`}`;
  }

  function concView() {
    const list = S().career.concursos.slice().sort((a, b) => (a.examDate || a.regEnd || '9').localeCompare(b.examDate || b.regEnd || '9'));
    return `
      <div class="row wrap" style="margin-bottom:14px"><p class="small muted" style="flex:1;min-width:220px;margin:0">Concursos trazem estabilidade. Acompanhe editais em sites oficiais e confira sempre o edital antes de se inscrever.</p><button class="btn sm" data-new-conc>${icon('plus')}Novo concurso</button></div>
      ${list.length ? `<div class="grid g-2">${list.map(c => `<section class="card" data-conc="${c.id}" style="cursor:pointer;padding:16px">
        <div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(c.role)}</b><div class="small muted">${esc(c.org)}${c.board ? ' · banca ' + esc(c.board) : ''}</div></div><span class="tag">${esc(cLabel(c.status))}</span></div>
        <div class="row wrap" style="gap:6px;margin-top:8px">${c.salary ? `<span class="tag">${C.money(c.salary)}</span>` : ''}${c.fee !== '' && c.fee != null ? `<span class="tag">taxa ${C.money(c.fee)}</span>` : ''}</div>
        ${c.regEnd ? `<div class="kv"><span>Inscrições até</span><span>${esc(D.fmt(c.regEnd))} <span class="muted">(${daysTo(c.regEnd)})</span></span></div>` : ''}
        ${c.examDate ? `<div class="kv"><span>Prova</span><span>${esc(D.fmt(c.examDate))} <span class="muted">(${daysTo(c.examDate)})</span></span></div>` : ''}
        ${c.link ? `<a class="btn ghost sm" href="${esc(c.link)}" target="_blank" rel="noopener noreferrer" style="margin-top:8px">Edital</a>` : ''}
      </section>`).join('')}</div>` : `<div class="card">${empty('Nenhum concurso acompanhado', 'Quando aparecer um edital interessante, registre aqui com as datas.')}</div>`}`;
  }

  window.Pages = window.Pages || {};
  Pages.jobs = {
    seg: 'vagas', filter: 'ativas',
    appModal,
    render(root) {
      const seg = Pages.jobs.seg;
      root.innerHTML = `<div class="theme-switch" style="max-width:320px;grid-template-columns:1fr 1fr;margin-bottom:16px">
          <button class="${seg === 'vagas' ? 'active' : ''}" data-seg="vagas">Vagas</button><button class="${seg === 'concursos' ? 'active' : ''}" data-seg="concursos">Concursos</button></div>
        ${seg === 'vagas' ? appsView() : concView()}`;
      root.onclick = e => {
        const t = e.target.closest('button, [data-app], [data-conc]');
        if (!t || e.target.closest('a')) return;
        const ds = t.dataset;
        if (ds.seg) { Pages.jobs.seg = ds.seg; return App.refresh(); }
        if (ds.af !== undefined) { Pages.jobs.filter = ds.af; return App.refresh(); }
        if (t.hasAttribute('data-new-app')) return appModal();
        if (t.hasAttribute('data-new-conc')) return concModal();
        if (ds.sent) {
          Store.update(s => { const a = s.career.apps.find(x => x.id === ds.sent); a.status = 'enviada'; a.appliedAt = a.appliedAt || D.today(); (a.history = a.history || []).push({ date: D.today(), status: 'enviada' }); });
          celebrate('enviada', false); return App.refresh();
        }
        if (t.hasAttribute('data-app-goal')) return formModal({
          title: 'Meta de candidaturas', intro: 'Uma meta pequena e constante vence o medo melhor que uma meta grande. Dá para ajustar quando quiser.',
          values: { n: S().career.weeklyApps },
          fields: [{ name: 'n', label: 'Candidaturas por semana', type: 'number', min: 1, max: 50, step: 1, required: true }],
          onSubmit(v) { Store.update(s => { s.career.weeklyApps = v.n; }); App.refresh(); },
        });
        if (ds.app) return appModal(S().career.apps.find(a => a.id === ds.app));
        if (ds.conc) return concModal(S().career.concursos.find(c => c.id === ds.conc));
      };
    },
  };
})();
