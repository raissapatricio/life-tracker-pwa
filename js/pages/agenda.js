(function () {
  const { D, esc, icon, bar, empty, areaTag, AREAS } = UI;
  const S = () => Store.state;
  const EXTRA = { trabalho: { label: 'Trabalho atual', color: '#5c4033' }, descanso: { label: 'Descanso', color: '#9fb39a' }, outros: { label: 'Outros', color: '#cbb8a8' } };
  const areaInfo = a => AREAS[a] || EXTRA[a] || EXTRA.outros;

  // Rotina fixa: um compromisso semanal (trabalho, aula), criado pelo formulário de atividade.
  function routineModal() {
    A.editEvent(null, { repeat: 'weekly', area: 'trabalho', title: '', date: D.today() });
  }

  function hasRoutine() { return S().events.some(e => e.repeat === 'weekly'); }

  window.Pages = window.Pages || {};
  Pages.agenda = {
    title: 'Agenda',
    sel: null,
    routineModal, hasRoutine,
    render(root) {
      const today = D.today(), sel = Pages.agenda.sel || today;
      const days = D.weekDays(sel), limit = S().settings.dailyHoursLimit * 60;
      const events = L.eventsOn(sel), tasks = L.tasksOn(sel), inbox = S().tasks.filter(t => !t.date && !t.done);
      const areaMin = L.weekAreaMinutes(sel), totalMin = Object.values(areaMin).reduce((a, b) => a + b, 0);
      const heavy = days.filter(d => L.dayLoad(d) > limit);
      const noRest = days.filter(d => L.eventsOn(d).length && !L.eventsOn(d).some(e => e.area === 'descanso')).length === 7;
      const nowMin = D.nowMin();

      root.innerHTML = `
        <div class="page-head"><div><div class="eyebrow">${esc(D.monthName(D.month(sel)))}</div><h1>Agenda</h1></div>
          <div class="row wrap"><button class="btn ghost sm" data-act="task">${icon('list')}Tarefa</button><button class="btn sm" data-act="event">${icon('plus')}Atividade</button></div></div>
        ${!hasRoutine() ? `<div class="info-box row wrap" style="margin-bottom:14px"><div style="flex:1;min-width:200px">Comece pela sua rotina fixa: trabalho, aulas, deslocamentos. Assim o app sabe quais horários já estão ocupados.</div><button class="btn sm" data-act="routine">Adicionar compromisso fixo</button></div>` : ''}
        <div class="row" style="margin-bottom:8px">
          <button class="icon-btn" data-nav="-7" aria-label="Semana anterior">${icon('chevL')}</button>
          <span class="small muted" style="flex:1;text-align:center">${esc(D.fmt(days[0]))} – ${esc(D.fmt(days[6]))}</span>
          ${sel !== today ? `<button class="btn ghost sm" data-nav="0">Hoje</button>` : ''}
          <button class="icon-btn" data-nav="7" aria-label="Próxima semana">${icon('chevR')}</button>
        </div>
        <div class="week-strip">${days.map(d => {
          const load = L.dayLoad(d), ratio = Math.min(1, load / limit);
          return `<button class="${d === sel ? 'sel' : ''} ${d === today ? 'today' : ''}" data-day="${d}" aria-label="${esc(D.long(d))}">
            <span class="wd">${D.wd[D.weekday(d)]}</span><span class="dn">${D.parse(d).getDate()}</span>
            <span class="load" style="background:${load > limit ? '#c0505c' : load ? `rgba(123,45,59,${0.25 + ratio * 0.75})` : 'var(--line)'}" title="${D.hours(load)} planejadas"></span></button>`;
        }).join('')}</div>

        <div class="grid g-3">
          <section class="card span-2">
            <div class="card-head"><div><h3>${esc(D.long(sel))}</h3><div class="tiny muted">${D.hours(L.dayLoad(sel))} planejadas</div></div><button class="btn soft sm" data-act="event">${icon('plus')}</button></div>
            ${L.dayLoad(sel) > limit ? `<div class="warn-box" style="margin-bottom:10px">${icon('alert')}<div>Esse dia passou de ${S().settings.dailyHoursLimit}h planejadas. Lembre de contar deslocamento, refeições e descanso. Dá para mover algo para outro dia?</div></div>` : ''}
            <div class="timeline">${events.length ? events.map(e => {
              const info = areaInfo(e.area), s0 = D.toMin(e.start), s1 = D.toMin(e.end);
              const cls = sel < today || (sel === today && s1 < nowMin) ? 'past' : sel === today && s0 <= nowMin && nowMin <= s1 ? 'now' : '';
              return `<div class="event ${cls}" style="border-left-color:${info.color};cursor:pointer" data-ev="${e.id}" role="button" tabindex="0">
                <div class="time">${esc(e.start)}<br><span class="muted">${esc(e.end)}</span></div>
                <div class="grow"><div class="title">${esc(e.title)}</div><div class="tiny muted">${esc(info.label)}${e.repeat === 'weekly' ? ' · semanal' : ''}${cls === 'now' ? ' · agora' : ''}</div>${e.notes ? `<div class="tiny" style="margin-top:2px">${esc(e.notes)}</div>` : ''}</div></div>`;
            }).join('') : empty('Dia livre na agenda', 'Espaço livre também é planejamento: descanso conta.')}</div>
            <div class="row" style="margin:16px 0 4px"><b>Tarefas do dia</b><span class="spacer"></span><button class="link-btn" data-act="task">+ tarefa</button></div>
            ${tasks.length ? `<div class="list">${tasks.map(t => `<div class="list-item ${t.done ? 'done' : ''}">
              <button class="check ${t.done ? 'on' : ''}" data-task="${t.id}" aria-label="Concluir">${icon('check')}</button>
              <div class="grow" data-edit-task="${t.id}" style="cursor:pointer"><div class="title">${esc(t.title)}</div>${t.goalId ? `<div class="tiny muted">${esc((S().goals.find(g => g.id === t.goalId) || {}).title || '')}</div>` : ''}</div>${areaTag(t.area)}</div>`).join('')}</div>`
              : '<p class="small muted">Nenhuma tarefa neste dia.</p>'}
            ${tasks.length > 6 ? `<div class="warn-box" style="margin-top:10px">${icon('alert')}<div>${tasks.length} tarefas num dia é muito. Escolha as 3 essenciais e mova o resto.</div></div>` : ''}
          </section>

          <div class="stack" style="gap:14px">
            <section class="card load-bars">
              <div class="card-head"><div><h3>Tempo por área</h3><div class="tiny muted">nesta semana · ${D.hours(totalMin)}</div></div></div>
              ${totalMin ? Object.entries(areaMin).sort((a, b) => b[1] - a[1]).map(([a, m]) => { const info = areaInfo(a); return `<div class="area-row"><span class="row small" style="gap:6px"><span class="dot" style="background:${info.color}"></span>${esc(info.label)}</span><div class="bar"><i style="width:${Math.round(m / totalMin * 100)}%;background:${info.color}"></i></div><span class="small muted" style="text-align:right">${D.hours(m)}</span></div>`; }).join('')
                : '<p class="small muted">Adicione atividades com horário para ver como seu tempo se distribui.</p>'}
              ${heavy.length ? `<div class="warn-box" style="margin-top:10px">${icon('alert')}<div>${heavy.length} ${heavy.length > 1 ? 'dias passam' : 'dia passa'} de ${S().settings.dailyHoursLimit}h planejadas nesta semana.</div></div>` : ''}
              ${noRest ? `<p class="tiny muted" style="margin-top:8px">Nenhum bloco de descanso nesta semana. Agendar descanso ajuda a não esgotar.</p>` : ''}
            </section>
            <section class="card">
              <div class="card-head"><div><h3>Sem data</h3><div class="tiny muted">ideias e pendências para encaixar depois</div></div><button class="link-btn" data-act="inbox">+ adicionar</button></div>
              ${inbox.length ? `<div class="list">${inbox.map(t => `<div class="list-item"><button class="check" data-task="${t.id}" aria-label="Concluir">${icon('check')}</button>
                <div class="grow" data-edit-task="${t.id}" style="cursor:pointer"><div class="title small">${esc(t.title)}</div></div>
                <button class="btn ghost sm" data-to-day="${t.id}">→ ${sel === today ? 'hoje' : esc(D.fmt(sel))}</button></div>`).join('')}</div>` : '<p class="small muted">Vazio.</p>'}
            </section>
          </div>
        </div>`;

      const openEvent = id => { const e = S().events.find(x => x.id === id); if (e) A.editEvent(e, { on: sel }); };
      root.onclick = ev => {
        const b = ev.target.closest('[data-day],[data-nav],[data-act],[data-ev],[data-task],[data-edit-task],[data-to-day]');
        if (!b) return;
        if (b.dataset.day) { Pages.agenda.sel = b.dataset.day; return App.refresh(); }
        if (b.dataset.nav !== undefined) { const n = Number(b.dataset.nav); Pages.agenda.sel = n === 0 ? null : D.add(sel, n); return App.refresh(); }
        if (b.dataset.ev) return openEvent(b.dataset.ev);
        if (b.dataset.task) return A.toggleTask(b.dataset.task);
        if (b.dataset.editTask) return A.editTask(S().tasks.find(t => t.id === b.dataset.editTask));
        if (b.dataset.toDay) { Store.update(s => { s.tasks.find(t => t.id === b.dataset.toDay).date = sel; }); return App.refresh(); }
        const act = b.dataset.act;
        if (act === 'event') A.editEvent(null, { date: sel, days: [D.weekday(sel)] });
        else if (act === 'task') A.editTask(null, { date: sel });
        else if (act === 'inbox') A.editTask(null, { date: '' });
        else if (act === 'routine') routineModal();
      };
      root.onkeydown = ev => { const el = ev.target.closest('[data-ev]'); if (el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openEvent(el.dataset.ev); } };
    },
  };
})();
