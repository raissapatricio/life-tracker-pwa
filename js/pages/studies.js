/* Trilhas de estudo (módulos, conteúdos, práticas e projetos) e certificações. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, bar, confirm } = UI;
  const S = () => Store.state;

  // Modelos de trilha: só a estrutura (o que estudar e em que ordem). Links de material você adiciona.
  const c = t => [t, 'conteudo'], p = t => [t, 'pratica'], j = t => [t, 'projeto'];
  const TEMPLATES = [
    { name: 'Python para dados', modules: [
      { title: 'Fundamentos', items: [c('Variáveis e tipos'), c('Condicionais e laços'), c('Funções'), p('Exercícios de lógica')] },
      { title: 'Estruturas de dados e arquivos', items: [c('Listas, dicionários e conjuntos'), c('Ler e escrever arquivos CSV'), j('Mini-projeto: organizador de gastos em CSV')] },
      { title: 'Bibliotecas de dados', items: [c('NumPy básico'), c('pandas: ler, filtrar e agrupar'), p('Limpar uma base de dados pública')] },
      { title: 'Visualização', items: [c('matplotlib e seaborn'), p('Gráficos de uma análise')] },
      { title: 'Projeto final', items: [j('Análise exploratória em notebook, publicada no GitHub')] },
    ] },
    { name: 'SQL', modules: [
      { title: 'Consultas básicas', items: [c('SELECT, WHERE e ORDER BY'), p('Exercícios de consultas')] },
      { title: 'Agregações', items: [c('GROUP BY, HAVING e funções de agregação'), p('Exercícios de agregação')] },
      { title: 'Consultas avançadas', items: [c('JOINs'), c('Subconsultas e CTEs'), c('Funções de janela')] },
      { title: 'Projeto', items: [j('Responder perguntas de negócio com SQL em uma base pública')] },
    ] },
    { name: 'Estatística', modules: [
      { title: 'Estatística descritiva', items: [c('Média, mediana, moda e dispersão'), c('Distribuições')] },
      { title: 'Probabilidade', items: [c('Probabilidade básica'), p('Exercícios')] },
      { title: 'Inferência', items: [c('Amostragem e intervalos de confiança'), c('Testes de hipótese'), p('Teste A/B na prática')] },
      { title: 'Relações entre variáveis', items: [c('Correlação'), c('Regressão linear')] },
    ] },
    { name: 'Análise e visualização de dados', modules: [
      { title: 'Pensamento analítico', items: [c('Perguntas de negócio e métricas'), p('Limpeza e preparação de dados')] },
      { title: 'Comunicação', items: [c('Boas práticas de gráficos'), c('Storytelling com dados')] },
      { title: 'Projeto', items: [j('Relatório com recomendações a partir de dados públicos')] },
    ] },
    { name: 'Power BI', modules: [
      { title: 'Preparação', items: [c('Power Query: importar e transformar')] },
      { title: 'Modelagem', items: [c('Relacionamentos e esquema estrela'), c('DAX básico')] },
      { title: 'Projeto', items: [j('Dashboard com dados públicos'), c('Publicar e compartilhar')] },
    ] },
    { name: 'Banco de dados', modules: [
      { title: 'Modelagem', items: [c('Modelo relacional e normalização'), c('Chaves e índices')] },
      { title: 'Prática', items: [p('PostgreSQL ou MySQL na prática'), j('Modelar um banco para um caso real')] },
    ] },
    { name: 'Machine Learning', modules: [
      { title: 'Conceitos', items: [c('Aprendizado supervisionado e não supervisionado'), c('Treino, teste e overfitting')] },
      { title: 'Modelos', items: [c('Regressão e classificação com scikit-learn'), c('Métricas de avaliação'), c('Validação cruzada')] },
      { title: 'Projetos', items: [j('Modelo preditivo com base pública'), p('Participar de uma competição iniciante')] },
    ] },
    { name: 'Inteligência Artificial', modules: [
      { title: 'Fundamentos', items: [c('O que é IA e como funcionam redes neurais'), c('Como funcionam os modelos de linguagem (LLMs)')] },
      { title: 'Na prática', items: [p('Engenharia de prompt'), j('Mini-app que usa uma API de IA')] },
      { title: 'Responsabilidade', items: [c('Ética, privacidade e vieses em IA')] },
    ] },
    { name: 'Engenharia de dados', modules: [
      { title: 'Fundamentos', items: [c('Pipelines ETL e ELT'), c('Data warehouse e data lake')] },
      { title: 'Ferramentas', items: [p('Ingestão com Python e SQL'), c('Conceitos de orquestração'), c('Armazenamento em nuvem')] },
      { title: 'Projeto', items: [j('Pipeline simples com dados públicos')] },
    ] },
  ];
  // Nomes para pesquisar. Preço, idioma e validade mudam: confira sempre no site oficial.
  const CERT_IDEAS = [
    { name: 'Microsoft Azure Data Fundamentals (DP-900)', provider: 'Microsoft', why: 'Conceitos de dados relacionais, não relacionais e análise. Boa porta de entrada para a área de dados.' },
    { name: 'Microsoft Power BI Data Analyst (PL-300)', provider: 'Microsoft', why: 'Muito pedida em vagas de análise de dados com Power BI.' },
    { name: 'Microsoft Azure Fundamentals (AZ-900)', provider: 'Microsoft', why: 'Fundamentos de nuvem, úteis para qualquer área de TI.' },
    { name: 'AWS Certified Cloud Practitioner', provider: 'Amazon Web Services', why: 'Fundamentos de nuvem na AWS.' },
    { name: 'Google Data Analytics (certificado profissional)', provider: 'Google / Coursera', why: 'Certificado de curso (não é prova), voltado para iniciantes em análise de dados.' },
  ];
  const STATUS_CYCLE = { todo: 'doing', doing: 'done', done: 'todo' };
  const STATUS_LABEL = { todo: 'A estudar', doing: 'Estudando', done: 'Concluído' };

  const clone = tpl => ({ id: uid(), name: tpl.name, createdAt: new Date().toISOString(), modules: tpl.modules.map(m => ({ id: uid(), title: m.title, items: m.items.map(([title, kind]) => ({ id: uid(), title, kind, status: 'todo', link: '' })) })) });

  function logModal(preset = {}) {
    const tracks = S().career.tracks;
    formModal({
      title: 'Registrar sessão de estudo',
      values: { date: D.today(), minutes: 30, trackId: tracks[0] ? tracks[0].id : '', ...preset },
      fields: [
        { name: 'trackId', label: 'Trilha', type: 'select', options: [{ value: '', label: 'Outro / geral' }, ...tracks.map(t => ({ value: t.id, label: t.name }))] },
        { name: 'minutes', label: 'Minutos', type: 'number', min: 5, max: 720, step: 5, required: true, half: true },
        { name: 'date', label: 'Data', type: 'date', required: true, half: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'note', label: 'O que estudou?', max: 200 },
      ],
      onSubmit(v) { Store.update(s => s.career.studyLog.push({ id: uid(), ...v })); toast(v.minutes <= 15 ? 'Registrado. 15 minutos todo dia somam muito.' : 'Sessão registrada.', 'ok'); App.refresh(); },
    });
  }

  function templatesModal() {
    const have = new Set(S().career.tracks.map(t => t.name));
    UI.modal({
      title: 'Modelos de trilha',
      html: `<p class="small muted">Estruturas prontas para começar (módulos e o que estudar em cada um). Depois você edita tudo e adiciona links de material. Para dados, uma ordem comum é: Python → SQL → Estatística → Análise → Power BI → Machine Learning.</p>
        <div class="suggest-list">${TEMPLATES.map((t, i) => `<label><input type="checkbox" value="${i}" ${have.has(t.name) ? 'disabled' : ''}><span><b class="small">${esc(t.name)}</b>${have.has(t.name) ? ' <span class="tiny muted">(já adicionada)</span>' : ''}<br><span class="tiny muted">${t.modules.length} módulos · ${t.modules.reduce((s, m) => s + m.items.length, 0)} itens</span></span></label>`).join('')}</div>
        <p class="tiny muted">Dica: comece com uma ou duas trilhas. Estudar tudo ao mesmo tempo é o jeito mais rápido de não terminar nada.</p>
        <div class="modal-actions"><button class="btn ghost" data-close>Cancelar</button><button class="btn" data-ok>Adicionar</button></div>`,
      onMount(body, close) {
        body.querySelector('[data-ok]').onclick = () => {
          const sel = [...body.querySelectorAll('input:checked')].map(i => TEMPLATES[i.value]);
          if (!sel.length) { toast('Escolha pelo menos uma trilha.', 'error'); return; }
          Store.update(s => sel.forEach(t => s.career.tracks.push(clone(t))));
          close(); toast(`${sel.length} ${sel.length === 1 ? 'trilha adicionada' : 'trilhas adicionadas'}.`, 'ok'); App.refresh();
        };
      },
    });
  }

  function itemModal(track, mod, item) {
    const isNew = !item, it = item || {};
    formModal({
      title: isNew ? 'Novo item' : 'Editar item',
      values: { kind: 'conteudo', status: 'todo', ...it },
      fields: [
        { name: 'title', label: 'O que estudar/fazer', required: true, max: 140 },
        { name: 'kind', label: 'Tipo', type: 'chips', options: Object.entries(C.ITEM_KINDS).map(([v, l]) => ({ value: v, label: l })) },
        { name: 'status', label: 'Situação', type: 'chips', options: Object.entries(STATUS_LABEL).map(([v, l]) => ({ value: v, label: l })) },
        { name: 'link', label: 'Link do material (opcional)', type: 'url', max: 400 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { const m = findMod(s, track.id, mod.id); m.items = m.items.filter(x => x.id !== it.id); }); App.refresh(); },
      onSubmit(v) {
        Store.update(s => { const m = findMod(s, track.id, mod.id); if (isNew) m.items.push({ id: uid(), ...v }); else Object.assign(m.items.find(x => x.id === it.id), v); });
        App.refresh();
      },
    });
  }
  const findTrack = (s, id) => s.career.tracks.find(t => t.id === id);
  const findMod = (s, tid, mid) => findTrack(s, tid).modules.find(m => m.id === mid);

  function tracksView() {
    const tracks = S().career.tracks, mins = C.studyMinutesInWeek(), goal = S().career.weeklyStudyMinutes, next = C.nextStudy();
    return `<div class="grid g-3">
      <section class="card">
        <div class="card-head"><h3>Estudo nesta semana</h3><button class="btn sm" data-log>${icon('plus')}Sessão</button></div>
        <div class="big-num">${D.hours(mins)}<small>de ${D.hours(goal)}</small></div>
        <div class="water-glass"><i style="width:${Math.min(100, mins / goal * 100)}%;background:var(--chart-main)"></i></div>
        ${next ? `<p class="small" style="margin:8px 0 0"><span class="muted">Próximo passo:</span> <b>${esc(next.item.title)}</b><br><span class="tiny muted">${esc(next.track.name)} · ${esc(next.module.title)}</span></p>` : '<p class="small muted">Crie uma trilha para receber o próximo passo aqui.</p>'}
        <button class="link-btn tiny" data-study-goal style="margin-top:6px">ajustar meta</button>
      </section>
      <section class="card span-2"><div class="card-head"><div><h3>Minutos por semana</h3><div class="tiny muted">últimas 8 semanas</div></div></div><div class="chart-wrap" data-chart="study"></div></section>
    </div>
    <div class="row wrap" style="margin:20px 0 10px"><h2 style="flex:1">Trilhas</h2><button class="btn ghost sm" data-templates>Modelos</button><button class="btn sm" data-new-track>${icon('plus')}Nova trilha</button></div>
    ${tracks.length ? `<div class="grid g-3">${tracks.map(t => { const it = C.trackItems(t), pr = C.trackProgress(t); return `<section class="card" data-track="${t.id}" style="cursor:pointer">
      <b>${esc(t.name)}</b>
      <div style="margin:10px 0 6px">${bar(pr)}</div>
      <div class="row tiny muted"><span>${pr}% concluído</span><span class="spacer"></span><span>${it.filter(i => i.status === 'doing').length} estudando · ${it.filter(i => i.status === 'todo').length} a estudar</span></div>
    </section>`; }).join('')}</div>` : `<div class="card">${empty('Nenhuma trilha ainda', 'Comece por um modelo (Python, SQL, Power BI…) e adapte do seu jeito.')}</div>`}`;
  }

  function trackDetail(t) {
    const pr = C.trackProgress(t);
    return `<button class="link-btn row" data-back style="gap:4px;margin-bottom:12px">${icon('chevL').replace('<svg', '<svg width="16" height="16"')}Trilhas</button>
      <section class="card tinted" style="margin-bottom:14px">
        <div class="row wrap"><h2 style="flex:1">${esc(t.name)}</h2><button class="btn ghost sm" data-rename>${icon('edit')}Renomear</button><button class="btn ghost sm" data-log-track>${icon('clock')}Registrar estudo</button></div>
        <div class="row" style="margin-top:10px"><div style="flex:1">${bar(pr)}</div><b>${pr}%</b></div>
        <p class="tiny muted" style="margin:8px 0 0">Toque no círculo para mudar: a estudar → estudando → concluído.</p>
      </section>
      ${t.modules.map(m => `<section class="card" style="margin-bottom:12px">
        <div class="card-head"><h3>${esc(m.title)}</h3><div class="row" style="gap:0"><button class="icon-btn" data-add-item="${m.id}" aria-label="Adicionar item">${icon('plus')}</button><button class="icon-btn" data-del-mod="${m.id}" aria-label="Excluir módulo">${icon('trash')}</button></div></div>
        ${m.items.map(i => `<div class="t-row ${i.status === 'done' ? 'done' : ''}">
          <button class="check ${i.status === 'done' ? 'on' : i.status === 'doing' ? 'min' : ''}" data-cycle="${m.id}:${i.id}" aria-label="${STATUS_LABEL[i.status]}: mudar situação" title="${STATUS_LABEL[i.status]}">${icon(i.status === 'doing' ? 'play' : 'check')}</button>
          <div class="grow" data-edit-item="${m.id}:${i.id}" style="cursor:pointer"><div class="t-title">${esc(i.title)}</div><div class="t-sub">${C.ITEM_KINDS[i.kind] || ''}${i.status === 'doing' ? ' · estudando' : ''}</div></div>
          ${i.link ? `<a class="icon-btn" href="${esc(i.link)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir material">${icon('chevR')}</a>` : ''}</div>`).join('') || '<p class="small muted">Sem itens.</p>'}
      </section>`).join('')}
      <div class="row wrap"><button class="btn soft sm" data-add-mod>${icon('plus')}Novo módulo</button><span class="spacer"></span><button class="btn danger sm" data-del-track>${icon('trash')}Excluir trilha</button></div>`;
  }

  // ---------- certificações ----------
  function certModal(cert) {
    const isNew = !cert, ce = cert || {};
    formModal({
      title: isNew ? 'Nova certificação' : 'Editar certificação',
      values: { status: 'pesquisando', ...ce },
      fields: [
        { name: 'name', label: 'Certificação', required: true, max: 120 },
        { name: 'provider', label: 'Emissor', max: 80, half: true },
        { name: 'status', label: 'Situação', type: 'select', half: true, options: C.CERT_STATUS.map(s => ({ value: s.id, label: s.label })) },
        { name: 'targetDate', label: 'Data prevista da prova', type: 'date', half: true },
        { name: 'cost', label: 'Custo da prova (R$)', type: 'number', min: 0, max: 20000, step: 1, half: true, hint: 'Confira no site oficial. Às vezes há descontos ou vouchers.' },
        { name: 'prereqs', label: 'Pré-requisitos', type: 'textarea', max: 1000 },
        { name: 'notes', label: 'Por que essa certificação faz sentido para minha carreira?', type: 'textarea', max: 1000 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.career.certs = s.career.certs.filter(x => x.id !== ce.id); }); Pages.studies.cert = null; App.refresh(); },
      onSubmit(v) {
        const conquered = v.status === 'conquistada' && ce.status !== 'conquistada';
        Store.update(s => {
          if (isNew) s.career.certs.push({ id: uid(), topics: [], links: [], mocks: [], ...v });
          else Object.assign(s.career.certs.find(x => x.id === ce.id), v);
          if (conquered) s.wins.push({ id: uid(), date: D.today(), area: 'carreira', text: `Conquistei a certificação ${v.name}` });
        });
        toast(conquered ? 'Certificação conquistada! Registrei nas suas vitórias.' : 'Certificação salva.', 'ok'); App.refresh();
      },
    });
  }

  function certsView() {
    const certs = S().career.certs;
    const have = new Set(certs.map(c => c.name));
    return `<div class="row wrap" style="margin-bottom:12px"><p class="small muted" style="flex:1;min-width:220px;margin:0">Menos certificados, mais coerência: cada um deve apontar para o caminho que você escolheu. Uma sequência comum é fundamentos → ferramenta da área → especialização.</p><button class="btn sm" data-new-cert>${icon('plus')}Nova</button></div>
      ${certs.length ? `<div class="grid g-2">${certs.map(ce => { const pr = C.certProgress(ce), last = (ce.mocks || []).slice().sort((a, b) => b.date.localeCompare(a.date))[0]; return `<section class="card" data-cert="${ce.id}" style="cursor:pointer;padding:16px">
        <div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(ce.name)}</b><div class="small muted">${esc(ce.provider || '')}</div></div><span class="tag">${esc((C.CERT_STATUS.find(s => s.id === ce.status) || {}).label || '')}</span></div>
        <div style="margin:10px 0 6px">${bar(pr)}</div>
        <div class="row wrap tiny muted" style="gap:10px"><span>${(ce.topics || []).length ? pr + '% dos conteúdos' : 'sem conteúdos'}</span>${ce.targetDate ? `<span>prova ${esc(D.fmt(ce.targetDate))}</span>` : ''}${ce.cost !== '' && ce.cost != null ? `<span>${C.money(ce.cost)}</span>` : ''}${last ? `<span>último simulado ${last.score}%</span>` : ''}</div>
      </section>`; }).join('')}</div>` : `<div class="card">${empty('Nenhuma certificação ainda', 'Veja ideias abaixo ou adicione a sua.')}</div>`}
      <section class="card" style="margin-top:14px">
        <div class="card-head"><div><h3>Ideias para pesquisar</h3><div class="tiny muted">Preço, idioma, formato e validade mudam: confira sempre no site oficial antes de decidir.</div></div></div>
        ${CERT_IDEAS.map((ci, i) => `<div class="act-card"><div class="grow"><b class="small">${esc(ci.name)}</b><div class="tiny muted">${esc(ci.provider)} · ${esc(ci.why)}</div></div>${have.has(ci.name) ? '<span class="tiny muted">adicionada</span>' : `<button class="btn ghost sm" data-cert-idea="${i}">Adicionar</button>`}</div>`).join('')}
      </section>`;
  }

  function certDetail(ce) {
    const pr = C.certProgress(ce), mocks = (ce.mocks || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    return `<button class="link-btn row" data-back style="gap:4px;margin-bottom:12px">${icon('chevL').replace('<svg', '<svg width="16" height="16"')}Certificações</button>
      <div class="grid g-3">
        <section class="card tinted span-2">
          <div class="row wrap"><div style="flex:1;min-width:200px"><h2>${esc(ce.name)}</h2><div class="small muted">${esc(ce.provider || '')}</div></div><button class="btn ghost sm" data-edit-cert>${icon('edit')}Editar</button></div>
          <div class="row" style="margin-top:12px"><div style="flex:1">${bar(pr)}</div><b>${pr}%</b></div>
          <div class="row wrap tiny muted" style="gap:12px;margin-top:8px"><span>${esc((C.CERT_STATUS.find(s => s.id === ce.status) || {}).label || '')}</span>${ce.targetDate ? `<span>prova em ${esc(D.fmt(ce.targetDate, { day: 'numeric', month: 'long', year: 'numeric' }))}</span>` : ''}${ce.cost !== '' && ce.cost != null ? `<span>custo ${C.money(ce.cost)}</span>` : ''}</div>
          ${ce.notes ? `<p class="small quote-text" style="margin-top:10px">“${esc(ce.notes)}”</p>` : ''}
          ${ce.prereqs ? `<p class="small" style="margin-top:6px"><b>Pré-requisitos:</b> ${esc(ce.prereqs)}</p>` : ''}
        </section>
        <section class="card">
          <div class="card-head"><h3>Simulados</h3><button class="link-btn" data-add-mock>+ resultado</button></div>
          <div class="chart-wrap" data-chart="mocks"></div>
          ${mocks.length ? `<div class="list" style="margin-top:6px">${mocks.slice().reverse().map(m => `<div class="list-item"><div class="grow small">${esc(D.fmt(m.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</div><b>${m.score}%</b><button class="icon-btn" data-del-mock="${m.id}" aria-label="Excluir">${icon('x')}</button></div>`).join('')}</div>` : ''}
        </section>
        <section class="card span-2">
          <div class="card-head"><h3>Conteúdos da prova</h3></div>
          ${(ce.topics || []).map(t => `<div class="t-row ${t.done ? 'done' : ''}"><button class="check ${t.done ? 'on' : ''}" data-topic="${t.id}" aria-label="Marcar conteúdo">${icon('check')}</button><div class="grow"><div class="t-title">${esc(t.text)}</div></div><button class="icon-btn" data-del-topic="${t.id}" aria-label="Excluir">${icon('x')}</button></div>`).join('') || '<p class="small muted">Liste os tópicos do guia oficial da prova.</p>'}
          <form class="quick-add" data-topic-form><input class="input" name="t" maxlength="140" placeholder="Novo conteúdo" aria-label="Novo conteúdo"><button class="btn" type="submit" aria-label="Adicionar">${icon('plus')}</button></form>
        </section>
        <section class="card">
          <div class="card-head"><h3>Materiais</h3></div>
          ${(ce.links || []).map(l => `<div class="list-item"><a class="grow small" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600">${esc(l.label)}</a><button class="icon-btn" data-del-link="${l.id}" aria-label="Excluir">${icon('x')}</button></div>`).join('') || '<p class="small muted">Guia oficial, cursos, vídeos, simulados.</p>'}
          <button class="btn ghost sm" data-add-link style="margin-top:8px">${icon('plus')}Adicionar link</button>
        </section>
      </div>`;
  }

  window.Pages = window.Pages || {};
  Pages.studies = {
    seg: 'trilhas', track: null, cert: null,
    logModal,
    render(root, seg) {
      if (seg) Pages.studies.seg = seg;
      const s = Pages.studies.seg, track = Pages.studies.track && S().career.tracks.find(t => t.id === Pages.studies.track);
      const cert = Pages.studies.cert && S().career.certs.find(c => c.id === Pages.studies.cert);
      root.innerHTML = s === 'trilhas' ? (track ? trackDetail(track) : tracksView()) : (cert ? certDetail(cert) : certsView());
      const sc = root.querySelector('[data-chart="study"]');
      if (sc) { const w = C.studyWeeks(8); Charts.bars(sc, { bars: w.map((x, i) => ({ label: i === w.length - 1 ? 'esta' : D.fmt(x.monday, { day: 'numeric', month: 'numeric' }), value: x.minutes, tip: `${D.hours(x.minutes)} · semana de ${D.fmt(x.monday)}`, muted: i === w.length - 1 })), ref: { y: S().career.weeklyStudyMinutes, label: 'meta' }, unit: ' min', height: 160, aria: 'Minutos de estudo por semana' }); }
      const mc = root.querySelector('[data-chart="mocks"]');
      if (mc) Charts.line(mc, { points: (cert.mocks || []).map(m => ({ x: m.date, y: Number(m.score) })), unit: '%', dec: 0, height: 150, aria: 'Notas dos simulados', empty: 'Registre simulados para ver sua evolução.' });

      const upd = fn => { Store.update(fn); App.refresh(); };
      root.onclick = async e => {
        const t = e.target.closest('button, [data-track], [data-cert], [data-edit-item]');
        if (!t || e.target.closest('a')) return;
        const ds = t.dataset;
        if (t.hasAttribute('data-back')) { Pages.studies.track = null; Pages.studies.cert = null; return App.refresh(); }
        if (t.hasAttribute('data-log')) return logModal();
        if (t.hasAttribute('data-log-track')) return logModal({ trackId: track.id });
        if (t.hasAttribute('data-templates')) return templatesModal();
        if (t.hasAttribute('data-study-goal')) return formModal({ title: 'Meta semanal de estudo', intro: 'Constância vence intensidade: 30 minutos em 5 dias rendem mais que 3 horas num domingo.', values: { m: S().career.weeklyStudyMinutes }, fields: [{ name: 'm', label: 'Minutos por semana', type: 'number', min: 15, max: 3000, step: 15, required: true }], onSubmit(v) { upd(st => { st.career.weeklyStudyMinutes = v.m; }); } });
        if (t.hasAttribute('data-new-track')) return formModal({ title: 'Nova trilha', values: {}, fields: [{ name: 'name', label: 'Nome da trilha', required: true, max: 80 }, { name: 'module', label: 'Primeiro módulo', required: true, max: 80, placeholder: 'Ex.: Fundamentos' }], onSubmit(v) { const id = uid(); upd(st => st.career.tracks.push({ id, name: v.name, createdAt: new Date().toISOString(), modules: [{ id: uid(), title: v.module, items: [] }] })); Pages.studies.track = id; App.refresh(); } });
        if (ds.track) { Pages.studies.track = ds.track; return App.refresh(); }
        // dentro da trilha
        if (ds.cycle) { const [mid, iid] = ds.cycle.split(':'); return upd(st => { const it = findMod(st, track.id, mid).items.find(x => x.id === iid); it.status = STATUS_CYCLE[it.status] || 'doing'; if (it.status === 'done') it.doneAt = D.today(); }); }
        if (ds.editItem) { const [mid, iid] = ds.editItem.split(':'); const m = track.modules.find(x => x.id === mid); return itemModal(track, m, m.items.find(x => x.id === iid)); }
        if (ds.addItem) return itemModal(track, track.modules.find(m => m.id === ds.addItem));
        if (t.hasAttribute('data-add-mod')) return formModal({ title: 'Novo módulo', values: {}, fields: [{ name: 'title', label: 'Nome do módulo', required: true, max: 80 }], onSubmit(v) { upd(st => findTrack(st, track.id).modules.push({ id: uid(), title: v.title, items: [] })); } });
        if (ds.delMod) { if (await confirm('Excluir módulo?', 'O módulo e seus itens serão removidos.', 'Excluir', true)) upd(st => { const tr = findTrack(st, track.id); tr.modules = tr.modules.filter(m => m.id !== ds.delMod); }); return; }
        if (t.hasAttribute('data-rename')) return formModal({ title: 'Renomear trilha', values: { name: track.name }, fields: [{ name: 'name', label: 'Nome', required: true, max: 80 }], onSubmit(v) { upd(st => { findTrack(st, track.id).name = v.name; }); } });
        if (t.hasAttribute('data-del-track')) { if (await confirm('Excluir trilha?', 'A trilha e todo o progresso dela serão removidos.', 'Excluir', true)) { Store.update(st => { st.career.tracks = st.career.tracks.filter(x => x.id !== track.id); }); Pages.studies.track = null; App.refresh(); } return; }
        // certificações
        if (t.hasAttribute('data-new-cert')) return certModal();
        if (ds.certIdea) { const ci = CERT_IDEAS[ds.certIdea]; upd(st => st.career.certs.push({ id: uid(), name: ci.name, provider: ci.provider, status: 'pesquisando', notes: ci.why, topics: [], links: [], mocks: [] })); return toast('Adicionada como "pesquisando".', 'ok'); }
        if (ds.cert) { Pages.studies.cert = ds.cert; return App.refresh(); }
        if (t.hasAttribute('data-edit-cert')) return certModal(cert);
        const cc = st => st.career.certs.find(x => x.id === cert.id);
        if (ds.topic) return upd(st => { const tp = cc(st).topics.find(x => x.id === ds.topic); tp.done = !tp.done; });
        if (ds.delTopic) return upd(st => { cc(st).topics = cc(st).topics.filter(x => x.id !== ds.delTopic); });
        if (ds.delLink) return upd(st => { cc(st).links = cc(st).links.filter(x => x.id !== ds.delLink); });
        if (ds.delMock) return upd(st => { cc(st).mocks = cc(st).mocks.filter(x => x.id !== ds.delMock); });
        if (t.hasAttribute('data-add-link')) return formModal({ title: 'Adicionar material', values: {}, fields: [{ name: 'label', label: 'Nome', required: true, max: 80 }, { name: 'url', label: 'Link', type: 'url', required: true, max: 400 }], onSubmit(v) { upd(st => { (cc(st).links = cc(st).links || []).push({ id: uid(), ...v }); }); } });
        if (t.hasAttribute('data-add-mock')) return formModal({ title: 'Resultado de simulado', values: { date: D.today() }, fields: [{ name: 'score', label: 'Acertos (%)', type: 'number', min: 0, max: 100, step: 1, required: true }, { name: 'date', label: 'Data', type: 'date', required: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null }], onSubmit(v) { upd(st => { (cc(st).mocks = cc(st).mocks || []).push({ id: uid(), ...v }); }); } });
      };
      root.onsubmit = e => {
        const f = e.target.closest('[data-topic-form]'); if (!f) return;
        e.preventDefault();
        const text = f.t.value.trim(); if (!text) { toast('Escreva o conteúdo.', 'error'); return; }
        Store.update(st => { const ce = st.career.certs.find(x => x.id === cert.id); (ce.topics = ce.topics || []).push({ id: uid(), text, done: false }); });
        App.refresh(); setTimeout(() => { const i = document.querySelector('[data-topic-form] input'); i && i.focus(); }, 0);
      };
    },
  };
})();
