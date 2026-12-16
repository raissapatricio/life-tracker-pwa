/* Início: abrir e já ver o dia. Vision board como capa, faixa da semana e uma lista única do dia.
   Estatísticas e cards de acompanhamento ficam em "Minha semana". */
(function () {
  const { D, esc, icon, AREAS, toast, uid } = UI;
  const S = () => Store.state;
  const EXTRA = { trabalho: '#5c4033', descanso: '#9fb39a' };
  const areaColor = a => (AREAS[a] && AREAS[a].color) || EXTRA[a] || 'var(--nude-2)';

  function greeting() {
    const h = new Date().getHours();
    return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  // Progresso de um dia: hábitos programados + tarefas daquele dia.
  function dayProgress(k) {
    const hs = L.habitsFor(k), ts = L.tasksOn(k);
    const total = hs.length + ts.length;
    const done = hs.filter(h => L.habitStatus(h.id, k)).length + ts.filter(t => t.done).length;
    return { total, done, pct: total ? Math.round(done / total * 100) : null };
  }

  // A frase da capa muda a cada dia entre as frases/objetivos do vision board.
  function heroQuote() {
    const texts = S().vision.items.filter(i => i.type !== 'image' && i.text).map(i => i.text);
    if (!texts.length) return S().profile.phrase;
    return texts[D.diff('2026-01-01', D.today()) % texts.length];
  }

  function visionHero() {
    const imgs = S().vision.items.filter(i => i.type === 'image').slice(-3);
    const hasAny = S().vision.items.length > 0;
    return `<a class="vhero" href="#/vision" aria-label="Abrir vision board">
      ${imgs.length ? `<div class="collage">${imgs.map(i => `<img data-img="${i.imageId}" alt="">`).join('')}</div>` : ''}
      ${!hasAny ? `<span class="vh-add">+ montar meu vision board</span>` : ''}
      <div class="vh-text"><div class="vh-label">Vision board ${L.year()}</div><div class="vh-quote">“${esc(heroQuote())}”</div></div>
    </a>`;
  }

  function notices() {
    let out = '';
    const away = L.daysAway();
    if (away >= 3) out += `<div class="notice"><div class="grow"><b>Que bom te ver de novo.</b> Foram ${away} dias fora, e está tudo bem. Não precisa compensar nada: escolha uma coisa pequena para hoje.</div><button class="icon-btn" data-act="dismiss-away" aria-label="Fechar aviso">${icon('x')}</button></div>`;
    if (Pages.reset.isActive()) return out + `<a class="notice" href="#/reset" style="text-decoration:none"><div class="grow"><b>Modo leve ativo.</b> Hoje só o essencial importa.</div>${icon('chevR')}</a>`;
    const rv = S().reviews, day = D.parse(D.today()).getDate(), ym = D.month(), pm = Pages.retro.prevMonth(ym);
    if (day >= 28 && !rv.monthly[ym]) out += `<div class="notice"><div class="grow">O mês está acabando. Que tal fazer a retrospectiva de ${esc(D.monthName(ym).split(' ')[0].toLowerCase())}?</div><button class="btn ghost sm" data-retro="${ym}">Fazer</button></div>`;
    else if (day <= 5 && !rv.monthly[pm] && G.activeDays().size > 7) out += `<div class="notice"><div class="grow">Como foi ${esc(D.monthName(pm).split(' ')[0].toLowerCase())}? Sua retrospectiva está esperando.</div><button class="btn ghost sm" data-retro="${pm}">Fazer</button></div>`;
    else if ([5, 6, 0].includes(D.weekday(D.today())) && !rv.weekly[D.monday()]) out += `<div class="notice"><div class="grow">Fim de semana: 5 minutos para a revisão da semana?</div><a class="btn ghost sm" href="#/semana">Fazer</a></div>`;
    const od = L.overdueTasks();
    if (od.length) out += `<div class="notice warn"><div class="grow">${od.length} ${od.length === 1 ? 'tarefa ficou' : 'tarefas ficaram'} para trás.</div><button class="btn ghost sm" data-act="od-review">Reorganizar</button></div>`;
    return out;
  }

  function dayStrip(sel) {
    const today = D.today();
    return `<div class="day-strip" role="tablist" aria-label="Dias da semana">${D.weekDays(sel).map(d => {
      const p = d <= today ? dayProgress(d) : { pct: null };
      const r = 16, c = 2 * Math.PI * r;
      const ringSvg = p.pct && d !== sel ? `<svg width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="${r}" fill="none" stroke="var(--rose)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p.pct / 100)}"/></svg>` : '';
      return `<button class="${d === sel ? 'sel' : ''} ${d === today ? 'today' : ''}" data-day="${d}" role="tab" aria-selected="${d === sel}" aria-label="${esc(D.long(d))}${p.pct !== null ? ', ' + p.pct + '% feito' : ''}">
        <span class="wd">${D.wd[D.weekday(d)]}</span><span class="dn">${ringSvg}${D.parse(d).getDate()}</span></button>`;
    }).join('')}</div>`;
  }

  function dayList(sel) {
    const today = D.today(), isToday = sel === today, future = sel > today, nowMin = D.nowMin();
    const events = L.eventsOn(sel), habits = L.habitsFor(sel), tasks = L.tasksOn(sel);
    const p = dayProgress(sel);
    const title = isToday ? 'Hoje' : sel === D.add(today, 1) ? 'Amanhã' : sel === D.add(today, -1) ? 'Ontem' : D.cap(D.fmt(sel, { weekday: 'long', day: 'numeric' }));

    let html = `<div class="day-head"><h2>${esc(title)}</h2><span class="small muted">${isToday ? esc(D.fmt(sel, { day: 'numeric', month: 'long' })) : ''}</span><span class="spacer"></span>${p.total ? `<span class="small muted">${p.done}/${p.total} feitos</span>` : ''}</div>`;
    if (isToday && Pages.reset.isActive()) {
      html += `<div class="sec-label">Só o essencial</div>${Pages.reset.essentialsList(Pages.reset.today()) || '<p class="small muted">Hoje o essencial é se cuidar.</p>'}
        <button class="link-btn tiny" data-act="show-all" style="margin-top:8px">${Pages.dashboard.showAll ? 'esconder o resto' : 'ver o resto do dia (sem pressão)'}</button>`;
      if (!Pages.dashboard.showAll) return html;
    }
    const due = isToday ? M.queue().length : 0;
    if (due) html += `<div class="sec-label">Estudo</div><div class="t-row"><span class="check" style="border-style:dashed;color:var(--rose-deep)">${icon('list')}</span><div class="grow"><div class="t-title">Mandarim</div><div class="t-sub">${due} ${due === 1 ? 'cartão' : 'cartões'} para revisar · uns ${Math.max(1, Math.round(due * 0.4))} min</div></div><button class="btn soft sm" data-act="mz">Revisar</button></div>`;

    if (events.length) {
      html += `<div class="sec-label">Agenda <span class="count">${events.length}</span></div>` + events.map(e => {
        const s0 = D.toMin(e.start), s1 = D.toMin(e.end);
        const cls = sel < today || (isToday && s1 < nowMin) ? 'past' : isToday && s0 <= nowMin && nowMin <= s1 ? 'now' : '';
        return `<div class="t-row ev ${cls}" data-ev="${e.id}" role="button" tabindex="0">
          <span class="t-time">${esc(e.start)}</span><span class="t-bar" style="background:${areaColor(e.area)}"></span>
          <div class="grow"><div class="t-title">${esc(e.title)}</div><div class="t-sub">até ${esc(e.end)}${cls === 'now' ? ' · agora' : ''}</div></div></div>`;
      }).join('');
    }

    if (habits.length) {
      html += `<div class="sec-label"><a href="#/habitos" style="color:inherit;text-decoration:none">Hábitos</a> <span class="count">${habits.filter(h => L.habitStatus(h.id, sel)).length}/${habits.length}</span></div>` + habits.map(h => {
        const st = L.habitStatus(h.id, sel), sk = L.streak(h);
        return `<div class="t-row ${st ? 'done' : ''}">
          <button class="check ${st === 'done' ? 'on' : st === 'min' ? 'min' : ''}" data-habit="${h.id}" ${future ? 'disabled style="opacity:.4;cursor:default"' : ''} aria-label="Marcar ${esc(h.title)}">${icon('check')}</button>
          <div class="grow"><div class="t-title">${esc(st === 'min' ? h.minimal : h.title)}</div>
          ${st === 'min' ? '<div class="t-sub">versão mínima: também conta</div>' : h.minimal && !st && !future ? `<div class="t-sub">dia difícil? ${esc(h.minimal)}</div>` : ''}</div>
          ${sk > 1 ? `<span class="streak" title="sequência">${icon('flame')}${sk}</span>` : ''}</div>`;
      }).join('');
    }

    html += `<div class="sec-label">Tarefas <span class="count">${tasks.length ? tasks.filter(t => t.done).length + '/' + tasks.length : ''}</span></div>`;
    html += tasks.map(t => `<div class="t-row ${t.done ? 'done' : ''}">
        <button class="check ${t.done ? 'on' : ''}" data-task="${t.id}" aria-label="Concluir tarefa">${icon('check')}</button>
        <div class="grow" data-edit-task="${t.id}" style="cursor:pointer"><div class="t-title">${esc(t.title)}</div>${t.goalId ? `<div class="t-sub">${esc((S().goals.find(g => g.id === t.goalId) || {}).title || '')}</div>` : ''}</div>
        <span class="dot" style="background:${areaColor(t.area)}" title="${esc((AREAS[t.area] || {}).label || '')}"></span></div>`).join('');
    if (!events.length && !habits.length && !tasks.length) html += `<p class="small muted" style="margin:6px 0 0">Nada planejado${isToday ? ' para hoje' : ''}. Um dia leve também é válido.</p>`;
    if (tasks.length > 6) html += `<p class="tiny" style="color:var(--warn-ink);margin-top:6px">${tasks.length} tarefas é muito para um dia. Escolha as 3 essenciais e mova o resto.</p>`;
    html += `<form class="quick-add" data-quick><input class="input" name="t" maxlength="140" placeholder="Adicionar tarefa ${isToday ? 'para hoje' : 'neste dia'}" aria-label="Nova tarefa"><button class="btn" type="submit" aria-label="Adicionar tarefa">${icon('plus')}</button></form>`;
    if (!habits.length && !L.activeHabits().length) html += `<p class="tiny muted" style="margin-top:10px">Ainda sem hábitos. <a href="#/habitos">Crie um bem pequeno</a>.</p>`;
    return html;
  }

  // Atalhos de saúde: água com um toque e progresso de movimento da semana.
  function healthPills() {
    const ml = H.waterOn(), goal = s => s.water.goal, wa = H.weekActivity(), a = S().activity;
    const g = goal(S());
    return `<div class="health-pills">
      <div class="hpill"><div class="grow"><b>${ml >= 1000 ? Charts.fmtNum(ml / 1000, 1) + ' L' : ml + ' ml'} de água</b><span class="tiny muted">meta ${g >= 1000 ? Charts.fmtNum(g / 1000, 1) + ' L' : g + ' ml'}</span>
        <div class="mini-bar"><i style="width:${Math.min(100, ml / g * 100)}%;background:var(--water)"></i></div></div>
        <button class="plus" data-act="water" aria-label="Adicionar 250 ml de água" title="+250 ml">${icon('plus')}</button></div>
      <a class="hpill" href="#/saude/movimento"><div class="grow"><b>Movimento</b><span class="tiny muted">${wa.days} de ${a.weeklyDays} dias</span>
        <div class="mini-bar"><i style="width:${Math.min(100, wa.days / a.weeklyDays * 100)}%;background:var(--chart-main)"></i></div></div></a>
    </div>`;
  }

  function sidePanel() {
    const wg = L.weekGoals(), mf = L.monthFocus();
    const goals = mf.goalIds.map(id => S().goals.find(g => g.id === id)).filter(Boolean);
    return `<aside class="side-panel">
      <div class="mini">
        <div class="mini-head"><h3>Metas da semana</h3><span class="tiny muted">${wg.filter(w => w.done).length}/${wg.length}</span></div>
        ${Pages.week.weekGoalsHTML(true)}
      </div>
      <div class="mini">
        <div class="mini-head"><h3>Foco de ${esc(D.monthName(D.month()).split(' ')[0])}</h3><button class="link-btn" data-act="month-focus">${goals.length ? 'ajustar' : 'escolher'}</button></div>
        ${goals.length ? goals.map(g => `<a class="prio-pill" href="#/metas/${g.id}"><span class="dot" style="background:${AREAS[g.area].color}"></span><span class="grow">${esc(g.title)}</span><span class="tiny muted">${L.goalProgress(g)}%</span></a>`).join('')
          : '<p class="small muted" style="margin:0">Até 3 metas para focar neste mês.</p>'}
      </div>
      <div class="mini">
        <div class="mini-head"><h3>Carreira</h3><a class="link-btn" href="#/carreira">abrir</a></div>
        <div class="prio-pill"><span class="grow">Candidaturas na semana</span><b class="small">${C.appsSentInWeek()}/${S().career.weeklyApps}</b></div>
        <div class="prio-pill"><span class="grow">Estudo na semana</span><b class="small">${D.hours(C.studyMinutesInWeek())}</b></div>
        ${(() => { const u = C.upcoming(1)[0]; return u ? `<a class="prio-pill" href="${u.href}"><span class="grow">${esc(u.text)}</span><span class="tiny muted">${esc(D.fmt(u.date))}</span></a>` : ''; })()}
      </div>
      <a class="btn ghost block" href="#/semana">Ver minha semana completa ${icon('chevR')}</a>
    </aside>`;
  }

  window.Pages = window.Pages || {};
  Pages.dashboard = {
    title: 'Início',
    sel: null,
    render(root) {
      const s = S(), sel = Pages.dashboard.sel || D.today();
      const name = s.profile.name ? `, ${esc(s.profile.name)}` : '';
      const Y = L.year(), ys = L.yearStart(), ye = L.yearEnd();
      const yr = D.today() < ys ? `${D.diff(D.today(), ys)} dias para ${Y}` : D.today() <= ye ? `dia ${D.diff(ys, D.today()) + 1} de ${Y}` : `${Y} concluído`;
      const dark = document.documentElement.dataset.theme === 'dark';
      root.innerHTML = `<div class="home">
        <div class="home-top">
          <div style="flex:1;min-width:0"><div class="eyebrow">${esc(D.fmt(D.today(), { weekday: 'short', day: 'numeric', month: 'short' }))} · ${yr}</div><h1>${greeting()}${name}</h1></div>
          <a class="tag" href="#/conquistas" style="text-decoration:none" title="Seu nível">Nv ${G.level().n}</a>
          <a class="icon-btn" href="#/reset" aria-label="Dia difícil? Abrir Reset Day" title="Dia difícil?">${icon('leaf')}</a>
          <button class="icon-btn" data-act="add-win" aria-label="Registrar pequena vitória" title="Registrar pequena vitória">${icon('star')}</button>
          <button class="icon-btn" data-act="theme" aria-label="${dark ? 'Usar modo claro' : 'Usar modo escuro'}" title="${dark ? 'Modo claro' : 'Modo escuro'}">${icon(dark ? 'sun' : 'moon')}</button>
        </div>
        <div class="home-grid">
          <div>${visionHero()}<div style="height:12px"></div>${notices()}${healthPills()}${dayStrip(sel)}${dayList(sel)}</div>
          ${sidePanel()}
        </div>
      </div>`;
      App.hydrateImages(root);

      const openEvent = id => { const e = S().events.find(x => x.id === id); if (e) A.editEvent(e, { on: sel }); };
      root.onclick = e => {
        if (Pages.week.weekGoalClick(e)) return;
        const t = e.target.closest('[data-day],[data-habit],[data-task],[data-edit-task],[data-ev],[data-act],[data-ess],[data-retro]');
        if (!t || t.disabled) return;
        if (t.dataset.ess) return Pages.reset.toggleEss(t.dataset.ess);
        if (t.dataset.retro) { Pages.retro.ym = t.dataset.retro === D.month() ? null : t.dataset.retro; Pages.retro.tab = 'mes'; location.hash = '#/retrospectiva'; return; }
        if (t.dataset.day) { Pages.dashboard.sel = t.dataset.day === D.today() ? null : t.dataset.day; return App.refresh(); }
        if (t.dataset.habit) return A.toggleHabit(t.dataset.habit, sel);
        if (t.dataset.task) return A.toggleTask(t.dataset.task);
        if (t.dataset.editTask) return A.editTask(S().tasks.find(x => x.id === t.dataset.editTask));
        if (t.dataset.ev) return openEvent(t.dataset.ev);
        const act = t.dataset.act;
        if (act === 'water') { H.addWater(250); toast('+250 ml de água', 'ok'); return App.refresh(); }
        if (act === 'add-win') A.addWin();
        else if (act === 'theme') App.setTheme(dark ? 'light' : 'dark');
        else if (act === 'month-focus') Pages.week.monthFocusModal();
        else if (act === 'od-review') Pages.week.overdueModal();
        else if (act === 'dismiss-away') { Store.update(s => { s.gamification.returned = true; }); App.markOpened(); App.refresh(); }
        else if (act === 'show-all') { Pages.dashboard.showAll = !Pages.dashboard.showAll; App.refresh(); }
        else if (act === 'mz') Pages.mandarin.startReview();
      };
      root.onkeydown = e => { const el = e.target.closest('[data-ev]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openEvent(el.dataset.ev); } };
      root.onsubmit = e => {
        if (Pages.week.weekGoalSubmit(e)) return;
        const f = e.target.closest('[data-quick]');
        if (!f) return;
        e.preventDefault();
        const title = f.t.value.trim();
        if (!title) { toast('Escreva a tarefa.', 'error'); return; }
        Store.update(st => st.tasks.push({ id: uid(), title, area: 'pessoal', date: sel, goalId: '', done: false, createdAt: new Date().toISOString() }));
        App.refresh();
        setTimeout(() => { const i = document.querySelector('[data-quick] input'); i && i.focus(); }, 0);
      };
    },
  };
})();
