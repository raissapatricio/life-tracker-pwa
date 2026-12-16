/* Reset Day: para dias difíceis. Reduz o dia a 3 coisas essenciais, reorganiza o que atrasou
   sem cobrança e oferece um modo de baixa energia. Dias de Reset não quebram sequências. */
(function () {
  const { D, esc, icon, toast, uid } = UI;
  const S = () => Store.state;
  const MOODS = ['Cansada(o)', 'Exausta(o)', 'Ansiosa(o)', 'Triste', 'Desmotivada(o)', 'Sobrecarregada(o)', 'Doente', 'Sem saber explicar'];

  const today = () => S().reset.days[D.today()];
  const isActive = () => { const r = today(); return !!(r && r.active); };

  // Sugestões de baixo esforço, com ação direta quando possível.
  function lowEnergy() {
    const out = [];
    L.habitsFor(D.today()).filter(h => h.minimal && !L.habitStatus(h.id, D.today())).forEach(h => out.push({ text: h.minimal, sub: `versão mínima de "${h.title}"`, act: `habitmin:${h.id}` }));
    out.push({ text: 'Beber um copo de água', act: 'water' });
    out.push({ text: 'Dançar uma música', sub: 'conta como dia ativo', act: 'dance' });
    if (M.queue().length) out.push({ text: 'Revisar 5 cartões de mandarim', sub: 'uns 3 minutos', act: 'mandarin' });
    ['Alongar por 5 minutos', 'Caminhar 5 minutos, nem que seja em casa', 'Tomar um banho com calma', 'Arrumar só um cantinho', 'Mandar mensagem para alguém querido', 'Descansar 20 minutos sem culpa', 'Escrever 3 linhas sobre como você está']
      .forEach(t => out.push({ text: t, act: 'did:' + t }));
    return out;
  }

  function essentialsList(r) {
    return r.essentials.map(e => {
      let done = false, title = e.title;
      if (e.kind === 'task') { const t = S().tasks.find(x => x.id === e.id); if (!t) return ''; done = t.done; title = t.title; }
      if (e.kind === 'habit') { const h = S().habits.find(x => x.id === e.id); if (!h) return ''; done = !!L.habitStatus(h.id, D.today()); title = h.minimal || h.title; }
      return `<div class="t-row ${done ? 'done' : ''}"><button class="check ${done ? 'on' : ''}" data-ess="${e.kind}:${e.id}" aria-label="Concluir ${esc(title)}">${icon('check')}</button><div class="grow"><div class="t-title">${esc(title)}</div>${e.kind === 'habit' ? '<div class="t-sub">versão mínima vale</div>' : ''}</div></div>`;
    }).join('');
  }

  function activeView(r) {
    return `<div class="grid g-3">
      <section class="card tinted span-2">
        <div class="eyebrow">Modo leve · hoje</div>
        <h2 style="margin:4px 0 6px">Só isto importa hoje</h2>
        <p class="small muted" style="margin:0 0 8px">Se fizer uma dessas coisas, já valeu. Se não fizer nenhuma, também está tudo bem: descansar faz parte.</p>
        ${essentialsList(r) || '<p class="small muted">Você não escolheu essenciais. Hoje o essencial é se cuidar.</p>'}
        ${r.reflection ? `<p class="small quote-text" style="margin-top:12px">“${esc(r.reflection)}”</p>` : ''}
        ${r.kind ? `<p class="small" style="margin-top:4px"><b>Gentileza do dia:</b> ${esc(r.kind)}</p>` : ''}
      </section>
      <section class="card">
        <div class="card-head"><h3>Como você está</h3></div>
        <div class="row wrap" style="gap:6px">${(r.mood || []).map(m => `<span class="tag">${esc(m)}</span>`).join('') || '<span class="small muted">—</span>'}</div>
        ${r.energy ? `<div class="kv" style="margin-top:8px"><span>Energia</span><b>${r.energy}/5</b></div>` : ''}
        ${r.note ? `<p class="small muted" style="margin-top:8px">${esc(r.note)}</p>` : ''}
        <button class="btn ghost sm" data-end style="margin-top:12px">Voltar à rotina normal</button>
      </section>
      <section class="card" style="grid-column:1/-1">
        <div class="card-head"><div><h3>Pouca energia? Escolha uma</h3><div class="tiny muted">Coisas pequenas que ainda contam.</div></div></div>
        <div class="grid g-2" style="gap:0 18px">${lowEnergy().map(x => `<div class="act-card"><div class="grow"><div class="small" style="font-weight:500">${esc(x.text)}</div>${x.sub ? `<div class="tiny muted">${esc(x.sub)}</div>` : ''}</div><button class="btn soft sm" data-low="${esc(x.act)}">${x.act === 'mandarin' ? 'Começar' : 'Fiz'}</button></div>`).join('')}</div>
      </section>
    </div>`;
  }

  function formView() {
    const k = D.today();
    const tasks = L.tasksOn(k).filter(t => !t.done), habits = L.habitsFor(k).filter(h => !L.habitStatus(h.id, k)), od = L.overdueTasks();
    return `<section class="card tinted" style="margin-bottom:14px">
        <h2>Dia difícil? Vamos simplificar.</h2>
        <p class="small muted" style="margin:6px 0 0">Constância não é perfeição. Hoje você escolhe só o essencial, e nada do que ficar para trás precisa ser compensado depois. Seus hábitos não perdem a sequência por causa de hoje.</p>
      </section>
      <form novalidate data-reset-form>
        <section class="card" style="margin-bottom:12px">
          <h3>1. Como você está?</h3>
          <div class="chip-select" style="margin-top:10px">${MOODS.map(m => `<label><input type="checkbox" name="mood" value="${esc(m)}"><span>${esc(m)}</span></label>`).join('')}</div>
          <div class="field" style="margin-top:14px"><label>Energia agora</label><div class="chip-select">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="energy" value="${n}"><span>${n}</span></label>`).join('')}</div><span class="hint">1 = quase nenhuma · 5 = bastante</span></div>
          <div class="field"><label for="rs_note">Quer contar mais? (opcional)</label><textarea class="input" id="rs_note" name="note" maxlength="1000" style="min-height:64px"></textarea></div>
        </section>
        <section class="card" style="margin-bottom:12px">
          <h3>2. Escolha até 3 essenciais</h3>
          <p class="small muted" style="margin:4px 0 10px">O resto pode esperar.</p>
          ${tasks.map(t => `<label class="row" style="padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer"><input type="checkbox" name="ess" value="task:${t.id}" style="accent-color:var(--wine);width:18px;height:18px"><span class="small" style="flex:1">${esc(t.title)}</span><span class="tag">tarefa</span></label>`).join('')}
          ${habits.map(h => `<label class="row" style="padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer"><input type="checkbox" name="ess" value="habit:${h.id}" style="accent-color:var(--wine);width:18px;height:18px"><span class="small" style="flex:1">${esc(h.minimal || h.title)}${h.minimal ? ` <span class="tiny muted">(mínimo de "${esc(h.title)}")</span>` : ''}</span><span class="tag">hábito</span></label>`).join('')}
          <div class="field" style="margin-top:10px"><label for="rs_custom">Outra coisa essencial (opcional)</label><input class="input" id="rs_custom" name="custom" maxlength="120" placeholder="Ex.: comer uma refeição de verdade"></div>
          <span class="err small" data-ess-err style="color:var(--err)"></span>
        </section>
        <section class="card" style="margin-bottom:12px">
          <h3>3. O que ficou para trás</h3>
          ${od.length ? `<p class="small muted" style="margin:4px 0 8px">${od.length} ${od.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}.</p>
            <div class="chip-select">${[['tomorrow', 'Mover para amanhã'], ['inbox', 'Guardar sem data'], ['keep', 'Deixar como está']].map(([v, l], i) => `<label><input type="radio" name="overdue" value="${v}" ${i === 1 ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>` : '<p class="small muted" style="margin:4px 0 8px">Nenhuma tarefa atrasada.</p>'}
          ${tasks.length ? `<label class="row small" style="margin-top:12px;cursor:pointer"><input type="checkbox" name="moveRest" checked style="accent-color:var(--wine);width:18px;height:18px"> Mover para amanhã as tarefas de hoje que não escolhi</label>` : ''}
        </section>
        <section class="card" style="margin-bottom:12px">
          <h3>4. Um minuto para você</h3>
          <div class="field" style="margin-top:10px"><label for="rs_need">Do que você precisa hoje?</label><input class="input" id="rs_need" name="reflection" maxlength="300" placeholder="Ex.: dormir cedo, ir com calma, pedir ajuda"></div>
          <div class="field"><label for="rs_kind">Uma coisa gentil que você pode fazer por si</label><input class="input" id="rs_kind" name="kind" maxlength="200" placeholder="Ex.: assistir algo leve sem culpa"></div>
        </section>
        <button class="btn block" type="submit">Ativar modo leve para hoje</button>
      </form>`;
  }

  function history() {
    const days = Object.entries(S().reset.days).sort((a, b) => b[0].localeCompare(a[0])).filter(([k]) => k !== D.today()).slice(0, 6);
    if (!days.length) return '';
    return `<section class="card" style="margin-top:14px"><div class="card-head"><div><h3>Dias de Reset anteriores</h3><div class="tiny muted">E você seguiu em frente depois de cada um deles.</div></div></div>
      ${days.map(([k, r]) => `<div class="kv"><span>${esc(D.fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }))}</span><span class="small muted">${esc((r.mood || []).join(', ') || '—')}</span></div>`).join('')}</section>`;
  }

  window.Pages = window.Pages || {};
  Pages.reset = {
    title: 'Reset Day',
    isActive, today, essentialsList,
    toggleEss(v) {
      const [kind, id] = v.split(':');
      if (kind === 'task') return A.toggleTask(id);
      Store.update(s => { const day = s.habitLog[D.today()] || (s.habitLog[D.today()] = {}); if (day[id]) delete day[id]; else day[id] = S().habits.find(h => h.id === id).minimal ? 'min' : 'done'; });
      App.refresh();
    },
    render(root) {
      const r = today();
      root.innerHTML = `<div class="page-head"><div><div class="eyebrow">Recomeçar sem compensar</div><h1>Reset Day</h1></div></div>
        ${r && r.active ? activeView(r) : formView()}${history()}`;

      root.onsubmit = e => {
        const f = e.target.closest('[data-reset-form]'); if (!f) return;
        e.preventDefault();
        const ess = [...f.querySelectorAll('[name=ess]:checked')].map(i => i.value);
        const custom = f.custom.value.trim();
        if (ess.length + (custom ? 1 : 0) > 3) { f.querySelector('[data-ess-err]').textContent = 'No máximo 3. Escolher menos é o ponto.'; f.querySelector('[data-ess-err]').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        const k = D.today(), od = f.querySelector('[name=overdue]:checked'), moveRest = f.moveRest && f.moveRest.checked;
        Store.update(s => {
          const essentials = ess.map(v => { const [kind, id] = v.split(':'); const src = kind === 'task' ? s.tasks.find(t => t.id === id) : s.habits.find(h => h.id === id); return { kind, id, title: src ? src.title : '' }; });
          if (custom) { const id = uid(); s.tasks.push({ id, title: custom, area: 'pessoal', date: k, goalId: '', done: false, createdAt: new Date().toISOString() }); essentials.push({ kind: 'task', id, title: custom }); }
          const chosen = new Set(essentials.filter(e => e.kind === 'task').map(e => e.id));
          if (od && od.value !== 'keep') s.tasks.forEach(t => { if (!t.done && t.date && t.date < k) t.date = od.value === 'tomorrow' ? D.add(k, 1) : ''; });
          if (moveRest) s.tasks.forEach(t => { if (!t.done && t.date === k && !chosen.has(t.id)) t.date = D.add(k, 1); });
          s.reset.days[k] = { active: true, mood: [...f.querySelectorAll('[name=mood]:checked')].map(i => i.value), energy: Number((f.querySelector('[name=energy]:checked') || {}).value) || null, note: f.note.value.trim(), essentials, reflection: f.reflection.value.trim(), kind: f.kind.value.trim(), createdAt: new Date().toISOString() };
        });
        toast('Modo leve ativado. Hoje, o pouco é muito.', 'ok'); window.scrollTo(0, 0); App.refresh();
      };

      root.onclick = e => {
        const t = e.target.closest('button'); if (!t) return;
        const ds = t.dataset;
        if (ds.ess) return Pages.reset.toggleEss(ds.ess);
        if (t.hasAttribute('data-end')) { Store.update(s => { s.reset.days[D.today()].active = false; }); toast('De volta à rotina, no seu ritmo.', 'ok'); location.hash = '#/'; return; }
        if (ds.low) {
          const a = ds.low;
          if (a === 'water') { H.addWater(250); toast('+250 ml. Um cuidado de cada vez.', 'ok'); return App.refresh(); }
          if (a === 'dance') { Store.update(s => s.activity.log.push({ id: uid(), type: 'danca', title: 'Dançar uma música', minutes: 4, date: D.today(), feeling: 'leve' })); toast('Uma música já é movimento. Registrado.', 'ok'); return App.refresh(); }
          if (a === 'mandarin') return Pages.mandarin.startReview(5);
          if (a.startsWith('habitmin:')) { const id = a.split(':')[1]; Store.update(s => { (s.habitLog[D.today()] = s.habitLog[D.today()] || {})[id] = 'min'; }); toast('Versão mínima feita. Conta para a sequência.', 'ok'); return App.refresh(); }
          if (a.startsWith('did:')) { Store.update(s => s.wins.push({ id: uid(), date: D.today(), area: 'pessoal', text: 'Num dia difícil, consegui: ' + a.slice(4).toLowerCase() })); toast('Registrado nas suas vitórias. Isso conta.', 'ok'); return App.refresh(); }
        }
      };
    },
  };
})();
