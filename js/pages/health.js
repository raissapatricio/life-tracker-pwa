/* Hub de Saúde: visão do dia (água, alimentação, movimento, corpo) e navegação entre as áreas. */
(function () {
  const { D, esc, icon, formModal, toast } = UI;
  const S = () => Store.state;
  const SUBS = [['', 'Hoje'], ['alimentacao', 'Alimentação'], ['corpo', 'Corpo'], ['movimento', 'Movimento']];
  const fmtL = ml => ml >= 1000 ? Charts.fmtNum(ml / 1000, 2) + ' L' : ml + ' ml';

  function waterGoalModal() {
    formModal({
      title: 'Meta de água',
      intro: 'A necessidade varia com o peso, o calor e a atividade. Comece com uma meta confortável e aumente aos poucos. Se tiver alguma condição de saúde, confirme com um profissional.',
      values: { goal: S().water.goal },
      fields: [{ name: 'goal', label: 'Meta diária (ml)', type: 'number', min: 500, max: 6000, step: 50, required: true }],
      onSubmit(v) { Store.update(s => { s.water.goal = v.goal; }); App.refresh(); },
    });
  }

  function waterCard() {
    const ml = H.waterOn(), goal = S().water.goal, pct = Math.min(100, ml / goal * 100);
    return `<section class="card">
      <div class="card-head"><h3>Água hoje</h3><button class="link-btn tiny" data-water-goal>meta: ${fmtL(goal)}</button></div>
      <div class="big-num">${fmtL(ml)}<small>${ml >= goal ? 'meta batida' : 'de ' + fmtL(goal)}</small></div>
      <div class="water-glass"><i style="width:${pct}%"></i></div>
      <div class="water-btns">${[200, 300, 500].map(v => `<button class="btn sm" data-water="${v}">+${v} ml</button>`).join('')}${ml ? `<button class="btn sm" data-water-undo aria-label="Desfazer último registro">Desfazer</button>` : ''}</div>
      <div class="chart-wrap" data-chart="water" style="margin-top:14px"></div>
    </section>`;
  }

  function todayView() {
    const items = H.foodOn(D.today()), t = H.totals(items), wa = H.weekActivity(), a = S().activity;
    const cur = H.latest(), p = H.pace(), b = S().body;
    const paceTxt = { ok: 'ritmo sustentável', fast: 'ritmo acima do recomendado', stable: 'peso estável', gain: 'leve alta recente', none: '' }[p.level];
    return `<div class="grid g-3">
      ${waterCard()}
      <section class="card">
        <div class="card-head"><h3>Alimentação</h3><a class="link-btn" href="#/saude/alimentacao">diário</a></div>
        <div class="big-num">${items.length}<small>${items.length === 1 ? 'item hoje' : 'itens hoje'}</small></div>
        ${t.known ? `<p class="small muted" style="margin-top:6px">${Math.round(t.kcal)} kcal registradas${t.unknown ? ` (${t.unknown} sem valor)` : ''}</p>` : ''}
        <div class="list" style="margin-top:8px">${H.MEALS.map(m => { const n = items.filter(i => i.meal === m.id).length; return `<div class="kv"><span>${m.label}</span><span class="${n ? '' : 'muted'}">${n ? n + (n === 1 ? ' item' : ' itens') : '—'}</span></div>`; }).join('')}</div>
        <a class="btn soft sm" href="#/saude/alimentacao" style="margin-top:10px">${icon('plus')}Registrar refeição</a>
      </section>
      <section class="card">
        <div class="card-head"><h3>Movimento</h3><a class="link-btn" href="#/saude/movimento">ver</a></div>
        <div class="big-num">${wa.days}<small>de ${a.weeklyDays} dias na semana</small></div>
        <div class="water-glass"><i style="width:${Math.min(100, wa.days / a.weeklyDays * 100)}%;background:var(--chart-main)"></i></div>
        <p class="small muted">${wa.minutes} min nesta semana${H.actsOn(D.today()).length ? ' · hoje já teve movimento' : ''}</p>
        <button class="btn soft sm" data-move-log>${icon('plus')}Registrar atividade</button>
      </section>
      <section class="card span-2">
        <div class="card-head"><h3>Corpo</h3><a class="link-btn" href="#/saude/corpo">evolução</a></div>
        ${b.setup ? `<div class="row wrap" style="gap:24px">
            <div><div class="big-num">${cur ? Charts.fmtNum(cur.kg, 1) : '—'}<small>kg</small></div><div class="tiny muted">${cur ? 'último registro: ' + esc(D.fmt(cur.date)) : ''}</div></div>
            <div><div class="big-num">${cur ? Charts.fmtNum(Math.max(0, H.startWeight() - cur.kg), 1) : '0'}<small>kg a menos</small></div><div class="tiny muted">desde o início${paceTxt ? ' · ' + paceTxt : ''}</div></div>
          </div>
          <div class="row wrap" style="margin-top:12px"><button class="btn soft sm" data-weight>${icon('plus')}Registrar peso</button>${cur && D.diff(cur.date, D.today()) >= 7 ? '<span class="tiny muted">Já faz uma semana do último registro.</span>' : ''}</div>`
          : `<p class="small muted">Registre seu ponto de partida para acompanhar a evolução num ritmo seguro.</p><a class="btn sm" href="#/saude/corpo">Começar</a>`}
      </section>
      <section class="card">
        <div class="card-head"><h3>Lembrete gentil</h3></div>
        <p class="small muted">Saúde é energia, sono, disposição e constância, não só o número da balança. Um dia fora do plano não desfaz nada: o que conta é a média das semanas.</p>
      </section>
    </div>`;
  }

  window.Pages = window.Pages || {};
  Pages.health = {
    title: 'Saúde',
    waterGoalModal,
    render(root, sub) {
      sub = sub || '';
      if (!SUBS.some(([v]) => v === sub)) sub = '';
      root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Glow up, no seu ritmo</div><h1>Saúde</h1></div></div>
        <nav class="subnav" aria-label="Áreas de saúde">${SUBS.map(([v, l]) => `<a href="#/saude${v ? '/' + v : ''}" class="${sub === v ? 'active' : ''}" ${sub === v ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
        <div data-sub></div>`;
      const box = root.querySelector('[data-sub]');
      if (sub === 'alimentacao') { Pages.food.render(box); return hoist(root, box); }
      if (sub === 'corpo') { Pages.body.render(box); return hoist(root, box); }
      if (sub === 'movimento') { Pages.move.render(box); return hoist(root, box); }

      box.innerHTML = todayView();
      const days = D.weekDays(D.today());
      Charts.bars(box.querySelector('[data-chart="water"]'), {
        bars: days.map(d => ({ label: D.wd[D.weekday(d)].slice(0, 3), value: H.waterOn(d), tip: `${fmtL(H.waterOn(d))} · ${D.fmt(d)}`, muted: d > D.today() })),
        ref: { y: S().water.goal, label: 'meta' }, height: 130, unit: ' ml', aria: 'Água por dia nesta semana',
      });
      root.onclick = e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.water) { H.addWater(Number(t.dataset.water)); const ml = H.waterOn(); if (ml >= S().water.goal && ml - Number(t.dataset.water) < S().water.goal) toast('Meta de água batida hoje!', 'ok'); return App.refresh(); }
        if (t.hasAttribute('data-water-undo')) { H.undoWater(); return App.refresh(); }
        if (t.hasAttribute('data-water-goal')) return waterGoalModal();
        if (t.hasAttribute('data-move-log')) return Pages.move.logModal();
        if (t.hasAttribute('data-weight')) return Pages.body.weightModal();
      };
    },
  };

  // As sub-telas definem handlers no próprio contêiner; aqui só garantimos que o contêiner externo não interfira.
  function hoist(root) { root.onclick = null; root.onsubmit = null; }
})();
