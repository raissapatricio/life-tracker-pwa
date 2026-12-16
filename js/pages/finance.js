/* Finanças: renda e despesas do mês, saldo mensal, metas e reserva de emergência.
   Ferramenta de organização; não faz recomendação de investimento. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, bar } = UI;
  const S = () => Store.state;
  const F = () => S().finance;
  const money = v => C.money(v);

  function txModal(tx, preset = {}) {
    const isNew = !tx, t = tx || {};
    const type = t.type || preset.type || 'out';
    formModal({
      title: isNew ? (type === 'in' ? 'Nova entrada' : 'Nova despesa') : 'Editar lançamento',
      values: { type, date: D.today(), category: type === 'in' ? 'Salário' : 'Alimentação', ...preset, ...t },
      fields: [
        { name: 'type', label: 'Tipo', type: 'chips', options: [{ value: 'out', label: 'Despesa' }, { value: 'in', label: 'Entrada' }] },
        { name: 'amount', label: 'Valor (R$)', type: 'number', min: 0.01, max: 1000000, step: 0.01, required: true, half: true },
        { name: 'date', label: 'Data', type: 'date', required: true, half: true },
        { name: 'category', label: 'Categoria', type: 'select', options: [...new Set([...C.CAT_OUT, ...C.CAT_IN])].map(c => ({ value: c, label: c })), hint: 'Despesas: moradia, alimentação, transporte… Entradas: salário, trabalho extra…' },
        { name: 'desc', label: 'Descrição (opcional)', max: 100 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.finance.tx = s.finance.tx.filter(x => x.id !== t.id); }); App.refresh(); },
      onSubmit(v) { Store.update(s => { if (isNew) s.finance.tx.push({ id: uid(), ...v }); else Object.assign(s.finance.tx.find(x => x.id === t.id), v); }); toast('Lançamento salvo.', 'ok'); App.refresh(); },
    });
  }

  function goalModal(goal, preset = {}) {
    const isNew = !goal, g = goal || {};
    const avg = C.avgMonthlyExpense();
    formModal({
      title: isNew ? 'Nova meta financeira' : 'Editar meta',
      intro: preset.reserve || g.reserve ? `Reserva de emergência é o dinheiro para imprevistos (perda de renda, saúde, conserto). Uma referência comum é juntar de 3 a 6 meses das suas despesas.${avg ? ` Pelos seus lançamentos, você gasta em média ${money(avg)} por mês: 3 meses seriam ${money(avg * 3)}.` : ' Registre suas despesas por um mês para calcular a sua.'} Comece por 1 mês: já faz diferença.` : '',
      values: { ...preset, ...g },
      fields: [
        { name: 'name', label: 'Objetivo', required: true, max: 80, placeholder: 'Ex.: Notebook novo, curso, viagem' },
        { name: 'target', label: 'Valor da meta (R$)', type: 'number', min: 1, max: 10000000, step: 1, required: true, half: true },
        { name: 'deadline', label: 'Até quando (opcional)', type: 'date', half: true },
        { name: 'reserve', label: 'Esta é minha reserva de emergência', type: 'checkbox' },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.finance.goals = s.finance.goals.filter(x => x.id !== g.id); }); App.refresh(); },
      onSubmit(v) {
        Store.update(s => {
          if (v.reserve) s.finance.goals.forEach(x => { if (x.id !== g.id) x.reserve = false; });
          if (isNew) s.finance.goals.push({ id: uid(), deposits: [], ...v }); else Object.assign(s.finance.goals.find(x => x.id === g.id), v);
        });
        toast('Meta salva.', 'ok'); App.refresh();
      },
    });
  }

  function depositModal(g) {
    formModal({
      title: 'Movimentar: ' + g.name,
      values: { kind: 'add', date: D.today() },
      fields: [
        { name: 'kind', label: 'Tipo', type: 'chips', options: [{ value: 'add', label: 'Guardei' }, { value: 'take', label: 'Precisei usar' }] },
        { name: 'amount', label: 'Valor (R$)', type: 'number', min: 0.01, max: 10000000, step: 0.01, required: true, half: true },
        { name: 'date', label: 'Data', type: 'date', required: true, half: true },
      ],
      onSubmit(v) {
        const amount = v.kind === 'take' ? -v.amount : v.amount;
        const before = C.goalSaved(g);
        Store.update(s => {
          const x = s.finance.goals.find(y => y.id === g.id);
          x.deposits.push({ id: uid(), date: v.date, amount });
          if (before < x.target && before + amount >= x.target) s.wins.push({ id: uid(), date: D.today(), area: 'financas', text: `Atingi a meta "${x.name}"` });
        });
        toast(v.kind === 'take' ? 'Registrado. É para isso que a reserva existe.' : before + amount >= g.target ? 'Meta atingida! Registrei nas suas vitórias.' : 'Valor guardado. Cada real conta.', 'ok');
        App.refresh();
      },
    });
  }

  function incomeModal() {
    formModal({
      title: 'Renda atual e desejada',
      values: { income: F().income, desired: F().desired },
      fields: [
        { name: 'income', label: 'Renda mensal atual (R$)', type: 'number', min: 0, max: 1000000, step: 1, half: true },
        { name: 'desired', label: 'Renda desejada (R$)', type: 'number', min: 0, max: 1000000, step: 1, half: true, hint: 'Pesquise salários nas vagas que você salva para chegar num valor realista.' },
      ],
      onSubmit(v) { Store.update(s => { s.finance.income = v.income; s.finance.desired = v.desired; }); App.refresh(); },
    });
  }

  window.Pages = window.Pages || {};
  Pages.finance = {
    ym: null,
    txModal,
    render(root) {
      const ym = Pages.finance.ym || D.month(), sum = C.monthSummary(ym), f = F();
      const tx = C.txIn(ym).sort((a, b) => b.date.localeCompare(a.date));
      const cats = Object.entries(sum.byCat).sort((a, b) => b[1] - a[1]);
      const months = C.lastMonths(6);
      const reserve = f.goals.find(g => g.reserve), others = f.goals.filter(g => !g.reserve);
      const gap = f.income !== '' && f.desired !== '' && Number(f.desired) > Number(f.income) ? Number(f.desired) - Number(f.income) : null;
      const goalCard = g => { const saved = C.goalSaved(g), pct = Math.min(100, saved / g.target * 100); return `<div class="act-card"><div class="grow">
        <div class="row"><b class="small" style="flex:1">${esc(g.name)}</b><button class="icon-btn" data-edit-goal="${g.id}" aria-label="Editar meta">${icon('edit')}</button></div>
        <div style="margin:4px 0 6px">${bar(pct)}</div>
        <div class="row tiny muted"><span>${money(saved)} de ${money(g.target)}</span><span class="spacer"></span>${g.deadline ? `<span>até ${esc(D.fmt(g.deadline, { month: 'short', year: 'numeric' }))}</span>` : ''}</div>
        <button class="btn soft sm" data-deposit="${g.id}" style="margin-top:8px">Movimentar</button></div></div>`; };

      root.innerHTML = `
        <div class="row" style="margin-bottom:12px">
          <button class="icon-btn" data-ym="-1" aria-label="Mês anterior">${icon('chevL')}</button>
          <b style="flex:1;text-align:center">${esc(D.monthName(ym))}</b>
          ${ym !== D.month() ? `<button class="btn ghost sm" data-ym="0">Hoje</button>` : ''}
          <button class="icon-btn" data-ym="1" aria-label="Próximo mês">${icon('chevR')}</button>
        </div>
        <div class="grid g-3">
          <section class="card">
            <div class="card-head"><h3>Resumo do mês</h3></div>
            <div class="kv"><span>Entradas</span><b>${money(sum.inc)}</b></div>
            <div class="kv"><span>Saídas</span><b>${money(sum.out)}</b></div>
            <div class="kv"><span>Saldo</span><b>${sum.net < 0 ? '−' : ''}${money(Math.abs(sum.net))}</b></div>
            ${sum.savedPct !== null ? `<p class="small muted" style="margin-top:8px">${sum.savedPct > 0 ? `Sobrou ${sum.savedPct}% da renda do mês.` : sum.savedPct === 0 ? 'Entradas e saídas empataram.' : 'As saídas passaram as entradas. Vale olhar as categorias, sem culpa.'}</p>` : '<p class="small muted" style="margin-top:8px">Registre entradas e despesas para ver o resumo.</p>'}
            <div class="row wrap" style="gap:6px;margin-top:10px"><button class="btn sm" data-tx="out">${icon('plus')}Despesa</button><button class="btn soft sm" data-tx="in">${icon('plus')}Entrada</button></div>
          </section>
          <section class="card span-2">
            <div class="card-head"><div><h3>Saldo por mês</h3><div class="tiny muted">entradas menos saídas, últimos 6 meses</div></div></div>
            <div class="chart-wrap" data-chart="net"></div>
          </section>
          <section class="card">
            <div class="card-head"><h3>Para onde foi</h3></div>
            ${cats.length ? cats.map(([c, v]) => `<div class="area-row" style="grid-template-columns:96px 1fr 84px"><span class="small">${esc(c)}</span>${bar(v / sum.out * 100)}<span class="small muted" style="text-align:right">${money(v)}</span></div>`).join('') : '<p class="small muted">Sem despesas neste mês.</p>'}
          </section>
          <section class="card span-2">
            <div class="card-head"><h3>Lançamentos</h3><span class="small muted">${tx.length}</span></div>
            ${tx.length ? `<div style="max-height:340px;overflow-y:auto">${tx.map(t => `<div class="list-item" data-edit-tx="${t.id}" style="cursor:pointer"><div class="grow"><div class="title small">${esc(t.desc || t.category)}</div><div class="tiny muted">${esc(D.fmt(t.date))} · ${esc(t.category)}</div></div><b class="small">${t.type === 'in' ? '+' : '−'}${money(t.amount)}</b></div>`).join('')}</div>` : empty('Nenhum lançamento neste mês', 'Anotar os gastos por um mês já mostra muita coisa.')}
          </section>
          <section class="card">
            <div class="card-head"><h3>Renda</h3><button class="link-btn" data-income>editar</button></div>
            <div class="kv"><span>Atual</span><b>${f.income !== '' ? money(f.income) : '—'}</b></div>
            <div class="kv"><span>Desejada</span><b>${f.desired !== '' ? money(f.desired) : '—'}</b></div>
            ${gap ? `<p class="small muted" style="margin-top:8px">Diferença de ${money(gap)} por mês. As áreas Vagas, Estudos e Portfólio são o caminho para fechar essa distância.</p>` : ''}
          </section>
          <section class="card span-2">
            <div class="card-head"><h3>Metas e reserva</h3><button class="btn ghost sm" data-new-goal>${icon('plus')}Meta</button></div>
            ${reserve ? `<div class="eyebrow">Reserva de emergência</div>${goalCard(reserve)}` : `<div class="info-box row wrap" style="margin-bottom:10px"><div style="flex:1;min-width:200px">Ainda sem reserva de emergência. Ela traz a estabilidade que você quer, até para poder mudar de emprego com calma.</div><button class="btn sm" data-new-reserve>Criar reserva</button></div>`}
            ${others.length ? `<div class="eyebrow" style="margin-top:10px">Outras metas</div>${others.map(goalCard).join('')}` : ''}
            <p class="tiny muted" style="margin-top:8px">O app organiza seu dinheiro, mas não recomenda investimentos. Para isso, procure fontes oficiais de educação financeira.</p>
          </section>
        </div>`;

      Charts.bars(root.querySelector('[data-chart="net"]'), {
        bars: months.map(m => ({ label: D.monthName(m.ym).slice(0, 3), value: Math.round(m.net), tip: `${D.monthName(m.ym)}: saldo ${m.net < 0 ? '−' : ''}${money(Math.abs(m.net))}`, muted: m.ym === D.month() })),
        unit: '', height: 170, aria: 'Saldo mensal',
      });

      root.onclick = e => {
        const t = e.target.closest('button, [data-edit-tx]'); if (!t) return;
        const ds = t.dataset;
        if (ds.ym) { const n = Number(ds.ym); if (n === 0) Pages.finance.ym = null; else { const [y, m] = ym.split('-').map(Number); Pages.finance.ym = D.key(new Date(y, m - 1 + n, 1)).slice(0, 7); } return App.refresh(); }
        if (ds.tx) return txModal(null, { type: ds.tx, date: ym === D.month() ? D.today() : `${ym}-01` });
        if (ds.editTx) return txModal(F().tx.find(x => x.id === ds.editTx));
        if (t.hasAttribute('data-income')) return incomeModal();
        if (t.hasAttribute('data-new-goal')) return goalModal();
        if (t.hasAttribute('data-new-reserve')) { const avg = C.avgMonthlyExpense(); return goalModal(null, { name: 'Reserva de emergência', reserve: true, target: avg ? Math.round(avg * 3) : '' }); }
        if (ds.editGoal) return goalModal(F().goals.find(g => g.id === ds.editGoal));
        if (ds.deposit) return depositModal(F().goals.find(g => g.id === ds.deposit));
      };
    },
  };
})();
