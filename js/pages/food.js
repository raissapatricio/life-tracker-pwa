/* Alimentação: diário por refeição, catálogo próprio, favoritas, plano da semana, lista de compras e ideias.
   O app não traz tabela nutricional embutida: valores vêm do rótulo, da TACO ou de profissional. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, modal } = UI;
  const S = () => Store.state;
  const num = v => (v === '' || v === null || v === undefined ? '' : Number(v));
  const mealLabel = id => (H.MEALS.find(m => m.id === id) || {}).label || id;

  // Ideias simples e baratas, com ingredientes comuns no Brasil. Sem números nutricionais de propósito.
  const IDEAS = [
    { meal: 'cafe', title: 'Cuscuz com ovo', ing: ['flocão de milho', 'ovos', 'sal'], tip: 'Rende bastante e custa pouco.' },
    { meal: 'cafe', title: 'Pão francês com ovo mexido e uma fruta', ing: ['pão francês', 'ovos', 'banana'], tip: '' },
    { meal: 'cafe', title: 'Mingau de aveia com banana e canela', ing: ['aveia em flocos', 'leite', 'banana', 'canela'], tip: 'Dá para fazer com água ou leite.' },
    { meal: 'cafe', title: 'Tapioca com ovo', ing: ['goma de tapioca', 'ovos'], tip: '' },
    { meal: 'almoco', title: 'Arroz, feijão, ovo e salada de repolho com cenoura', ing: ['arroz', 'feijão', 'ovos', 'repolho', 'cenoura', 'limão'], tip: 'O clássico que funciona: completo e barato.' },
    { meal: 'almoco', title: 'Frango desfiado com abóbora e arroz', ing: ['peito ou sobrecoxa de frango', 'abóbora', 'arroz', 'cebola', 'alho'], tip: 'Cozinhe o frango de uma vez e use em várias refeições.' },
    { meal: 'almoco', title: 'Macarrão com sardinha e tomate', ing: ['macarrão', 'sardinha em lata', 'tomate', 'cebola', 'alho'], tip: '' },
    { meal: 'almoco', title: 'Carne moída com chuchu e arroz', ing: ['carne moída', 'chuchu', 'cebola', 'arroz'], tip: 'O chuchu aumenta o volume do prato sem pesar no bolso.' },
    { meal: 'almoco', title: 'Feijão, arroz, couve refogada e ovo', ing: ['feijão', 'arroz', 'couve', 'alho', 'ovos'], tip: '' },
    { meal: 'jantar', title: 'Omelete de legumes com salada', ing: ['ovos', 'tomate', 'cebola', 'cheiro-verde', 'alface'], tip: 'Pronto em 10 minutos.' },
    { meal: 'jantar', title: 'Sopa de legumes com frango', ing: ['batata', 'cenoura', 'chuchu', 'frango', 'cebola'], tip: 'Faça uma panela grande e congele porções.' },
    { meal: 'jantar', title: 'Escondidinho simples de mandioca com frango', ing: ['mandioca', 'frango', 'cebola', 'tomate'], tip: '' },
    { meal: 'lanche', title: 'Fruta da estação', ing: ['banana', 'laranja', 'maçã'], tip: 'Frutas da estação são as mais baratas na feira.' },
    { meal: 'lanche', title: 'Iogurte natural com aveia', ing: ['iogurte natural', 'aveia em flocos'], tip: '' },
    { meal: 'lanche', title: 'Pipoca de panela com pouco óleo', ing: ['milho de pipoca', 'óleo', 'sal'], tip: '' },
    { meal: 'lanche', title: 'Ovo cozido', ing: ['ovos'], tip: 'Cozinhe vários de uma vez e guarde na geladeira.' },
  ];
  const HABIT_IDEAS = [
    { title: 'Beber um copo de água ao acordar', minimal: 'Meio copo', area: 'saude' },
    { title: 'Incluir legumes ou salada no almoço', minimal: 'Uma porção pequena', area: 'saude' },
    { title: 'Comer uma fruta por dia', minimal: 'Meia fruta', area: 'saude' },
    { title: 'Registrar minhas refeições', minimal: 'Registrar só o almoço', area: 'saude' },
  ];

  function recentFoods() {
    const seen = new Map();
    const days = Object.keys(S().food.entries).sort().reverse();
    for (const d of days) for (const it of S().food.entries[d]) { const k = it.name.toLowerCase(); if (!seen.has(k)) seen.set(k, it); if (seen.size >= 30) break; }
    return [...seen.values()];
  }

  // ---------- adicionar / editar item ----------
  function itemModal(k, meal, item) {
    const isNew = !item, it = item || {};
    const fields = [
      { name: 'name', label: 'O que você comeu?', required: true, max: 100, placeholder: 'Ex.: Arroz branco' },
      { name: 'meal', label: 'Refeição', type: 'chips', options: H.MEALS.map(m => ({ value: m.id, label: m.label })), required: true },
      { name: 'qty', label: 'Quantidade (porções)', type: 'number', min: 0.25, max: 20, step: 0.25, required: true, half: true },
      { name: 'unit', label: 'Porção', max: 40, placeholder: 'Ex.: 1 concha', half: true },
      { name: 'kcal', label: 'kcal por porção', type: 'number', min: 0, max: 5000, step: 1, hint: 'Opcional. Use o rótulo da embalagem ou a tabela TACO.' },
      { name: 'protein', label: 'Proteína (g)', type: 'number', min: 0, max: 500, step: 0.1, half: true },
      { name: 'carbs', label: 'Carboidrato (g)', type: 'number', min: 0, max: 500, step: 0.1, half: true },
      { name: 'fat', label: 'Gordura (g)', type: 'number', min: 0, max: 500, step: 0.1 },
      ...(isNew ? [{ name: 'save', label: 'Salvar no meu catálogo de alimentos', type: 'checkbox' }] : []),
    ];
    formModal({
      title: isNew ? 'Adicionar ao diário' : 'Editar item',
      values: { qty: 1, meal, ...it },
      fields,
      onDelete: isNew ? null : () => { Store.update(s => { s.food.entries[k] = s.food.entries[k].filter(x => x.id !== it.id); if (!s.food.entries[k].length) delete s.food.entries[k]; }); App.refresh(); },
      onSubmit(v) {
        const data = { name: v.name, meal: v.meal, qty: v.qty, unit: v.unit, kcal: num(v.kcal), protein: num(v.protein), carbs: num(v.carbs), fat: num(v.fat), foodId: it.foodId || '' };
        Store.update(s => {
          const list = s.food.entries[k] = s.food.entries[k] || [];
          if (isNew) list.push({ id: uid(), ...data }); else Object.assign(list.find(x => x.id === it.id), data);
          if (v.save && !s.food.foods.some(f => f.name.toLowerCase() === v.name.toLowerCase())) s.food.foods.push({ id: uid(), name: v.name, portion: v.unit, kcal: data.kcal, protein: data.protein, carbs: data.carbs, fat: data.fat, source: 'manual' });
        });
        toast(isNew ? 'Registrado.' : 'Atualizado.', 'ok'); App.refresh();
      },
    });
    if (!isNew) return;
    // seletor rápido: meu catálogo + recentes
    const cat = S().food.foods.map(f => ({ name: f.name, unit: f.portion, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, foodId: f.id, tag: 'catálogo' }));
    const rec = recentFoods().filter(r => !cat.some(c => c.name.toLowerCase() === r.name.toLowerCase())).map(r => ({ ...r, tag: 'recente' }));
    const all = [...cat, ...rec];
    if (!all.length) return;
    const form = document.querySelector('.modal form');
    form.insertAdjacentHTML('afterbegin', `<div class="field"><label for="f_pick">Buscar nos meus alimentos e recentes</label><input class="input" id="f_pick" placeholder="Digite para filtrar" autocomplete="off"></div><div class="pick-list" data-pick></div>`);
    const list = form.querySelector('[data-pick]'), q = form.querySelector('#f_pick');
    const draw = () => {
      const term = q.value.trim().toLowerCase();
      const items = all.filter(a => a.name.toLowerCase().includes(term)).slice(0, 30);
      list.innerHTML = items.map((a, i) => `<button type="button" data-i="${all.indexOf(a)}"><span>${esc(a.name)}${a.unit ? ` <span class="tiny muted">· ${esc(a.unit)}</span>` : ''}</span><span class="tiny muted">${a.kcal !== '' && a.kcal != null ? a.kcal + ' kcal' : a.tag}</span></button>`).join('') || '<div class="small muted" style="padding:10px 12px">Nada encontrado. Preencha abaixo.</div>';
    };
    draw();
    q.addEventListener('input', draw);
    list.addEventListener('click', e => {
      const b = e.target.closest('[data-i]'); if (!b) return;
      const a = all[b.dataset.i];
      const set = (n, v) => { const el = form.querySelector(`[name="${n}"]`); if (el) el.value = v ?? ''; };
      set('name', a.name); set('unit', a.unit); set('kcal', a.kcal); set('protein', a.protein); set('carbs', a.carbs); set('fat', a.fat);
      list.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      form.querySelector('[name="qty"]').focus();
    });
  }

  function useFavoriteModal(k, meal) {
    const favs = S().food.favorites;
    if (!favs.length) { toast('Você ainda não tem refeições favoritas. Registre uma refeição e toque em "salvar como favorita".'); return; }
    modal({
      title: 'Usar refeição favorita',
      html: `<div class="pick-list" style="max-height:340px">${favs.map(f => `<button type="button" data-f="${f.id}"><span><b>${esc(f.name)}</b><br><span class="tiny muted">${esc(f.items.map(i => i.name).join(', '))}</span></span><span class="tiny muted">${mealLabel(f.meal)}</span></button>`).join('')}</div>
        <p class="tiny muted">Toque para adicionar em ${esc(mealLabel(meal))}. Para excluir uma favorita, use a lixeira abaixo.</p>
        <div class="list">${favs.map(f => `<div class="list-item"><div class="grow small">${esc(f.name)}</div><button class="icon-btn" data-del-f="${f.id}" aria-label="Excluir favorita">${icon('trash')}</button></div>`).join('')}</div>`,
      onMount(body, close) {
        body.addEventListener('click', e => {
          const b = e.target.closest('[data-f]'), d = e.target.closest('[data-del-f]');
          if (b) {
            const f = favs.find(x => x.id === b.dataset.f);
            Store.update(s => { const l = s.food.entries[k] = s.food.entries[k] || []; f.items.forEach(i => l.push({ ...i, id: uid(), meal })); });
            close(); toast(`"${f.name}" adicionada.`, 'ok'); App.refresh();
          } else if (d) {
            Store.update(s => { s.food.favorites = s.food.favorites.filter(x => x.id !== d.dataset.delF); });
            close(); toast('Favorita excluída.'); App.refresh();
          }
        });
      },
    });
  }

  function saveFavoriteModal(k, meal) {
    const items = H.foodOn(k).filter(i => i.meal === meal);
    formModal({
      title: 'Salvar como favorita',
      intro: `${items.length} ${items.length === 1 ? 'item' : 'itens'}: ${esc(items.map(i => i.name).join(', '))}`,
      values: { name: '' },
      fields: [{ name: 'name', label: 'Nome da refeição', required: true, max: 60, placeholder: 'Ex.: Meu café de sempre' }],
      onSubmit(v) {
        Store.update(s => s.food.favorites.push({ id: uid(), name: v.name, meal, items: items.map(({ id, ...rest }) => rest) }));
        toast('Favorita salva. Use pelo botão de estrela na refeição.', 'ok'); App.refresh();
      },
    });
  }

  // ---------- abas ----------
  function diaryView(k) {
    const items = H.foodOn(k), t = H.totals(items), ref = S().food.kcalRef, plan = S().food.plan[k] || {};
    const today = D.today();
    return `
      <div class="row" style="margin-bottom:12px">
        <button class="icon-btn" data-fd="-1" aria-label="Dia anterior">${icon('chevL')}</button>
        <div style="flex:1;text-align:center"><b>${k === today ? 'Hoje' : esc(D.cap(D.fmt(k, { weekday: 'long' })))}</b><div class="tiny muted">${esc(D.fmt(k, { day: 'numeric', month: 'long' }))}</div></div>
        ${k !== today ? `<button class="btn ghost sm" data-fd="0">Hoje</button>` : ''}
        <button class="icon-btn" data-fd="1" aria-label="Próximo dia" ${k >= today ? 'disabled style="opacity:.3"' : ''}>${icon('chevR')}</button>
      </div>
      <div class="grid g-3">
        <section class="card">
          <div class="card-head"><h3>Resumo do dia</h3></div>
          ${t.known ? `<div class="big-num">${Math.round(t.kcal)}<small>kcal registradas</small></div>
            <div class="macro-row" style="margin-top:10px">${[['protein', 'Proteína'], ['carbs', 'Carboidrato'], ['fat', 'Gordura']].map(([m, l]) => `<span>${l} <b>${t.has[m] ? Charts.fmtNum(t[m], 0) + ' g' : '—'}</b></span>`).join('')}</div>
            ${ref ? `<div class="water-glass" style="margin-top:12px"><i style="width:${Math.min(100, t.kcal / ref * 100)}%;background:var(--chart-main)"></i></div><div class="tiny muted">referência que você definiu: ${ref} kcal</div>` : ''}
            ${t.unknown ? `<p class="tiny muted" style="margin-top:8px">${t.unknown} ${t.unknown === 1 ? 'item sem' : 'itens sem'} valor calórico não ${t.unknown === 1 ? 'entrou' : 'entraram'} na soma.</p>` : ''}`
            : `<div class="big-num">${items.length}<small>${items.length === 1 ? 'item registrado' : 'itens registrados'}</small></div><p class="small muted" style="margin-top:8px">Calorias são opcionais. Só registrar o que você comeu já ajuda a enxergar padrões.</p>`}
          <p class="tiny muted" style="margin-top:10px">O diário é para se conhecer, não para se julgar.</p>
        </section>
        <section class="card span-2">
          ${H.MEALS.map(m => {
            const mi = items.filter(i => i.meal === m.id), mt = H.totals(mi);
            return `<div class="meal">
              <div class="meal-head"><h3>${m.label}</h3>${mt.known ? `<span class="small muted">${Math.round(mt.kcal)} kcal</span>` : ''}
                <button class="icon-btn" data-fav-use="${m.id}" aria-label="Usar favorita em ${m.label}" title="Usar favorita">${icon('star')}</button>
                <button class="btn soft sm" data-add="${m.id}" aria-label="Adicionar em ${m.label}">${icon('plus')}</button></div>
              ${mi.map(i => `<div class="food-row" data-item="${i.id}" style="cursor:pointer"><div class="grow"><div class="fname">${esc(i.name)}</div><div class="tiny muted">${Charts.fmtNum(i.qty, 2)}× ${esc(i.unit || 'porção')}</div></div><span class="small muted">${i.kcal !== '' && i.kcal != null ? Math.round(i.kcal * i.qty) + ' kcal' : ''}</span></div>`).join('')}
              ${!mi.length && plan[m.id] ? `<div class="food-row"><div class="grow"><div class="tiny muted">Planejado</div><div class="fname">${esc(plan[m.id])}</div></div>${k <= today ? `<button class="btn ghost sm" data-from-plan="${m.id}">Registrar</button>` : ''}</div>` : ''}
              ${mi.length ? `<button class="link-btn tiny" data-fav-save="${m.id}">salvar como favorita</button>` : ''}
            </div>`;
          }).join('')}
        </section>
        <section class="card" style="grid-column:1/-1">
          <div class="card-head"><div><h3>Hábitos alimentares</h3><div class="tiny muted">Pequenos hábitos fazem mais que dietas restritivas. Crie um e acompanhe em Hábitos.</div></div></div>
          <div class="row wrap">${HABIT_IDEAS.map((h, i) => `<button class="btn ghost sm" data-habit-idea="${i}">${icon('plus')}${esc(h.title)}</button>`).join('')}</div>
        </section>
      </div>`;
  }

  function planView() {
    const sel = Pages.food.planDay || D.today();
    const days = D.weekDays(sel), plan = S().food.plan[sel] || {};
    return `
      <div class="row" style="margin-bottom:10px"><button class="icon-btn" data-pw="-7" aria-label="Semana anterior">${icon('chevL')}</button><span class="small muted" style="flex:1;text-align:center">${esc(D.fmt(days[0]))} – ${esc(D.fmt(days[6]))}</span><button class="icon-btn" data-pw="7" aria-label="Próxima semana">${icon('chevR')}</button></div>
      <div class="week-strip">${days.map(d => `<button class="${d === sel ? 'sel' : ''} ${d === D.today() ? 'today' : ''}" data-pd="${d}"><span class="wd">${D.wd[D.weekday(d)]}</span><span class="dn">${D.parse(d).getDate()}</span><span class="load" style="background:${Object.values(S().food.plan[d] || {}).some(Boolean) ? 'var(--chart-main)' : 'var(--line)'}"></span></button>`).join('')}</div>
      <section class="card">
        <div class="card-head"><h3>${esc(D.long(sel))}</h3><button class="btn ghost sm" data-copy-prev>Copiar do dia anterior</button></div>
        <div class="plan-grid">${H.MEALS.map(m => `<div class="field"><label for="p_${m.id}">${m.label}</label><input class="input" id="p_${m.id}" data-plan="${m.id}" value="${esc(plan[m.id] || '')}" maxlength="140" placeholder="O que pretende comer?"></div>`).join('')}</div>
        <p class="tiny muted" style="margin-top:10px">Salva sozinho. Planejar evita decidir com fome e economiza dinheiro. Veja sugestões em Ideias.</p>
      </section>`;
  }

  function shoppingView() {
    const items = S().food.shopping, pending = items.filter(i => !i.done), done = items.filter(i => i.done);
    return `<section class="card" style="max-width:640px">
      <form class="quick-add" data-shop-form style="margin-top:0"><input class="input" name="t" maxlength="80" placeholder="Adicionar item (ex.: ovos)" aria-label="Novo item"><button class="btn" type="submit" aria-label="Adicionar">${icon('plus')}</button></form>
      <div class="list" style="margin-top:10px">${pending.map(i => `<div class="list-item"><button class="check" data-shop="${i.id}" aria-label="Marcar comprado">${icon('check')}</button><div class="grow"><div class="title">${esc(i.text)}</div></div><button class="icon-btn" data-shop-del="${i.id}" aria-label="Remover">${icon('x')}</button></div>`).join('') || (done.length ? '' : empty('Lista vazia', 'Adicione itens ou use os ingredientes das Ideias.'))}</div>
      ${done.length ? `<div class="row" style="margin-top:14px"><span class="sec-label" style="margin:0">Comprados <span class="count">${done.length}</span></span><span class="spacer"></span><button class="link-btn" data-shop-clear>limpar comprados</button></div>
        <div class="list">${done.map(i => `<div class="list-item done"><button class="check on" data-shop="${i.id}" aria-label="Desmarcar">${icon('check')}</button><div class="grow"><div class="title">${esc(i.text)}</div></div></div>`).join('')}</div>` : ''}
    </section>`;
  }

  function ideasView() {
    const f = Pages.food.ideaMeal || '';
    const list = f ? IDEAS.filter(i => i.meal === f) : IDEAS;
    return `<p class="small muted" style="margin-bottom:12px">Refeições simples com ingredientes comuns e baratos. Dica: frutas e legumes da estação custam menos.</p>
      <div class="tabs"><button class="${!f ? 'active' : ''}" data-im="">Todas</button>${H.MEALS.map(m => `<button class="${f === m.id ? 'active' : ''}" data-im="${m.id}">${m.label}</button>`).join('')}</div>
      <section class="card">${list.map(i => { const idx = IDEAS.indexOf(i); return `<div class="idea">
        <div class="row"><b style="flex:1">${esc(i.title)}</b><span class="tag">${mealLabel(i.meal)}</span></div>
        <div class="tiny muted" style="margin:4px 0">${esc(i.ing.join(' · '))}${i.tip ? ` — ${esc(i.tip)}` : ''}</div>
        <div class="row wrap" style="gap:6px;margin-top:6px"><button class="btn ghost sm" data-idea-shop="${idx}">${icon('list')}Ingredientes na lista</button><button class="btn ghost sm" data-idea-plan="${idx}">${icon('calendar')}Planejar</button><button class="btn soft sm" data-idea-log="${idx}">Comi hoje</button></div>
      </div>`; }).join('')}</section>`;
  }

  function foodsView() {
    const foods = S().food.foods.slice().sort((a, b) => a.name.localeCompare(b.name));
    return `<div class="grid g-3">
      <section class="card span-2">
        <div class="card-head"><h3>Meus alimentos</h3><button class="btn sm" data-food-new>${icon('plus')}Novo</button></div>
        ${foods.length ? `<div class="list">${foods.map(f => `<div class="list-item" data-food="${f.id}" style="cursor:pointer"><div class="grow"><div class="title">${esc(f.name)}</div><div class="tiny muted">${esc(f.portion || 'porção')}${f.source ? ' · ' + esc(f.source) : ''}</div></div><span class="small muted">${f.kcal !== '' && f.kcal != null ? f.kcal + ' kcal' : 'sem kcal'}</span></div>`).join('')}</div>`
          : empty('Seu catálogo está vazio', 'Cadastre os alimentos que você mais come. Depois é só tocar para registrar.')}
      </section>
      <section class="card">
        <div class="card-head"><h3>De onde vêm os números?</h3></div>
        <p class="small muted">O app não vem com uma tabela de calorias embutida, para não te mostrar números inventados ou imprecisos. Boas fontes gratuitas:</p>
        <ul class="small" style="padding-left:18px;margin:6px 0 10px"><li>o rótulo da embalagem;</li><li>a <b>Tabela TACO</b> (Unicamp), referência brasileira e gratuita;</li><li>orientação de nutricionista (há atendimento gratuito no SUS).</li></ul>
        <div class="kv"><span>Referência diária</span><b>${S().food.kcalRef ? S().food.kcalRef + ' kcal' : 'não definida'}</b></div>
        <button class="btn ghost sm" style="margin-top:8px" data-kcal-ref>Definir referência</button>
      </section>
    </div>`;
  }

  function foodModal(food) {
    const isNew = !food, f = food || {};
    formModal({
      title: isNew ? 'Novo alimento' : 'Editar alimento',
      values: { source: 'rótulo', ...f },
      fields: [
        { name: 'name', label: 'Nome', required: true, max: 80 },
        { name: 'portion', label: 'Porção', max: 40, placeholder: 'Ex.: 100 g, 1 unidade, 1 concha' },
        { name: 'kcal', label: 'kcal por porção', type: 'number', min: 0, max: 5000, step: 1 },
        { name: 'protein', label: 'Proteína (g)', type: 'number', min: 0, max: 500, step: 0.1, half: true },
        { name: 'carbs', label: 'Carboidrato (g)', type: 'number', min: 0, max: 500, step: 0.1, half: true },
        { name: 'fat', label: 'Gordura (g)', type: 'number', min: 0, max: 500, step: 0.1, half: true },
        { name: 'source', label: 'Fonte', type: 'select', half: true, options: ['rótulo', 'tabela TACO', 'nutricionista', 'manual'].map(x => ({ value: x, label: x })) },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.food.foods = s.food.foods.filter(x => x.id !== f.id); }); App.refresh(); },
      onSubmit(v) {
        ['kcal', 'protein', 'carbs', 'fat'].forEach(k => { v[k] = num(v[k]); });
        if (isNew && S().food.foods.some(x => x.name.toLowerCase() === v.name.toLowerCase())) return 'Já existe um alimento com esse nome.';
        Store.update(s => { if (isNew) s.food.foods.push({ id: uid(), ...v }); else Object.assign(s.food.foods.find(x => x.id === f.id), v); });
        toast('Alimento salvo.', 'ok'); App.refresh();
      },
    });
  }

  window.Pages = window.Pages || {};
  Pages.food = {
    tab: 'diario', day: null, planDay: null, ideaMeal: '',
    render(root) {
      const tab = Pages.food.tab, k = Pages.food.day || D.today();
      const TABS = [['diario', 'Diário'], ['plano', 'Plano'], ['lista', 'Lista de compras'], ['ideias', 'Ideias'], ['alimentos', 'Meus alimentos']];
      root.innerHTML = `<div class="tabs">${TABS.map(([v, l]) => `<button class="${tab === v ? 'active' : ''}" data-ftab="${v}">${l}</button>`).join('')}</div>
        ${tab === 'diario' ? diaryView(k) : tab === 'plano' ? planView() : tab === 'lista' ? shoppingView() : tab === 'ideias' ? ideasView() : foodsView()}`;

      root.onclick = e => {
        const t = e.target.closest('button, [data-item], [data-food]');
        if (!t || t.disabled) return;
        const ds = t.dataset;
        if (ds.ftab) { Pages.food.tab = ds.ftab; return App.refresh(); }
        if (ds.fd !== undefined) { const n = Number(ds.fd); Pages.food.day = n === 0 ? null : D.add(k, n); return App.refresh(); }
        if (ds.add) return itemModal(k, ds.add);
        if (ds.item) return itemModal(k, null, H.foodOn(k).find(i => i.id === ds.item));
        if (ds.favUse) return useFavoriteModal(k, ds.favUse);
        if (ds.favSave) return saveFavoriteModal(k, ds.favSave);
        if (ds.fromPlan) { const txt = S().food.plan[k][ds.fromPlan]; Store.update(s => { (s.food.entries[k] = s.food.entries[k] || []).push({ id: uid(), meal: ds.fromPlan, name: txt, qty: 1, unit: '', kcal: '', protein: '', carbs: '', fat: '' }); }); toast('Registrado a partir do plano.', 'ok'); return App.refresh(); }
        if (ds.habitIdea !== undefined) return A.editHabit(null, HABIT_IDEAS[ds.habitIdea]);
        // plano
        if (ds.pd) { Pages.food.planDay = ds.pd; return App.refresh(); }
        if (ds.pw) { Pages.food.planDay = D.add(Pages.food.planDay || D.today(), Number(ds.pw)); return App.refresh(); }
        if (t.hasAttribute('data-copy-prev')) {
          const sel = Pages.food.planDay || D.today(), prev = S().food.plan[D.add(sel, -1)];
          if (!prev || !Object.values(prev).some(Boolean)) { toast('O dia anterior não tem plano.'); return; }
          Store.update(s => { s.food.plan[sel] = { ...prev }; }); toast('Plano copiado.', 'ok'); return App.refresh();
        }
        // lista
        if (ds.shop) { Store.update(s => { const i = s.food.shopping.find(x => x.id === ds.shop); i.done = !i.done; }); return App.refresh(); }
        if (ds.shopDel) { Store.update(s => { s.food.shopping = s.food.shopping.filter(x => x.id !== ds.shopDel); }); return App.refresh(); }
        if (t.hasAttribute('data-shop-clear')) { Store.update(s => { s.food.shopping = s.food.shopping.filter(x => !x.done); }); return App.refresh(); }
        // ideias
        if (ds.im !== undefined) { Pages.food.ideaMeal = ds.im; return App.refresh(); }
        if (ds.ideaShop) {
          const idea = IDEAS[ds.ideaShop]; let added = 0;
          Store.update(s => idea.ing.forEach(i => { if (!s.food.shopping.some(x => !x.done && x.text.toLowerCase() === i)) { s.food.shopping.push({ id: uid(), text: i, done: false }); added++; } }));
          return toast(added ? `${added} ${added === 1 ? 'item adicionado' : 'itens adicionados'} à lista.` : 'Esses itens já estão na lista.', 'ok');
        }
        if (ds.ideaPlan) {
          const idea = IDEAS[ds.ideaPlan];
          return formModal({
            title: 'Planejar: ' + idea.title,
            values: { date: D.add(D.today(), 1), meal: idea.meal },
            fields: [{ name: 'date', label: 'Dia', type: 'date', required: true }, { name: 'meal', label: 'Refeição', type: 'chips', required: true, options: H.MEALS.map(m => ({ value: m.id, label: m.label })) }],
            onSubmit(v) { Store.update(s => { s.food.plan[v.date] = { ...(s.food.plan[v.date] || {}), [v.meal]: idea.title }; }); toast('Adicionado ao plano.', 'ok'); App.refresh(); },
          });
        }
        if (ds.ideaLog) {
          const idea = IDEAS[ds.ideaLog];
          Store.update(s => { (s.food.entries[D.today()] = s.food.entries[D.today()] || []).push({ id: uid(), meal: idea.meal, name: idea.title, qty: 1, unit: '', kcal: '', protein: '', carbs: '', fat: '' }); });
          return toast('Registrado no diário de hoje.', 'ok');
        }
        // alimentos
        if (t.hasAttribute('data-food-new')) return foodModal();
        if (ds.food) return foodModal(S().food.foods.find(f => f.id === ds.food));
        if (t.hasAttribute('data-kcal-ref')) return formModal({
          title: 'Referência diária de calorias',
          intro: 'Opcional. O app não calcula isso por você: necessidades variam muito de pessoa para pessoa. Se um profissional te passou um valor, coloque aqui. Deixe vazio para não usar.',
          values: { ref: S().food.kcalRef ?? '' },
          fields: [{ name: 'ref', label: 'kcal por dia', type: 'number', min: 800, max: 6000, step: 10 }],
          onSubmit(v) { Store.update(s => { s.food.kcalRef = v.ref === '' ? null : v.ref; }); App.refresh(); },
        });
      };
      root.onsubmit = e => {
        const f = e.target.closest('[data-shop-form]'); if (!f) return;
        e.preventDefault();
        const text = f.t.value.trim();
        if (!text) { toast('Escreva o item.', 'error'); return; }
        Store.update(s => s.food.shopping.push({ id: uid(), text, done: false }));
        App.refresh(); setTimeout(() => { const i = document.querySelector('[data-shop-form] input'); i && i.focus(); }, 0);
      };
      root.querySelectorAll('[data-plan]').forEach(inp => inp.addEventListener('change', () => {
        const sel = Pages.food.planDay || D.today();
        Store.update(s => { s.food.plan[sel] = { ...(s.food.plan[sel] || {}), [inp.dataset.plan]: inp.value.trim() }; });
        toast('Plano salvo.');
      }));
    },
  };
})();
