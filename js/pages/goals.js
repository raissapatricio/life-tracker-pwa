(function () {
  const { D, esc, icon, bar, empty, areaTag, AREAS, toast, uid, formModal } = UI;
  const S = () => Store.state;
  const PRIO = {
    max: { label: 'Prioridade máxima', desc: 'O que não pode ficar para depois.' },
    mid: { label: 'Prioridade intermediária', desc: 'Importante, no ritmo possível.' },
    personal: { label: 'Desenvolvimento pessoal', desc: 'Quem eu me torno no caminho.' },
  };
  const QFIELDS = [
    ['objectives', 'Objetivos principais'],
    ['results', 'Resultados esperados'],
    ['projects', 'Projetos em andamento'],
    ['habits', 'Hábitos que quero construir'],
    ['indicators', 'Indicadores de progresso'],
    ['review', 'Revisão ao final do trimestre'],
  ];
  const QMONTHS = { 1: 'jan – mar', 2: 'abr – jun', 3: 'jul – set', 4: 'out – dez' };

  function goalCard(g) {
    const p = L.goalProgress(g), ms = g.milestones || [];
    const next = ms.find(m => !m.done);
    return `<button class="goal-card ${g.status}" data-goal="${g.id}">
      <div class="row">${areaTag(g.area)}<span class="spacer"></span>${g.status === 'done' ? '<span class="tag">concluída</span>' : g.status === 'paused' ? '<span class="tag">pausada</span>' : ''}</div>
      <div class="gt">${esc(g.title)}</div>
      ${bar(p)}
      <div class="row small muted" style="margin-top:6px"><span>${p}%</span><span class="spacer"></span><span>${ms.length ? `${ms.filter(m => m.done).length}/${ms.length} etapas` : 'sem etapas'}</span></div>
      ${next ? `<div class="tiny" style="margin-top:6px;color:var(--brown)">Próximo passo: ${esc(next.text)}</div>` : ''}
    </button>`;
  }

  function prioritiesView() {
    const goals = S().goals;
    if (!goals.length) return `<div class="card">${empty('Seu roadmap começa aqui', `Cadastre suas metas de ${L.year()} e quebre cada uma em etapas pequenas.`)}
      <div class="row wrap" style="justify-content:center"><button class="btn" data-act="new">${icon('plus')}Nova meta</button><button class="btn ghost" data-act="suggest">Usar metas sugeridas</button></div></div>`;
    return `<div class="grid g-3">${Object.entries(PRIO).map(([k, p]) => {
      const list = goals.filter(g => g.priority === k).sort((a, b) => (a.status === 'done') - (b.status === 'done'));
      return `<div class="prio-col">
        <div class="prio-head"><div><h3>${p.label}</h3><div class="tiny muted">${p.desc}</div></div><button class="icon-btn" data-new-prio="${k}" aria-label="Nova meta em ${p.label}">${icon('plus')}</button></div>
        ${list.map(goalCard).join('') || `<div class="card flat small muted" style="text-align:center">Nenhuma meta aqui.</div>`}
      </div>`;
    }).join('')}</div>`;
  }

  function quartersView() {
    const now = D.today(), Y = L.year(), curQ = now >= L.yearStart() && now <= L.yearEnd() ? D.quarter(now) : (now < L.yearStart() ? 1 : 0);
    return `<div class="info-box" style="margin-bottom:14px">Do ano para o dia: <b>trimestre</b> (aqui) → <b>prioridades do mês</b> e <b>metas da semana</b> (no Início) → <b>tarefas do dia</b> (na Agenda). Os campos salvam sozinhos.</div>
    <div class="grid g-2">${[1, 2, 3, 4].map(q => {
      const data = S().quarters[q] || {};
      const goals = S().goals.filter(g => (g.quarters || []).includes(q));
      return `<section class="card quarter-card ${q === curQ ? 'current' : ''}">
        <div class="card-head"><div><div class="eyebrow">${QMONTHS[q]} ${Y}${q === curQ ? (now < L.yearStart() ? ' · próximo' : ' · agora') : ''}</div><h3>${q}º trimestre</h3></div></div>
        ${goals.length ? `<div class="row wrap" style="margin-bottom:10px">${goals.map(g => `<a class="tag" href="#/metas/${g.id}" style="text-decoration:none"><span class="dot" style="background:${AREAS[g.area].color}"></span>${esc(g.title)}</a>`).join('')}</div>` : `<p class="tiny muted">Nenhuma meta marcada para T${q}. Marque os trimestres ao editar uma meta.</p>`}
        ${QFIELDS.map(([f, label]) => `<div class="field"><label for="q${q}${f}">${label}</label><textarea class="input" id="q${q}${f}" data-q="${q}" data-qf="${f}" maxlength="2000" placeholder="${f === 'review' ? 'Preencha no fim do trimestre: o que funcionou, o que não funcionou, o que levar adiante.' : ''}">${esc(data[f] || '')}</textarea></div>`).join('')}
      </section>`;
    }).join('')}</div>`;
  }

  function detailView(g) {
    const ms = g.milestones || [], p = L.goalProgress(g);
    const tasks = S().tasks.filter(t => t.goalId === g.id);
    return `<a href="#/metas" class="link-btn row" style="gap:4px;margin-bottom:12px">${icon('chevL').replace('<svg', '<svg width="16" height="16"')}Metas</a>
    <div class="grid g-3">
      <section class="card tinted span-2">
        <div class="row wrap">${areaTag(g.area)}<span class="tag">${PRIO[g.priority].label}</span>${g.targetDate ? `<span class="tag">até ${esc(D.fmt(g.targetDate, { day: 'numeric', month: 'short', year: 'numeric' }))}</span>` : ''}${(g.quarters || []).map(q => `<span class="tag">T${q}</span>`).join('')}<span class="spacer"></span><button class="btn ghost sm" data-act="edit">${icon('edit')}Editar</button></div>
        <h1 style="margin:12px 0 8px">${esc(g.title)}</h1>
        ${g.why ? `<p class="serif" style="font-style:italic;font-size:1.1rem;color:var(--brown)">“${esc(g.why)}”</p>` : `<p class="small muted">Dica: escreva por que essa meta importa. Ajuda nos dias sem motivação.</p>`}
        <div class="row" style="margin-top:10px"><div style="flex:1">${bar(p)}</div><b class="serif" style="font-size:1.4rem;color:var(--wine)">${p}%</b></div>
        ${g.status !== 'done' && p === 100 && ms.length ? `<button class="btn sm" data-act="complete" style="margin-top:10px">${icon('star')}Marcar meta como concluída</button>` : ''}
      </section>
      <section class="card">
        <div class="card-head"><h3>Tarefas ligadas</h3><button class="link-btn" data-act="task">+ tarefa</button></div>
        ${tasks.length ? `<div class="list">${tasks.map(t => `<div class="list-item ${t.done ? 'done' : ''}"><button class="check ${t.done ? 'on' : ''}" data-task="${t.id}" aria-label="Concluir">${icon('check')}</button><div class="grow"><div class="title small">${esc(t.title)}</div><div class="tiny muted">${t.date ? esc(D.fmt(t.date)) : 'sem data'}</div></div></div>`).join('')}</div>` : '<p class="small muted">Transforme o próximo passo em uma tarefa com data.</p>'}
      </section>
      <section class="card span-2">
        <div class="card-head"><div><h3>Etapas</h3><div class="tiny muted">Passos concretos. O progresso da meta é calculado por elas.</div></div></div>
        <div>${ms.map((m, i) => `<div class="milestone">
          <button class="check ${m.done ? 'on' : ''}" data-ms="${m.id}" aria-label="Concluir etapa">${icon('check')}</button>
          <div style="flex:1;min-width:0"><div class="${m.done ? 'muted' : ''}" style="${m.done ? 'text-decoration:line-through' : ''}">${esc(m.text)}</div>${m.month ? `<div class="tiny muted">${esc(D.monthName(m.month))}</div>` : ''}</div>
          <button class="icon-btn" data-ms-up="${i}" aria-label="Subir" ${i === 0 ? 'disabled style="opacity:.3"' : ''}>${icon('chevL').replace('<svg', '<svg style="transform:rotate(90deg)"')}</button>
          <button class="icon-btn" data-ms-del="${m.id}" aria-label="Excluir etapa">${icon('x')}</button></div>`).join('') || '<p class="small muted">Nenhuma etapa ainda. Qual é o menor passo possível para começar?</p>'}</div>
        <form data-ms-form class="row wrap" style="margin-top:12px">
          <input class="input" name="text" placeholder="Nova etapa (ex.: Refazer o currículo)" maxlength="140" style="flex:2;min-width:180px" aria-label="Nova etapa">
          <input class="input" name="month" type="month" min="2026-12" max="2028-12" style="flex:1;min-width:140px" aria-label="Mês da etapa (opcional)">
          <button class="btn" type="submit">${icon('plus')}Adicionar</button>
        </form>
      </section>
    </div>`;
  }

  // Metas sugeridas para começar; a pessoa escolhe quais cadastrar e edita depois.
  const BRIEF = [
    { title: 'Conseguir uma oportunidade profissional melhor em tecnologia (estágio ou júnior, remoto/híbrido)', area: 'carreira', priority: 'max' },
    { title: 'Cuidar da minha saúde e emagrecer de forma sustentável', area: 'saude', priority: 'max' },
    { title: 'Concluir a graduação', area: 'estudos', priority: 'max' },
    { title: 'Conquistar independência financeira', area: 'financas', priority: 'max' },
    { title: 'Desenvolver habilidades em Dados e IA', area: 'estudos', priority: 'mid' },
    { title: 'Estudar mandarim do zero', area: 'estudos', priority: 'mid' },
    { title: 'Conquistar certificações de TI coerentes com minha carreira', area: 'carreira', priority: 'mid' },
    { title: 'Melhorar minha autoestima e confiança', area: 'pessoal', priority: 'personal' },
    { title: 'Melhorar minha organização e disciplina', area: 'pessoal', priority: 'personal' },
  ];
  function suggestModal() {
    const existing = new Set(S().goals.map(g => g.title));
    const avail = BRIEF.filter(b => !existing.has(b.title));
    if (!avail.length) { toast('Você já cadastrou todas as metas sugeridas.'); return; }
    UI.modal({
      title: 'Metas sugeridas',
      html: `<p class="small muted">Marque as que quer cadastrar. Você poderá editar, mudar a prioridade ou excluir depois.</p>
        <div class="suggest-list">${avail.map((b, i) => `<label><input type="checkbox" value="${i}" checked><span><b class="small">${esc(b.title)}</b><br><span class="tiny muted">${PRIO[b.priority].label} · ${AREAS[b.area].label}</span></span></label>`).join('')}</div>
        <div class="modal-actions"><button class="btn ghost" data-close>Cancelar</button><button class="btn" data-ok>Cadastrar selecionadas</button></div>`,
      onMount(body, close) {
        body.querySelector('[data-ok]').onclick = () => {
          const sel = [...body.querySelectorAll('input:checked')].map(i => avail[i.value]);
          if (!sel.length) { toast('Selecione ao menos uma.', 'error'); return; }
          Store.update(s => sel.forEach(b => s.goals.push({ id: uid(), createdAt: new Date().toISOString(), status: 'active', progress: 0, quarters: [], milestones: [], why: '', targetDate: '', ...b })));
          close(); toast(`${sel.length} metas cadastradas. Abra cada uma e divida em etapas.`, 'ok'); App.refresh();
        };
      },
    });
  }

  window.Pages = window.Pages || {};
  Pages.goals = {
    title: 'Metas',
    tab: 'prio',
    BRIEF, PRIO,
    render(root, param) {
      const g = param && S().goals.find(x => x.id === param);
      if (param && !g) { root.innerHTML = `<div class="card">${empty('Meta não encontrada', '<a href="#/metas">Voltar para as metas</a>')}</div>`; return; }
      if (g) root.innerHTML = detailView(g);
      else {
        const tab = Pages.goals.tab;
        root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Roadmap ${L.year()}</div><h1>Metas</h1></div>
          <div class="row wrap">${S().goals.length ? `<button class="btn ghost sm" data-act="suggest">Sugestões</button>` : ''}<button class="btn sm" data-act="new">${icon('plus')}Nova meta</button></div></div>
          <div class="tabs"><button class="${tab === 'prio' ? 'active' : ''}" data-tab="prio">Por prioridade</button><button class="${tab === 'q' ? 'active' : ''}" data-tab="q">Trimestres</button></div>
          ${tab === 'prio' ? prioritiesView() : quartersView()}`;
      }

      root.onclick = e => {
        const b = e.target.closest('button, [data-goal]');
        if (!b) return;
        if (b.dataset.tab) { Pages.goals.tab = b.dataset.tab; return App.refresh(); }
        if (b.dataset.goal) { location.hash = '#/metas/' + b.dataset.goal; return; }
        if (b.dataset.newPrio) return A.editGoal(null, { priority: b.dataset.newPrio });
        if (b.dataset.task) return A.toggleTask(b.dataset.task);
        if (b.dataset.ms) {
          Store.update(s => { const m = s.goals.find(x => x.id === g.id).milestones.find(x => x.id === b.dataset.ms); m.done = !m.done; m.doneAt = m.done ? D.today() : null; });
          return App.refresh();
        }
        if (b.dataset.msDel) { Store.update(s => { const t = s.goals.find(x => x.id === g.id); t.milestones = t.milestones.filter(m => m.id !== b.dataset.msDel); }); return App.refresh(); }
        if (b.dataset.msUp) {
          const i = Number(b.dataset.msUp);
          Store.update(s => { const ms = s.goals.find(x => x.id === g.id).milestones; [ms[i - 1], ms[i]] = [ms[i], ms[i - 1]]; });
          return App.refresh();
        }
        const act = b.dataset.act;
        if (act === 'new') A.editGoal();
        else if (act === 'suggest') suggestModal();
        else if (act === 'edit') A.editGoal(g);
        else if (act === 'task') A.editTask(null, { goalId: g.id, area: g.area });
        else if (act === 'complete') {
          Store.update(s => { const t = s.goals.find(x => x.id === g.id); t.status = 'done'; t.completedAt = D.today(); s.wins.push({ id: uid(), date: D.today(), area: g.area, text: 'Concluí a meta: ' + g.title }); });
          toast('Meta concluída! Registrei isso nas suas vitórias.', 'ok'); App.refresh();
        }
      };

      const msf = root.querySelector('[data-ms-form]');
      if (msf) msf.onsubmit = e => {
        e.preventDefault();
        const text = msf.text.value.trim(), month = msf.month.value;
        if (!text) { msf.text.closest('form').querySelector('input').focus(); toast('Descreva a etapa.', 'error'); return; }
        Store.update(s => s.goals.find(x => x.id === g.id).milestones.push({ id: uid(), text, month, done: false }));
        App.refresh();
        setTimeout(() => { const i = document.querySelector('[data-ms-form] input'); i && i.focus(); }, 0);
      };

      root.querySelectorAll('[data-qf]').forEach(t => t.addEventListener('change', () => {
        Store.update(s => { s.quarters[t.dataset.q][t.dataset.qf] = t.value.trim(); });
        toast('Salvo.');
      }));
    },
  };
})();
