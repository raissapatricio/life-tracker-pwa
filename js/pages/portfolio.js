/* Portfólio e presença profissional: experiências viram evidências, projetos, checklists,
   habilidades, cursos, eventos e preparação para entrevistas. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, bar, modal } = UI;
  const S = () => Store.state;
  const PF = () => S().portfolio;

  const CHECKS = {
    cv: { label: 'Currículo', items: [
      ['cv1', 'Cabe em uma página'], ['cv2', 'Resumo de 2 a 3 linhas com a área que você busca'], ['cv3', 'Experiências escritas como conquistas, não só tarefas'],
      ['cv4', 'Projetos com links (GitHub, demo)'], ['cv5', 'Habilidades técnicas organizadas'], ['cv6', 'Formação com previsão de conclusão'],
      ['cv7', 'Revisado por outra pessoa'], ['cv8', 'Versão em PDF com nome de arquivo profissional'],
    ] },
    linkedin: { label: 'LinkedIn', items: [
      ['li1', 'Foto com rosto visível e boa luz'], ['li2', 'Título com a área que você busca (não só o cargo atual)'], ['li3', 'Seção "Sobre" contando sua história'],
      ['li4', 'Experiências com conquistas'], ['li5', 'Competências adicionadas'], ['li6', 'Projetos ou destaques fixados'],
      ['li7', 'Certificações e cursos'], ['li8', 'URL personalizada'], ['li9', 'Preferências de vaga configuradas (procurando emprego)'], ['li10', 'Pelo menos 1 recomendação'],
    ] },
    github: { label: 'GitHub', items: [
      ['gh1', 'README de perfil se apresentando'], ['gh2', '4 a 6 melhores projetos fixados'], ['gh3', 'Cada projeto com README: objetivo, como rodar, prints'],
      ['gh4', 'Nomes de repositórios claros'], ['gh5', 'Pelo menos um projeto publicado online (demo)'], ['gh6', 'Commits recentes'],
    ] },
  };
  const LEVELS = ['Aprendendo', 'Básico', 'Intermediário', 'Confortável'];
  const PSTATUS = { ideia: 'Ideia', andamento: 'Em andamento', melhorar: 'Precisa melhorar', publicado: 'Publicado' };
  const QUESTIONS = [
    'Fale um pouco sobre você.', 'Por que você quer trabalhar nessa área?', 'Por que você quer trabalhar nesta empresa?',
    'Conte sobre um desafio que você resolveu.', 'Fale de um projeto do qual você se orgulha.', 'Quais são seus pontos fortes e o que você está desenvolvendo?',
    'Explique um conceito técnico como se eu nunca tivesse ouvido falar dele.', 'Conte uma situação em que você aprendeu algo novo rapidamente.',
    'Onde você se vê daqui a dois anos?', 'Que perguntas você tem para nós?',
  ];

  const checksPct = () => { const all = Object.values(CHECKS).flatMap(g => g.items); return Math.round(all.filter(([k]) => PF().checks[k]).length / all.length * 100); };

  // ---------- transformar experiência em evidência ----------
  function evidenceModal(expId) {
    const exps = PF().experiences;
    if (!exps.length) { toast('Cadastre uma experiência primeiro.'); return; }
    const compose = v => {
      const parts = [v.action.trim(), v.context.trim()].filter(Boolean).join(' ');
      if (!parts) return '';
      return (parts.charAt(0).toUpperCase() + parts.slice(1)) + (v.result.trim() ? `, ${v.result.trim()}` : '') + '.';
    };
    modal({
      title: 'Transformar experiência em conquista',
      html: `<p class="small muted">Experiências que parecem pequenas viram evidências quando você descreve <b>o que fez</b>, <b>para quem/onde</b> e <b>qual foi o resultado</b>. Números ajudam, mas não são obrigatórios.</p>
        <form novalidate>
          <div class="field"><label for="ev_exp">Experiência</label><select class="input" id="ev_exp" name="exp">${exps.map(x => `<option value="${x.id}" ${x.id === expId ? 'selected' : ''}>${esc(x.role)} · ${esc(x.org)}</option>`).join('')}</select></div>
          <div class="field"><label for="ev_a">O que você fez? (comece com um verbo)</label><input class="input" id="ev_a" name="action" maxlength="160" placeholder="Ex.: Ensinei lógica de programação e robótica"></div>
          <div class="field"><label for="ev_c">Para quem / onde / com o quê?</label><input class="input" id="ev_c" name="context" maxlength="160" placeholder="Ex.: para turmas de crianças e adolescentes, usando Scratch e Arduino"></div>
          <div class="field"><label for="ev_r">Qual foi o resultado?</label><input class="input" id="ev_r" name="result" maxlength="160" placeholder="Ex.: com alunos apresentando projetos próprios ao fim do módulo"></div>
          <div class="field"><label>Prévia</label><div class="info-box" data-preview style="min-height:44px">Preencha os campos acima.</div></div>
          <p class="tiny muted">Verbos que ajudam: ensinei, criei, organizei, automatizei, analisei, apresentei, adaptei, resolvi, melhorei, coordenei.</p>
          <div class="modal-actions"><button type="button" class="btn ghost" data-copy>Copiar</button><button type="submit" class="btn">Salvar na experiência</button></div>
        </form>`,
      onMount(body, close) {
        const f = body.querySelector('form'), pv = body.querySelector('[data-preview]');
        const vals = () => ({ action: f.action.value, context: f.context.value, result: f.result.value });
        f.addEventListener('input', () => { pv.textContent = compose(vals()) || 'Preencha os campos acima.'; });
        body.querySelector('[data-copy]').onclick = async () => { const t = compose(vals()); if (!t) return toast('Preencha pelo menos o que você fez.', 'error'); try { await navigator.clipboard.writeText(t); toast('Copiado.', 'ok'); } catch { toast('Não consegui copiar. Selecione o texto da prévia.', 'error'); } };
        f.onsubmit = e => {
          e.preventDefault();
          const t = compose(vals());
          if (!f.action.value.trim()) { toast('Descreva o que você fez.', 'error'); f.action.focus(); return; }
          Store.update(s => { const x = s.portfolio.experiences.find(y => y.id === f.exp.value); (x.bullets = x.bullets || []).push(t); });
          close(); toast('Conquista salva na experiência.', 'ok'); App.refresh();
        };
      },
    });
  }

  function expModal(exp) {
    const isNew = !exp, x = exp || {};
    formModal({
      title: isNew ? 'Nova experiência' : 'Editar experiência',
      intro: isNew ? 'Vale tudo que mostra competência: trabalho, monitoria, projetos da faculdade, voluntariado, aulas que você dá.' : '',
      values: { kind: 'trabalho', ...x, bulletsText: (x.bullets || []).join('\n') },
      fields: [
        { name: 'role', label: 'Função', required: true, max: 100, placeholder: 'Ex.: Professora de programação e robótica' },
        { name: 'org', label: 'Onde', required: true, max: 100 },
        { name: 'kind', label: 'Tipo', type: 'chips', options: [{ value: 'trabalho', label: 'Trabalho' }, { value: 'academico', label: 'Acadêmico' }, { value: 'voluntario', label: 'Voluntário' }, { value: 'outro', label: 'Outro' }] },
        { name: 'start', label: 'Início', type: 'month', half: true },
        { name: 'end', label: 'Fim (vazio = atual)', type: 'month', half: true, validate: (v, a) => v && a.start && v < a.start ? 'O fim precisa ser depois do início.' : null },
        { name: 'skills', label: 'Habilidades usadas', max: 300, placeholder: 'Ex.: didática, Python, robótica, comunicação' },
        { name: 'bulletsText', label: 'Conquistas (uma por linha)', type: 'textarea', max: 4000, hint: 'Use "Transformar em conquista" para escrever com ajuda.' },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.portfolio.experiences = s.portfolio.experiences.filter(y => y.id !== x.id); }); App.refresh(); },
      onSubmit(v) {
        const bullets = v.bulletsText.split('\n').map(l => l.trim()).filter(Boolean); delete v.bulletsText;
        Store.update(s => { if (isNew) s.portfolio.experiences.push({ id: uid(), ...v, bullets }); else Object.assign(s.portfolio.experiences.find(y => y.id === x.id), v, { bullets }); });
        toast('Experiência salva.', 'ok'); App.refresh();
      },
    });
  }

  function projModal(proj) {
    const isNew = !proj, p = proj || {};
    formModal({
      title: isNew ? 'Novo projeto' : 'Editar projeto',
      values: { status: 'ideia', ...p, improvementsText: (p.improvements || []).map(i => (i.done ? '[x] ' : '') + i.text).join('\n') },
      fields: [
        { name: 'title', label: 'Projeto', required: true, max: 100 },
        { name: 'desc', label: 'Que problema ele resolve?', type: 'textarea', max: 1000 },
        { name: 'tech', label: 'Tecnologias', max: 200, placeholder: 'Ex.: Python, pandas, Power BI' },
        { name: 'status', label: 'Situação', type: 'chips', options: Object.entries(PSTATUS).map(([v, l]) => ({ value: v, label: l })) },
        { name: 'origin', label: 'Origem', type: 'select', options: [{ value: '', label: '—' }, { value: 'pessoal', label: 'Pessoal' }, { value: 'academico', label: 'Acadêmico' }, { value: 'trabalho', label: 'Trabalho' }, { value: 'curso', label: 'Curso' }] },
        { name: 'repo', label: 'Repositório (GitHub)', type: 'url', max: 400 },
        { name: 'demo', label: 'Demo / link publicado', type: 'url', max: 400 },
        { name: 'improvementsText', label: 'Melhorias a fazer (uma por linha)', type: 'textarea', max: 3000, hint: 'Ex.: escrever README, adicionar prints, publicar online.' },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.portfolio.projects = s.portfolio.projects.filter(y => y.id !== p.id); }); App.refresh(); },
      onSubmit(v) {
        const improvements = v.improvementsText.split('\n').map(l => l.trim()).filter(Boolean).map(l => ({ id: uid(), done: l.startsWith('[x] '), text: l.replace(/^\[x\] /, '') }));
        delete v.improvementsText;
        const published = v.status === 'publicado' && p.status !== 'publicado';
        Store.update(s => {
          if (isNew) s.portfolio.projects.push({ id: uid(), createdAt: new Date().toISOString(), ...v, improvements });
          else Object.assign(s.portfolio.projects.find(y => y.id === p.id), v, { improvements });
          if (published) s.wins.push({ id: uid(), date: D.today(), area: 'carreira', text: `Publiquei o projeto ${v.title}` });
        });
        toast(published ? 'Projeto publicado! Registrei nas suas vitórias.' : 'Projeto salvo.', 'ok'); App.refresh();
      },
    });
  }

  function simpleModal(kind, item) {
    const isNew = !item, it = item || {};
    const cfg = {
      skills: { title: 'Habilidade', fields: [
        { name: 'name', label: 'Habilidade', required: true, max: 60 },
        { name: 'level', label: 'Nível hoje', type: 'chips', options: LEVELS.map((l, i) => ({ value: String(i), label: l })) },
        { name: 'type', label: 'Tipo', type: 'chips', options: [{ value: 'tecnica', label: 'Técnica' }, { value: 'comportamental', label: 'Comportamental' }] },
        { name: 'evidence', label: 'Onde eu provo isso?', type: 'textarea', max: 600, placeholder: 'Ex.: projeto X, aulas na empresa Y, certificado Z' },
      ], defaults: { level: '0', type: 'tecnica' } },
      courses: { title: 'Curso concluído', fields: [
        { name: 'name', label: 'Curso', required: true, max: 120 }, { name: 'provider', label: 'Onde', max: 80, half: true },
        { name: 'hours', label: 'Carga horária (h)', type: 'number', min: 0, max: 5000, step: 1, half: true },
        { name: 'date', label: 'Conclusão', type: 'date' }, { name: 'link', label: 'Link do certificado', type: 'url', max: 400 },
      ], defaults: {} },
      events: { title: 'Evento ou hackathon', fields: [
        { name: 'name', label: 'Evento', required: true, max: 120 }, { name: 'date', label: 'Data', type: 'date', half: true },
        { name: 'role', label: 'Participação', max: 80, half: true, placeholder: 'Ex.: participante, palestrante' },
        { name: 'notes', label: 'O que fiz e aprendi', type: 'textarea', max: 1000 },
      ], defaults: {} },
      interview: { title: 'Pergunta de entrevista', fields: [
        { name: 'question', label: 'Pergunta', required: true, max: 200 },
        { name: 'answer', label: 'Minha resposta', type: 'textarea', max: 3000, hint: 'Estrutura útil: Situação → Tarefa → Ação → Resultado. Treine em voz alta.' },
      ], defaults: {} },
    }[kind];
    formModal({
      title: (isNew ? 'Novo: ' : 'Editar: ') + cfg.title.toLowerCase(),
      values: { ...cfg.defaults, ...it, level: it.level !== undefined ? String(it.level) : cfg.defaults.level },
      fields: cfg.fields,
      onDelete: isNew ? null : () => { Store.update(s => { s.portfolio[kind] = s.portfolio[kind].filter(y => y.id !== it.id); }); App.refresh(); },
      onSubmit(v) {
        if (v.level !== undefined) v.level = Number(v.level);
        Store.update(s => { if (isNew) s.portfolio[kind].push({ id: uid(), ...v }); else Object.assign(s.portfolio[kind].find(y => y.id === it.id), v); });
        App.refresh();
      },
    });
  }

  // ---------- vistas ----------
  function evidenceView() {
    const exps = PF().experiences.slice().sort((a, b) => (b.end || '9999').localeCompare(a.end || '9999') || (b.start || '').localeCompare(a.start || ''));
    return `<div class="row wrap" style="margin-bottom:12px"><p class="small muted" style="flex:1;min-width:220px;margin:0">Dar aula de programação, organizar uma turma, resolver um problema técnico: tudo isso é evidência de competência. Escreva como conquista.</p>
      <button class="btn ghost sm" data-evidence>${icon('sparkle')}Transformar em conquista</button><button class="btn sm" data-new="exp">${icon('plus')}Experiência</button></div>
      ${exps.length ? exps.map(x => `<section class="card" style="margin-bottom:12px">
        <div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(x.role)}</b><div class="small muted">${esc(x.org)} · ${x.start ? esc(D.monthName(x.start)) : ''}${x.start ? ' – ' : ''}${x.end ? esc(D.monthName(x.end)) : (x.start ? 'atual' : '')}</div></div>
          <button class="icon-btn" data-edit-exp="${x.id}" aria-label="Editar">${icon('edit')}</button></div>
        ${(x.bullets || []).length ? `<ul class="small" style="padding-left:18px;margin:10px 0 0">${x.bullets.map(b => `<li style="margin-bottom:4px">${esc(b)}</li>`).join('')}</ul>` : `<p class="small muted" style="margin:8px 0 0">Sem conquistas escritas ainda.</p>`}
        ${x.skills ? `<div class="row wrap" style="gap:6px;margin-top:10px">${x.skills.split(',').map(s => s.trim()).filter(Boolean).map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
        <button class="link-btn tiny" data-evidence-for="${x.id}" style="margin-top:8px">+ escrever conquista</button>
      </section>`).join('') : `<div class="card">${empty('Comece pela experiência que você tem hoje', 'Seu trabalho atual, projetos da faculdade, monitorias. Tudo conta.')}</div>`}`;
  }

  function projectsView() {
    const ps = PF().projects;
    return `<div class="row wrap" style="margin-bottom:12px"><p class="small muted" style="flex:1;min-width:220px;margin:0">Projetos publicados mostram o que você sabe fazer melhor que qualquer currículo.</p><button class="btn sm" data-new="proj">${icon('plus')}Projeto</button></div>
      ${ps.length ? `<div class="grid g-2">${ps.map(p => { const imp = p.improvements || [], done = imp.filter(i => i.done).length; return `<section class="card" style="padding:16px">
        <div class="row" style="align-items:flex-start"><div style="flex:1;min-width:0"><b>${esc(p.title)}</b>${p.tech ? `<div class="tiny muted">${esc(p.tech)}</div>` : ''}</div><span class="tag">${PSTATUS[p.status]}</span><button class="icon-btn" data-edit-proj="${p.id}" aria-label="Editar">${icon('edit')}</button></div>
        ${p.desc ? `<p class="small" style="margin:8px 0 0">${esc(p.desc)}</p>` : ''}
        ${imp.length ? `<div style="margin-top:10px">${imp.map(i => `<div class="t-row ${i.done ? 'done' : ''}" style="min-height:34px;padding:4px 0"><button class="check ${i.done ? 'on' : ''}" data-imp="${p.id}:${i.id}" style="width:22px;height:22px" aria-label="Marcar melhoria">${icon('check')}</button><div class="grow"><div class="t-title small">${esc(i.text)}</div></div></div>`).join('')}<div class="tiny muted">${done}/${imp.length} melhorias</div></div>` : ''}
        <div class="row wrap" style="gap:6px;margin-top:10px">${p.repo ? `<a class="btn ghost sm" href="${esc(p.repo)}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''}${p.demo ? `<a class="btn ghost sm" href="${esc(p.demo)}" target="_blank" rel="noopener noreferrer">Demo</a>` : ''}</div>
      </section>`; }).join('')}</div>` : `<div class="card">${empty('Nenhum projeto ainda', 'Inclua projetos da faculdade e os que vierem das suas trilhas de estudo.')}</div>`}`;
  }

  function presenceView() {
    const pf = PF(), cvDays = pf.cvUpdatedAt ? D.diff(pf.cvUpdatedAt, D.today()) : null;
    return `<div class="grid g-3">
      <section class="card">
        <div class="card-head"><h3>Presença profissional</h3></div>
        <div class="big-num">${checksPct()}<small>% dos itens</small></div><div style="margin-top:10px">${bar(checksPct())}</div>
        <div class="kv" style="margin-top:10px"><span>Currículo atualizado</span><b>${pf.cvUpdatedAt ? esc(D.fmt(pf.cvUpdatedAt, { day: 'numeric', month: 'short', year: 'numeric' })) : 'nunca registrado'}</b></div>
        ${cvDays !== null && cvDays > 60 ? '<p class="tiny" style="color:var(--warn-ink)">Já faz mais de 2 meses. Que tal incluir o que você aprendeu desde então?</p>' : ''}
        <button class="btn soft sm" data-cv-today style="margin-top:8px">Atualizei hoje</button>
      </section>
      ${Object.entries(CHECKS).map(([g, grp]) => { const n = grp.items.filter(([k]) => pf.checks[k]).length; return `<section class="card">
        <div class="card-head"><h3>${grp.label}</h3><span class="small muted">${n}/${grp.items.length}</span></div>
        ${grp.items.map(([k, l]) => `<div class="t-row ${pf.checks[k] ? 'done' : ''}" style="min-height:38px;padding:5px 0"><button class="check ${pf.checks[k] ? 'on' : ''}" data-chk="${k}" style="width:22px;height:22px" aria-label="Marcar: ${esc(l)}">${icon('check')}</button><div class="grow"><div class="t-title small">${esc(l)}</div></div></div>`).join('')}
      </section>`; }).join('')}
    </div>`;
  }

  function skillsView() {
    const sk = PF().skills.slice().sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
    const courses = PF().courses.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')), events = PF().events.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return `<div class="grid g-3">
      <section class="card span-2">
        <div class="card-head"><div><h3>Habilidades</h3><div class="tiny muted">Para cada uma, anote onde você consegue provar.</div></div><button class="btn sm" data-new="skills">${icon('plus')}</button></div>
        ${sk.length ? sk.map(s => `<div class="act-card" data-edit-skill="${s.id}" style="cursor:pointer"><div class="grow"><div class="row"><b class="small" style="flex:1">${esc(s.name)}</b><span class="tiny muted">${LEVELS[s.level]}</span></div><div style="margin:6px 0">${bar((s.level + 1) / LEVELS.length * 100)}</div>${s.evidence ? `<div class="tiny muted">${esc(s.evidence)}</div>` : '<div class="tiny" style="color:var(--warn-ink)">Sem evidência registrada</div>'}</div></div>`).join('') : '<p class="small muted">Comece pelas que você já usa: didática, comunicação, lógica, a linguagem que mais pratica.</p>'}
      </section>
      <div class="stack" style="gap:14px">
        <section class="card"><div class="card-head"><h3>Cursos concluídos</h3><button class="link-btn" data-new="courses">+ adicionar</button></div>
          ${courses.length ? courses.map(c => `<div class="list-item" data-edit-course="${c.id}" style="cursor:pointer"><div class="grow"><div class="title small">${esc(c.name)}</div><div class="tiny muted">${esc(c.provider || '')}${c.hours ? ' · ' + c.hours + 'h' : ''}${c.date ? ' · ' + esc(D.fmt(c.date, { month: 'short', year: 'numeric' })) : ''}</div></div></div>`).join('') : '<p class="small muted">Nenhum ainda.</p>'}</section>
        <section class="card"><div class="card-head"><h3>Eventos e hackathons</h3><button class="link-btn" data-new="events">+ adicionar</button></div>
          ${events.length ? events.map(ev => `<div class="list-item" data-edit-event="${ev.id}" style="cursor:pointer"><div class="grow"><div class="title small">${esc(ev.name)}</div><div class="tiny muted">${ev.date ? esc(D.fmt(ev.date, { day: 'numeric', month: 'short', year: 'numeric' })) : ''}${ev.role ? ' · ' + esc(ev.role) : ''}</div></div></div>`).join('') : '<p class="small muted">Eventos gratuitos e online também contam.</p>'}</section>
      </div>
    </div>`;
  }

  function interviewView() {
    const qs = PF().interview, have = new Set(qs.map(q => q.question));
    const missing = QUESTIONS.filter(q => !have.has(q));
    return `<div class="row wrap" style="margin-bottom:12px"><p class="small muted" style="flex:1;min-width:220px;margin:0">Quem dá aula já sabe explicar coisas difíceis de um jeito simples, e isso é ouro em entrevista. Escreva suas respostas e treine em voz alta.</p>
      ${missing.length ? `<button class="btn ghost sm" data-add-questions>Perguntas comuns (${missing.length})</button>` : ''}<button class="btn sm" data-new="interview">${icon('plus')}Pergunta</button></div>
      ${qs.length ? qs.map(q => `<section class="card" data-edit-q="${q.id}" style="cursor:pointer;margin-bottom:10px;padding:16px"><b class="small">${esc(q.question)}</b>${q.answer ? `<p class="small muted" style="margin:6px 0 0;white-space:pre-wrap">${esc(q.answer.length > 260 ? q.answer.slice(0, 258) + '…' : q.answer)}</p>` : '<p class="tiny" style="color:var(--warn-ink);margin:6px 0 0">Sem resposta ainda</p>'}</section>`).join('')
        : `<div class="card">${empty('Prepare-se antes de precisar', 'Adicione as perguntas comuns e escreva uma resposta por dia.')}</div>`}`;
  }

  const TABS = [['evidencias', 'Experiências'], ['projetos', 'Projetos'], ['presenca', 'Currículo e redes'], ['habilidades', 'Habilidades e cursos'], ['entrevistas', 'Entrevistas']];

  window.Pages = window.Pages || {};
  Pages.portfolio = {
    tab: 'evidencias',
    render(root) {
      const tab = Pages.portfolio.tab;
      root.innerHTML = `<div class="tabs">${TABS.map(([v, l]) => `<button class="${tab === v ? 'active' : ''}" data-ptab="${v}">${l}</button>`).join('')}</div>
        ${tab === 'evidencias' ? evidenceView() : tab === 'projetos' ? projectsView() : tab === 'presenca' ? presenceView() : tab === 'habilidades' ? skillsView() : interviewView()}`;
      const find = (k, id) => PF()[k].find(x => x.id === id);
      root.onclick = e => {
        const t = e.target.closest('button, [data-edit-skill], [data-edit-course], [data-edit-event], [data-edit-q]');
        if (!t || e.target.closest('a')) return;
        const ds = t.dataset;
        if (ds.ptab) { Pages.portfolio.tab = ds.ptab; return App.refresh(); }
        if (ds.new === 'exp') return expModal();
        if (ds.new === 'proj') return projModal();
        if (ds.new) return simpleModal(ds.new);
        if (ds.editExp) return expModal(find('experiences', ds.editExp));
        if (ds.editProj) return projModal(find('projects', ds.editProj));
        if (ds.editSkill) return simpleModal('skills', find('skills', ds.editSkill));
        if (ds.editCourse) return simpleModal('courses', find('courses', ds.editCourse));
        if (ds.editEvent) return simpleModal('events', find('events', ds.editEvent));
        if (ds.editQ) return simpleModal('interview', find('interview', ds.editQ));
        if (t.hasAttribute('data-evidence')) return evidenceModal();
        if (ds.evidenceFor) return evidenceModal(ds.evidenceFor);
        if (ds.imp) { const [pid, iid] = ds.imp.split(':'); Store.update(s => { const i = s.portfolio.projects.find(p => p.id === pid).improvements.find(x => x.id === iid); i.done = !i.done; }); return App.refresh(); }
        if (ds.chk) { Store.update(s => { s.portfolio.checks[ds.chk] = !s.portfolio.checks[ds.chk]; }); return App.refresh(); }
        if (t.hasAttribute('data-cv-today')) { Store.update(s => { s.portfolio.cvUpdatedAt = D.today(); s.wins.push({ id: uid(), date: D.today(), area: 'carreira', text: 'Atualizei meu currículo' }); }); toast('Currículo atualizado. Registrei nas suas vitórias.', 'ok'); return App.refresh(); }
        if (t.hasAttribute('data-add-questions')) { const have = new Set(PF().interview.map(q => q.question)); Store.update(s => QUESTIONS.filter(q => !have.has(q)).forEach(q => s.portfolio.interview.push({ id: uid(), question: q, answer: '' }))); return App.refresh(); }
      };
    },
    checksPct,
  };
})();
