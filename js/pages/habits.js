(function () {
  const { D, esc, icon, bar, empty, areaTag, toast } = UI;
  const S = () => Store.state;

  function last30(h) {
    const cells = [];
    for (let i = 29; i >= 0; i--) {
      const k = D.add(D.today(), -i), st = L.habitStatus(h.id, k), sch = L.isScheduled(h, k);
      const bg = st === 'done' ? 'var(--wine)' : st === 'min' ? 'var(--rose)' : sch ? 'var(--cream-2)' : 'transparent';
      cells.push(`<i title="${esc(D.fmt(k))}${st ? ' · ' + (st === 'min' ? 'versão mínima' : 'feito') : ''}" style="display:block;aspect-ratio:1;border-radius:3px;background:${bg};${!sch && !st ? 'border:1px dashed var(--line)' : ''}"></i>`);
    }
    return `<div style="display:grid;grid-template-columns:repeat(30,1fr);gap:2px;margin-top:8px" aria-label="Últimos 30 dias">${cells.join('')}</div>`;
  }

  window.Pages = window.Pages || {};
  Pages.habits = {
    title: 'Hábitos',
    weekRef: null,
    render(root) {
      const ref = Pages.habits.weekRef || D.today();
      const days = D.weekDays(ref), today = D.today();
      const active = L.activeHabits(), paused = S().habits.filter(h => h.archived);
      const todays = L.habitsFor(today), pct = L.dayHabitPct(today);
      const ws = L.weekHabitStats(ref);

      root.innerHTML = `
        <div class="page-head"><div><div class="eyebrow">Constância, não perfeição</div><h1>Hábitos</h1></div>
          <button class="btn sm" data-act="new">${icon('plus')}Novo hábito</button></div>
        ${active.length > S().settings.maxHabitsHint ? `<div class="warn-box" style="margin-bottom:14px">${icon('alert')}<div>Você tem ${active.length} hábitos ativos. Quando a lista cresce demais, é comum abandonar todos. Considere pausar os menos importantes e retomar depois.</div></div>` : ''}
        <div class="grid g-3">
          <section class="card">
            <div class="card-head"><h3>Hoje</h3><span class="small muted">${pct === null ? '' : pct + '%'}</span></div>
            ${todays.length ? `${bar(pct)}<div class="list" style="margin-top:6px">${todays.map(h => { const st = L.habitStatus(h.id, today); return `<div class="list-item ${st ? 'done' : ''}">
              <button class="check ${st === 'done' ? 'on' : st === 'min' ? 'min' : ''}" data-toggle="${h.id}" data-day="${today}" aria-label="Marcar ${esc(h.title)}">${icon('check')}</button>
              <div class="grow"><div class="title">${esc(st === 'min' ? h.minimal : h.title)}</div>${h.minimal ? `<div class="tiny muted">mínimo: ${esc(h.minimal)}</div>` : ''}</div></div>`; }).join('')}</div>
              <p class="tiny muted" style="margin-top:8px">Toque uma vez: feito. Duas vezes: versão mínima (se houver). Três: desmarcar.</p>`
              : empty(active.length ? 'Dia livre de hábitos' : 'Comece com um só', active.length ? 'Nenhum hábito programado para hoje.' : 'Sugestão: um hábito de saúde e um de estudo, bem pequenos.')}
          </section>
          <section class="card span-2">
            <div class="card-head">
              <div><h3>Semana</h3><div class="tiny muted">${esc(D.fmt(days[0]))} – ${esc(D.fmt(days[6]))}${ws.pct !== null ? ` · ${ws.pct}% cumprido` : ''}</div></div>
              <div class="row" style="gap:2px">
                <button class="icon-btn" data-week="-7" aria-label="Semana anterior">${icon('chevL')}</button>
                ${ref !== today ? `<button class="btn ghost sm" data-week="0">Hoje</button>` : ''}
                <button class="icon-btn" data-week="7" aria-label="Próxima semana" ${D.monday(ref) >= D.monday(today) ? 'disabled style="opacity:.3"' : ''}>${icon('chevR')}</button>
              </div>
            </div>
            ${active.length ? active.map(h => {
              const sk = L.streak(h), cons = L.consistency(h);
              return `<div style="padding:12px 0;border-bottom:1px solid var(--line)">
                <div class="row">
                  <div style="flex:1;min-width:0"><div class="row wrap" style="gap:6px"><b>${esc(h.title)}</b>${areaTag(h.area)}</div>
                  <div class="tiny muted">${h.days.length === 7 ? 'todos os dias' : h.days.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => D.wd[d]).join(', ')}${cons !== null ? ` · ${cons}% nos últimos 30 dias` : ''}</div></div>
                  ${sk ? `<span class="streak" title="sequência atual">${icon('flame')}${sk}</span>` : ''}
                  <button class="icon-btn" data-edit="${h.id}" aria-label="Editar hábito">${icon('edit')}</button>
                  <button class="icon-btn" data-pause="${h.id}" aria-label="Pausar hábito" title="Pausar">${icon('pause')}</button>
                </div>
                <div class="habit-week">${days.map(d => {
                  const sch = L.isScheduled(h, d), st = L.habitStatus(h.id, d), future = d > today;
                  return `<button class="${st === 'done' ? 'on' : st === 'min' ? 'min' : ''} ${!sch && !st ? 'off' : ''} ${d === today ? 'today' : ''}" ${future || (!sch && !st) ? 'disabled' : ''} data-toggle="${h.id}" data-day="${d}" aria-label="${esc(h.title)} em ${esc(D.fmt(d))}">${D.wd[D.weekday(d)].slice(0, 1)}<br>${D.parse(d).getDate()}</button>`;
                }).join('')}</div>
                ${last30(h)}
              </div>`;
            }).join('') : empty('Nenhum hábito ativo', 'Crie o primeiro: pequeno o bastante para cumprir num dia ruim.')}
            ${active.length ? `<p class="tiny muted" style="margin-top:10px">A faixa fina mostra os últimos 30 dias. Um dia perdido não apaga o resto: olhe para a porcentagem, não só para a sequência.</p>` : ''}
          </section>
        </div>
        ${paused.length ? `<section class="card" style="margin-top:14px"><div class="card-head"><h3>Pausados</h3></div><div class="list">${paused.map(h => `<div class="list-item"><div class="grow"><div class="title">${esc(h.title)}</div><div class="tiny muted">Pausar não é desistir. Volte quando fizer sentido.</div></div>
          <button class="btn soft sm" data-resume="${h.id}">${icon('play')}Retomar</button><button class="icon-btn" data-edit="${h.id}" aria-label="Editar">${icon('edit')}</button></div>`).join('')}</div></section>` : ''}`;

      root.onclick = e => {
        const b = e.target.closest('button');
        if (!b || b.disabled) return;
        if (b.dataset.toggle) return A.toggleHabit(b.dataset.toggle, b.dataset.day);
        if (b.dataset.edit) return A.editHabit(S().habits.find(h => h.id === b.dataset.edit));
        if (b.dataset.pause) { Store.update(s => { s.habits.find(h => h.id === b.dataset.pause).archived = true; }); toast('Hábito pausado. O histórico fica guardado.'); return App.refresh(); }
        if (b.dataset.resume) { Store.update(s => { const h = s.habits.find(x => x.id === b.dataset.resume); h.archived = false; }); toast('Bem-vindo de volta, hábito.', 'ok'); return App.refresh(); }
        if (b.dataset.week !== undefined) { const n = Number(b.dataset.week); Pages.habits.weekRef = n === 0 ? null : D.add(ref, n); return App.refresh(); }
        if (b.dataset.act === 'new') A.editHabit();
      };
    },
  };
})();
