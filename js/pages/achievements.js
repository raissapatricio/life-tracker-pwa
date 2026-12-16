/* Conquistas: nível, XP, medalhas por categoria e histórico de dias ativos. */
(function () {
  const { D, esc, icon, bar } = UI;
  const S = () => Store.state;
  const CAT_ICON = { saude: 'heart', estudos: 'list', carreira: 'briefcase', financas: 'star', pessoal: 'sparkle' };

  function heatmap(weeks = 18) {
    const act = G.activeDays(), resets = S().reset.days, today = D.today();
    const start = D.add(D.monday(), -7 * (weeks - 1));
    let cols = '';
    for (let w = 0; w < weeks; w++) {
      let cells = '';
      for (let d = 0; d < 7; d++) {
        const k = D.add(start, w * 7 + d);
        const on = act.has(k), fut = k > today;
        const bg = fut ? 'transparent' : resets[k] ? 'var(--rose)' : on ? 'var(--chart-main)' : 'var(--cream-2)';
        cells += `<i title="${esc(D.fmt(k, { day: 'numeric', month: 'short' }))}${resets[k] ? ' · Reset Day' : on ? ' · ativo' : ''}" style="display:block;aspect-ratio:1;border-radius:3px;background:${bg}"></i>`;
      }
      cols += `<div style="display:grid;grid-template-rows:repeat(7,1fr);gap:3px">${cells}</div>`;
    }
    const last30 = [...Array(30)].map((_, i) => D.add(today, -i)).filter(k => act.has(k)).length;
    return `<div style="display:grid;grid-template-columns:repeat(${weeks},1fr);gap:3px">${cols}</div>
      <div class="row wrap tiny muted" style="gap:14px;margin-top:10px"><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--chart-main)"></i> dia com algum registro</span><span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(--rose)"></i> Reset Day</span><span class="spacer"></span><b style="color:var(--ink)">${last30} de 30 dias</b> ativos</div>`;
  }

  window.Pages = window.Pages || {};
  Pages.achievements = {
    title: 'Conquistas',
    render(root) {
      G.check();
      const lv = G.level(), un = S().gamification.unlocked;
      const total = G.ACH.length, got = G.ACH.filter(a => un[a.id]).length;
      const recent = G.ACH.filter(a => un[a.id]).sort((a, b) => un[b.id].localeCompare(un[a.id])).slice(0, 4);
      root.innerHTML = `
        <div class="page-head"><div><div class="eyebrow">Progresso que fica</div><h1>Conquistas</h1></div></div>
        <div class="grid g-3">
          <section class="card dark span-2">
            <div class="row wrap" style="gap:18px">
              <div style="flex:1;min-width:200px"><div class="eyebrow">Nível ${lv.n}</div><div style="font-size:2rem;font-weight:700;letter-spacing:-.03em;margin:2px 0 10px">${esc(lv.name)}</div>
                <div class="bar" style="background:rgba(255,255,255,.18)"><i style="width:${lv.pct}%;background:#fbeee9"></i></div>
                <div class="row tiny" style="margin-top:6px;opacity:.85"><span>${lv.xp} XP</span><span class="spacer"></span><span>faltam ${lv.to - lv.xp} para o nível ${lv.n + 1}</span></div></div>
              <div style="text-align:center"><div style="font-size:2.2rem;font-weight:700">${got}<span style="font-size:1rem;opacity:.7">/${total}</span></div><div class="tiny" style="opacity:.8">conquistas</div></div>
            </div>
            <p class="tiny" style="margin:14px 0 0;opacity:.85">XP vem de tudo o que você registra: hábitos (inclusive a versão mínima), tarefas, movimento, estudo, candidaturas, vitórias, Reset Days e revisões. Ele nunca diminui: um dia parado não tira nada do que você construiu.</p>
          </section>
          <section class="card">
            <div class="card-head"><h3>Recentes</h3></div>
            ${recent.length ? recent.map(a => `<div class="act-card"><span style="color:var(--rose-deep);display:grid">${icon(CAT_ICON[a.cat]).replace('<svg', '<svg width="20" height="20"')}</span><div class="grow"><b class="small">${esc(a.title)}</b><div class="tiny muted">${esc(D.fmt(un[a.id], { day: 'numeric', month: 'short' }))}</div></div></div>`).join('') : '<p class="small muted">A primeira está mais perto do que parece: registre uma vitória ou um copo de água.</p>'}
          </section>
          <section class="card" style="grid-column:1/-1">
            <div class="card-head"><div><h3>Consistência</h3><div class="tiny muted">últimas 18 semanas · cada quadrado é um dia</div></div></div>
            ${heatmap()}
          </section>
        </div>
        ${Object.entries(G.CATS).map(([cat, label]) => { const list = G.ACH.filter(a => a.cat === cat), n = list.filter(a => un[a.id]).length; return `
          <div class="row" style="margin:22px 0 10px"><span style="color:var(--rose-deep);display:grid">${icon(CAT_ICON[cat]).replace('<svg', '<svg width="20" height="20"')}</span><h2 style="flex:1">${label}</h2><span class="small muted">${n}/${list.length}</span></div>
          <div style="margin-bottom:10px">${bar(n / list.length * 100)}</div>
          <div class="grid g-4">${list.map(a => `<section class="card" style="padding:14px;${un[a.id] ? '' : 'opacity:.55;box-shadow:none;border-style:dashed'}">
            <div class="row"><span style="color:${un[a.id] ? 'var(--rose-deep)' : 'var(--muted)'};display:grid">${icon(un[a.id] ? 'star' : 'clock').replace('<svg', '<svg width="18" height="18"')}</span><b class="small" style="flex:1">${esc(a.title)}</b></div>
            <div class="tiny muted" style="margin-top:4px">${esc(a.desc)}</div>
            ${un[a.id] ? `<div class="tiny" style="margin-top:6px;color:var(--rose-deep);font-weight:600">${esc(D.fmt(un[a.id], { day: 'numeric', month: 'short', year: 'numeric' }))}</div>` : ''}
          </section>`).join('')}</div>`; }).join('')}`;
    },
  };
})();
