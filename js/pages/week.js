/* Minha semana: visão de acompanhamento (prioridades, metas da semana, áreas, resumo, vitórias).
   Também guarda os modais usados pelo Início. */
(function () {
  const { D, esc, icon, bar, empty, areaTag, AREAS, formModal, toast, uid } = UI;
  const S = () => Store.state;

  // ---------- modais compartilhados ----------
  function monthFocusModal() {
    const ym = D.month(), mf = L.monthFocus(ym);
    const goals = S().goals.filter(g => g.status !== 'done');
    if (!goals.length) { toast('Cadastre metas primeiro, na aba Metas.'); location.hash = '#/metas'; return; }
    formModal({
      title: 'Prioridades de ' + D.monthName(ym),
      values: { goalIds: mf.goalIds, note: mf.note },
      fields: [
        { name: 'goalIds', label: 'Escolha até 3 metas', type: 'multichips', options: goals.map(g => ({ value: g.id, label: g.title })), validate: v => v.length > 3 ? 'No máximo 3. Foco é escolher.' : null },
        { name: 'note', label: 'Intenção do mês (opcional)', placeholder: 'Ex.: Mês de construir base, sem pressa.', max: 200 },
      ],
      onSubmit(v) { Store.update(s => { s.monthFocus[ym] = v; }); App.refresh(); },
    });
  }

  function focusModal() {
    formModal({
      title: 'Foco da temporada',
      intro: 'Em algumas fases, carreira e graduação pedem mais atenção; em outras, saúde e descanso. Escolha até 2 áreas para destacar agora. Dá para mudar quando quiser.',
      values: { focusAreas: S().settings.focusAreas },
      fields: [{ name: 'focusAreas', label: 'Áreas em foco', type: 'multichips', options: UI.areaOptions, validate: v => v.length > 2 ? 'Escolha no máximo 2.' : null }],
      onSubmit(v) { Store.update(s => { s.settings.focusAreas = v.focusAreas; }); App.refresh(); },
    });
  }

  function overdueModal() {
    const od = L.overdueTasks();
    UI.modal({
      title: 'Reorganizar tarefas atrasadas',
      html: `<p class="small muted">Para cada uma: trazer para hoje, guardar sem data ou soltar de vez. Sem compensar tudo.</p><div class="list">${od.map(t => `<div class="list-item" data-row="${t.id}">
        <div class="grow"><div class="title small">${esc(t.title)}</div><div class="tiny muted">era para ${esc(D.fmt(t.date))}</div></div>
        <button class="btn soft sm" data-mv="today" data-id="${t.id}">Hoje</button><button class="btn ghost sm" data-mv="inbox" data-id="${t.id}">Sem data</button>
        <button class="icon-btn" data-mv="drop" data-id="${t.id}" aria-label="Excluir tarefa">${icon('trash')}</button></div>`).join('')}</div>
        <div class="modal-actions"><button class="btn ghost" data-mv="all-today">Tudo para hoje</button><button class="btn" data-close>Pronto</button></div>`,
      onMount(body, close) {
        body.addEventListener('click', e => {
          const b = e.target.closest('[data-mv]'); if (!b) return;
          const mv = b.dataset.mv, id = b.dataset.id;
          Store.update(s => {
            const list = mv === 'all-today' ? s.tasks.filter(t => !t.done && t.date && t.date < D.today()) : [s.tasks.find(t => t.id === id)];
            for (const t of list) {
              if (mv === 'drop') s.tasks = s.tasks.filter(x => x.id !== t.id);
              else t.date = mv === 'inbox' ? '' : D.today();
            }
          });
          if (mv === 'all-today') { close(); App.refresh(); return; }
          body.querySelector(`[data-row="${id}"]`).remove();
          if (!body.querySelector('[data-row]')) close();
          App.refresh();
        });
      },
    });
  }

  // ---------- metas da semana (usado aqui e no Início) ----------
  function weekGoalsHTML(compact = false) {
    const wg = L.weekGoals();
    return `<div class="list">${wg.map(w => `<div class="${compact ? 't-row' : 'list-item'} ${w.done ? 'done' : ''}">
        <button class="check ${w.done ? 'on' : ''}" data-wg="${w.id}" aria-label="Concluir meta da semana">${icon('check')}</button>
        <div class="grow"><div class="${compact ? 't-title' : 'title'} ${compact ? 'small' : ''}">${esc(w.text)}</div></div>
        <button class="icon-btn" data-wg-del="${w.id}" aria-label="Remover">${icon('x')}</button></div>`).join('')}</div>
      ${wg.length < 5 ? `<form class="quick-add" data-wg-form style="margin-top:${wg.length ? 8 : 2}px"><input class="input" name="t" placeholder="${wg.length ? 'Mais uma (máx. 5)' : 'Ex.: Me candidatar a 3 vagas'}" maxlength="120" aria-label="Nova meta da semana"><button class="btn" type="submit" aria-label="Adicionar">${icon('plus')}</button></form>`
        : `<p class="tiny muted" style="margin-top:6px">5 metas por semana é o limite, para não virar uma lista impossível.</p>`}`;
  }
  // Retorna true se o clique era de uma meta da semana. Usa handlers únicos (onclick/onsubmit),
  // porque o contêiner da tela é reaproveitado entre renderizações.
  function weekGoalClick(e) {
    const t = e.target.closest('[data-wg],[data-wg-del]');
    if (!t) return false;
    const k = D.monday();
    if (t.dataset.wg) Store.update(s => { const w = s.weekGoals[k].find(x => x.id === t.dataset.wg); w.done = !w.done; });
    else Store.update(s => { s.weekGoals[k] = s.weekGoals[k].filter(x => x.id !== t.dataset.wgDel); });
    App.refresh();
    return true;
  }
  function weekGoalSubmit(e) {
    const f = e.target.closest('[data-wg-form]');
    if (!f) return false;
    e.preventDefault();
    const text = f.t.value.trim();
    if (!text) { toast('Escreva a meta da semana.', 'error'); return true; }
    Store.update(s => { (s.weekGoals[D.monday()] = s.weekGoals[D.monday()] || []).push({ id: uid(), text, done: false }); });
    App.refresh();
    setTimeout(() => { const i = document.querySelector('[data-wg-form] input'); i && i.focus(); }, 0);
    return true;
  }

  // ---------- cards da página ----------
  function monthCard() {
    const mf = L.monthFocus(), goals = mf.goalIds.map(id => S().goals.find(g => g.id === id)).filter(Boolean);
    return `<section class="card">
      <div class="card-head"><div><div class="eyebrow">${esc(D.monthName(D.month()))}</div><h3>Prioridades do mês</h3></div><button class="btn ghost sm" data-act="month-focus">${goals.length ? 'Ajustar' : 'Escolher'}</button></div>
      ${goals.length ? goals.map(g => { const p = L.goalProgress(g); return `<a href="#/metas/${g.id}" style="text-decoration:none;color:inherit;display:block;margin-bottom:12px">
        <div class="row"><span class="dot" style="background:${AREAS[g.area].color}"></span><b class="small" style="flex:1">${esc(g.title)}</b><span class="small muted">${p}%</span></div>${bar(p)}</a>`; }).join('')
        : `<p class="small muted">Escolha até 3 metas para focar neste mês. Nem tudo precisa de atenção ao mesmo tempo.</p>`}
      ${mf.note ? `<p class="small quote-text" style="color:var(--brown)">“${esc(mf.note)}”</p>` : ''}
    </section>`;
  }

  function areasCard() {
    const focus = S().settings.focusAreas || [], pct = L.overallProgress();
    return `<section class="card">
      <div class="card-head"><div><h3>Progresso por área</h3><div class="tiny muted">geral: ${pct === null ? 'sem metas ativas' : pct + '%'}</div></div><button class="btn ghost sm" data-act="focus">Foco da temporada</button></div>
      ${focus.length ? `<div class="focus-chips" style="margin-bottom:8px"><span class="tiny muted">Foco agora:</span>${focus.map(areaTag).join('')}</div>` : ''}
      ${Object.entries(AREAS).map(([k, a]) => { const p = L.areaProgress(k); return `<div class="area-row" style="${focus.length && !focus.includes(k) ? 'opacity:.55' : ''}">
        <span class="row" style="gap:7px"><span class="dot" style="background:${a.color}"></span>${a.label}</span>${p === null ? '<span class="tiny muted">sem metas</span>' : bar(p)}<span class="small muted" style="text-align:right">${p === null ? '' : p + '%'}</span></div>`; }).join('')}
      <p class="tiny muted" style="margin-top:8px">Baseado nas etapas concluídas das suas metas.</p>
    </section>`;
  }

  function weekSummaryCard() {
    const hs = L.weekHabitStats(), days = D.weekDays(D.today());
    const tasksDone = S().tasks.filter(t => t.done && t.doneAt && t.doneAt >= days[0] && t.doneAt <= days[6]).length;
    const wins = S().wins.filter(w => w.date >= days[0] && w.date <= days[6]).length;
    const mins = Object.values(L.weekAreaMinutes()).reduce((a, b) => a + b, 0);
    return `<section class="card">
      <div class="card-head"><h3>Resumo da semana</h3></div>
      <div class="grid g-2" style="gap:16px;grid-template-columns:1fr 1fr">
        <div class="stat"><b>${hs.pct === null ? '—' : hs.pct + '%'}</b><span class="small muted">hábitos cumpridos</span></div>
        <div class="stat"><b>${tasksDone}</b><span class="small muted">tarefas concluídas</span></div>
        <div class="stat"><b>${D.hours(mins)}</b><span class="small muted">planejadas na agenda</span></div>
        <div class="stat"><b>${wins}</b><span class="small muted">vitórias registradas</span></div>
      </div>
    </section>`;
  }

  // ---------- revisão semanal ----------
  const WQ = [['good', 'O que funcionou nesta semana?'], ['hard', 'O que foi difícil?'], ['next', 'Qual é o foco da próxima semana?']];
  function weeklyReviewModal() {
    const k = D.monday(), rv = S().reviews.weekly[k] || {};
    formModal({
      title: 'Revisão da semana',
      intro: 'Cinco minutos para olhar a semana com gentileza e ajustar a próxima.',
      values: { energy: rv.energy ? String(rv.energy) : '', ...rv },
      fields: [...WQ.map(([n, l]) => ({ name: n, label: l, type: 'textarea', max: 1500 })), { name: 'energy', label: 'Como foi sua energia na semana?', type: 'chips', options: [1, 2, 3, 4, 5].map(n => ({ value: String(n), label: String(n) })) }],
      onSubmit(v) {
        if (!WQ.some(([n]) => v[n].trim())) return 'Responda pelo menos uma pergunta.';
        Store.update(s => { s.reviews.weekly[k] = { ...v, energy: Number(v.energy) || null, date: D.today() }; });
        toast('Revisão guardada.', 'ok'); App.refresh();
      },
    });
  }
  function weeklyReviewCard() {
    const rv = S().reviews.weekly[D.monday()];
    return `<section class="card">
      <div class="card-head"><h3>Revisão da semana</h3><button class="btn ${rv ? 'ghost' : ''} sm" data-act="weekly-review">${rv ? 'Editar' : 'Fazer'}</button></div>
      ${rv ? WQ.map(([n, l]) => rv[n] ? `<div style="margin-bottom:8px"><div class="tiny muted" style="font-weight:600">${l}</div><div class="small">${esc(rv[n])}</div></div>` : '').join('') + (rv.energy ? `<div class="tiny muted">Energia: ${rv.energy}/5</div>` : '')
        : '<p class="small muted">O que funcionou, o que foi difícil e qual o foco da próxima semana. Melhor no fim da semana.</p>'}
    </section>`;
  }

  function winsCard() {
    const wins = [...S().wins].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    return `<section class="card">
      <div class="card-head"><h3>Pequenas vitórias</h3><button class="btn soft sm" data-act="add-win">${icon('star')}Registrar</button></div>
      ${wins.length ? `<div class="list">${wins.map(w => `<div class="list-item"><span style="color:var(--rose-deep);display:grid">${icon('sparkle').replace('<svg', '<svg width="18" height="18"')}</span>
        <div class="grow"><div class="title small">${esc(w.text)}</div><div class="tiny muted">${esc(D.fmt(w.date))} · ${(AREAS[w.area] || {}).label || ''}</div></div>
        <button class="icon-btn" data-win-imp="${w.id}" aria-label="${w.important ? 'Desmarcar momento importante' : 'Marcar como momento importante'}" title="Momento importante" style="${w.important ? 'color:var(--rose-deep)' : ''}">${icon('star').replace('<svg', w.important ? '<svg fill="currentColor"' : '<svg')}</button>
        <button class="icon-btn" data-win-del="${w.id}" aria-label="Remover vitória">${icon('x')}</button></div>`).join('')}</div>`
        : empty('Sua primeira vitória te espera', 'Registre algo que você fez, por menor que pareça.')}
    </section>`;
  }

  window.Pages = window.Pages || {};
  Pages.week = {
    title: 'Minha semana',
    monthFocusModal, focusModal, overdueModal, weekGoalsHTML, weekGoalClick, weekGoalSubmit,
    render(root) {
      root.innerHTML = `
        <div class="page-head"><div><div class="eyebrow">Semana de ${esc(D.fmt(D.monday()))}</div><h1>Minha semana</h1></div></div>
        <div class="grid g-2">
          <section class="card"><div class="card-head"><h3>Metas da semana</h3><span class="small muted">${L.weekGoals().filter(w => w.done).length}/${L.weekGoals().length}</span></div>${weekGoalsHTML()}</section>
          ${monthCard()}${weeklyReviewCard()}${weekSummaryCard()}${areasCard()}
          <div class="span-2" style="grid-column:1/-1">${winsCard()}</div>
        </div>`;
      root.onsubmit = weekGoalSubmit;
      root.onclick = e => {
        if (weekGoalClick(e)) return;
        const t = e.target.closest('[data-act],[data-win-del],[data-win-imp]');
        if (!t) return;
        if (t.dataset.winDel) return A.deleteWin(t.dataset.winDel);
        if (t.dataset.winImp) { Store.update(s => { const w = s.wins.find(x => x.id === t.dataset.winImp); w.important = !w.important; }); return App.refresh(); }
        if (t.dataset.act === 'weekly-review') return weeklyReviewModal();
        const act = t.dataset.act;
        if (act === 'add-win') A.addWin();
        else if (act === 'month-focus') monthFocusModal();
        else if (act === 'focus') focusModal();
      };
    },
  };
})();
