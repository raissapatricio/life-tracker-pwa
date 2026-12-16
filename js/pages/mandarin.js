/* Mandarim: revisão com repetição espaçada, cartões, tons, gramática e progresso. */
(function () {
  const { D, esc, icon, empty, formModal, toast, uid, bar } = UI;
  const S = () => Store.state;
  const MD = () => S().mandarin;

  // Pacote opcional para começar do zero. Confira com seu material de estudo.
  const STARTER = [
    ['你好', 'nǐ hǎo', 'olá'], ['谢谢', 'xièxie', 'obrigado(a)'], ['不客气', 'bú kèqi', 'de nada'], ['再见', 'zàijiàn', 'tchau'],
    ['我', 'wǒ', 'eu'], ['你', 'nǐ', 'você'], ['他', 'tā', 'ele'], ['她', 'tā', 'ela'], ['我们', 'wǒmen', 'nós'],
    ['是', 'shì', 'ser'], ['不', 'bù', 'não'], ['好', 'hǎo', 'bom'], ['很', 'hěn', 'muito'], ['人', 'rén', 'pessoa'],
    ['中国', 'Zhōngguó', 'China'], ['中文', 'Zhōngwén', 'língua chinesa'], ['学习', 'xuéxí', 'estudar'], ['老师', 'lǎoshī', 'professor(a)'],
    ['学生', 'xuésheng', 'estudante'], ['朋友', 'péngyou', 'amigo(a)'], ['家', 'jiā', 'casa, família'], ['吃', 'chī', 'comer'],
    ['喝', 'hē', 'beber'], ['水', 'shuǐ', 'água'], ['茶', 'chá', 'chá'], ['米饭', 'mǐfàn', 'arroz cozido'],
    ['一', 'yī', 'um'], ['二', 'èr', 'dois'], ['三', 'sān', 'três'], ['四', 'sì', 'quatro'], ['五', 'wǔ', 'cinco'],
    ['六', 'liù', 'seis'], ['七', 'qī', 'sete'], ['八', 'bā', 'oito'], ['九', 'jiǔ', 'nove'], ['十', 'shí', 'dez'],
    ['大', 'dà', 'grande'], ['小', 'xiǎo', 'pequeno'], ['今天', 'jīntiān', 'hoje'], ['明天', 'míngtiān', 'amanhã'],
    ['爱', 'ài', 'amar'], ['喜欢', 'xǐhuan', 'gostar'], ['什么', 'shénme', 'o quê'], ['谁', 'shéi', 'quem'],
    ['哪儿', 'nǎr', 'onde'], ['吗', 'ma', 'partícula de pergunta'], ['多少', 'duōshao', 'quanto, quantos'], ['钱', 'qián', 'dinheiro'],
    ['工作', 'gōngzuò', 'trabalho, trabalhar'], ['电脑', 'diànnǎo', 'computador'], ['猫', 'māo', 'gato'], ['狗', 'gǒu', 'cachorro'],
  ];
  const GRAMMAR = [
    { title: 'Frases com 是 (ser)', body: 'Estrutura: A 是 B. Liga dois substantivos. Não se usa 是 antes de adjetivos.', examples: '我是学生。Wǒ shì xuésheng. — Eu sou estudante.' },
    { title: 'Perguntas com 吗', body: 'Coloque 吗 no fim de uma frase afirmativa para transformá-la em pergunta de sim ou não.', examples: '你是老师吗？Nǐ shì lǎoshī ma? — Você é professor(a)?' },
    { title: 'Negação com 不', body: '不 vem antes do verbo ou adjetivo. Antes de uma sílaba de 4º tom, 不 muda para o 2º tom: bú.', examples: '我不是老师。Wǒ bú shì lǎoshī. — Eu não sou professor(a).' },
    { title: 'Adjetivos com 很', body: 'Em frases simples com adjetivo, usa-se 很 entre o sujeito e o adjetivo, mesmo sem a ideia forte de "muito".', examples: '我很好。Wǒ hěn hǎo. — Eu estou bem.' },
    { title: 'Posse com 的', body: '的 liga quem possui ao que é possuído, como "de" ao contrário.', examples: '我的朋友 wǒ de péngyou — meu amigo / minha amiga' },
  ];
  const TONES = [
    ['1º tom', 'mā', 'Alto e constante, como uma nota musical sustentada.'],
    ['2º tom', 'má', 'Sobe, como quando perguntamos "hã?".'],
    ['3º tom', 'mǎ', 'Desce e sobe. Na fala rápida, costuma ficar só a parte baixa.'],
    ['4º tom', 'mà', 'Cai rápido e firme, como uma ordem: "Pare!".'],
    ['Neutro', 'ma', 'Curto e leve, sem marca.'],
  ];

  const ivl = (card, g) => { const c = M.schedule(card, g); return c.interval === 1 ? 'amanhã' : `${c.interval} d`; };

  function cardModal(card) {
    const isNew = !card, c = card || {};
    formModal({
      title: isNew ? 'Novo cartão' : 'Editar cartão',
      intro: isNew ? 'Pinyin aceita números para os tons: digite ni3 hao3 e vira nǐ hǎo.' : '',
      values: { type: 'palavra', hsk: '', ...c },
      fields: [
        { name: 'hanzi', label: 'Caracteres', required: true, max: 40, placeholder: '你好' },
        { name: 'pinyin', label: 'Pinyin', max: 80, placeholder: 'ni3 hao3' },
        { name: 'meaning', label: 'Significado', required: true, max: 120, placeholder: 'olá' },
        { name: 'type', label: 'Tipo', type: 'chips', options: [{ value: 'caractere', label: 'Caractere' }, { value: 'palavra', label: 'Palavra' }, { value: 'frase', label: 'Frase' }] },
        { name: 'hsk', label: 'Nível HSK', type: 'select', half: true, options: [{ value: '', label: '—' }, ...[1, 2, 3, 4, 5, 6].map(n => ({ value: String(n), label: 'HSK ' + n }))] },
        { name: 'tags', label: 'Etiquetas', max: 80, half: true, placeholder: 'comida, números' },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.mandarin.cards = s.mandarin.cards.filter(x => x.id !== c.id); }); App.refresh(); },
      onSubmit(v) {
        v.pinyin = M.numToMarks(v.pinyin);
        if (isNew && MD().cards.some(x => x.hanzi === v.hanzi)) return 'Já existe um cartão com esses caracteres.';
        Store.update(s => { if (isNew) s.mandarin.cards.push(M.newCard(v)); else Object.assign(s.mandarin.cards.find(x => x.id === c.id), v); });
        toast(isNew ? 'Cartão criado. Ele entra nas revisões de hoje.' : 'Cartão atualizado.', 'ok'); App.refresh();
      },
    });
  }

  function bulkModal() {
    formModal({
      title: 'Adicionar vários cartões',
      intro: 'Um cartão por linha, no formato: caracteres | pinyin | significado. Exemplo: 你好 | ni3 hao3 | olá',
      values: {},
      fields: [{ name: 'text', label: 'Cartões', type: 'textarea', required: true, max: 20000 }, { name: 'hsk', label: 'Nível HSK (opcional)', type: 'select', options: [{ value: '', label: '—' }, ...[1, 2, 3, 4, 5, 6].map(n => ({ value: String(n), label: 'HSK ' + n }))] }],
      onSubmit(v) {
        const have = new Set(MD().cards.map(c => c.hanzi)); const add = []; const bad = [];
        v.text.split('\n').map(l => l.trim()).filter(Boolean).forEach((l, i) => {
          const [hanzi, pinyin, meaning] = l.split('|').map(x => (x || '').trim());
          if (!hanzi || !meaning) bad.push(i + 1); else if (!have.has(hanzi)) { add.push(M.newCard({ hanzi, pinyin, meaning, type: hanzi.length === 1 ? 'caractere' : 'palavra', hsk: v.hsk })); have.add(hanzi); }
        });
        if (bad.length) return `Linha(s) ${bad.slice(0, 5).join(', ')} sem caracteres ou significado.`;
        Store.update(s => add.forEach(c => s.mandarin.cards.push(c)));
        toast(`${add.length} ${add.length === 1 ? 'cartão adicionado' : 'cartões adicionados'}.`, 'ok'); App.refresh();
      },
    });
  }

  function sessionModal(preset = {}) {
    formModal({
      title: 'Registrar estudo de mandarim',
      values: { date: D.today(), minutes: 15, ...preset },
      fields: [
        { name: 'minutes', label: 'Minutos', type: 'number', min: 1, max: 600, step: 1, required: true, half: true },
        { name: 'date', label: 'Data', type: 'date', required: true, half: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'note', label: 'O que estudou?', max: 200, placeholder: 'Ex.: aula de tons, app, vídeo, livro' },
      ],
      onSubmit(v) { Store.update(s => s.mandarin.sessions.push({ id: uid(), ...v })); toast('Estudo registrado. 加油! (jiāyóu, força!)', 'ok'); App.refresh(); },
    });
  }

  // ---------- vistas ----------
  function reviewView() {
    const st = Pages.mandarin.rev, card = MD().cards.find(c => c.id === st.queue[st.i]);
    if (!card) {
      const n = st.done;
      Pages.mandarin.rev = null;
      return `<section class="card tinted" style="text-align:center;max-width:520px;margin:0 auto">
        <div style="font-size:2.4rem">🎉</div><h2 style="margin:6px 0">Revisão concluída</h2>
        <p class="small muted">${n} ${n === 1 ? 'cartão revisado' : 'cartões revisados'}${st.wrong ? `, ${st.wrong} para rever amanhã` : ''}. Errar faz parte: é assim que a memória fixa.</p>
        <div class="row wrap" style="justify-content:center;margin-top:10px"><button class="btn" data-log-session="${Math.max(5, Math.round((Date.now() - st.start) / 60000))}">Registrar o tempo</button><button class="btn ghost" data-back>Voltar</button></div>
      </section>`;
    }
    const progress = Math.round(st.i / st.queue.length * 100);
    const front = st.reverse ? `<div style="font-size:1.4rem;font-weight:600">${esc(card.meaning)}</div>` : `<div lang="zh" style="font-size:3.6rem;line-height:1.1">${esc(card.hanzi)}</div>`;
    return `<div style="max-width:520px;margin:0 auto">
      <div class="row" style="margin-bottom:10px"><button class="link-btn" data-back>${icon('chevL').replace('<svg', '<svg width="16" height="16" style="vertical-align:-3px"')}Sair</button><span class="spacer"></span><span class="small muted">${st.i + 1} de ${st.queue.length}</span></div>
      ${bar(progress)}
      <section class="card" style="text-align:center;margin-top:14px;padding:32px 18px;min-height:240px;display:flex;flex-direction:column;justify-content:center;gap:10px">
        ${M.isNew(card) ? '<span class="tag" style="align-self:center">novo</span>' : ''}
        ${front}
        ${st.shown ? `<div class="stack" style="gap:6px;margin-top:8px">
            ${st.reverse ? `<div lang="zh" style="font-size:2.6rem">${esc(card.hanzi)}</div>` : ''}
            <div style="font-size:1.3rem;color:var(--rose-deep);font-weight:600">${esc(card.pinyin || '')}</div>
            ${st.reverse ? '' : `<div style="font-size:1.1rem">${esc(card.meaning)}</div>`}
            <button class="btn ghost sm" data-speak="${esc(card.hanzi)}" style="align-self:center">${icon('play')}Ouvir</button></div>` : ''}
      </section>
      ${st.shown ? `<div class="grid" style="grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px">
          ${[[0, 'Errei'], [3, 'Difícil'], [4, 'Bom'], [5, 'Fácil']].map(([g, l]) => `<button class="btn ${g === 4 ? '' : g === 0 ? 'ghost' : 'soft'}" data-grade="${g}" style="flex-direction:column;gap:0;padding:8px 4px;white-space:normal"><span>${l}</span><span class="tiny" style="opacity:.75;font-weight:500">${ivl(card, g)}</span></button>`).join('')}
        </div>` : `<button class="btn block" data-show style="margin-top:12px">Mostrar resposta</button>`}
      <p class="tiny muted" style="text-align:center;margin-top:10px">Tente lembrar o pinyin e o significado antes de virar.</p>
    </div>`;
  }

  function todayView() {
    const st = M.stats(), q = M.queue(), streak = M.streak(), mins = M.minutesInWeek(), reviewsToday = M.reviewsOn(D.today());
    return `<div class="grid g-3">
      <section class="card tinted span-2">
        <div class="eyebrow">Hoje</div>
        <div class="row wrap" style="gap:24px;margin:8px 0 14px">
          <div><div class="big-num">${st.due}</div><div class="tiny muted">para revisar</div></div>
          <div><div class="big-num">${Math.min(M.newAvailable(), st.fresh)}</div><div class="tiny muted">novos hoje</div></div>
          <div><div class="big-num">${streak}</div><div class="tiny muted">${streak === 1 ? 'dia seguido' : 'dias seguidos'}</div></div>
        </div>
        ${q.length ? `<div class="row wrap"><button class="btn" data-start>${icon('play')}Revisar ${q.length} ${q.length === 1 ? 'cartão' : 'cartões'}</button>${q.length > 5 ? `<button class="btn ghost" data-start-mini>Só 5 (dia corrido)</button>` : ''}</div>`
          : st.total ? `<p class="small" style="margin:0">${reviewsToday ? 'Revisões de hoje feitas. 很好! (hěn hǎo, muito bem!)' : 'Nenhum cartão para hoje. Que tal adicionar palavras novas?'}</p>` : `<p class="small" style="margin:0">Comece adicionando cartões, ou use o pacote inicial com ${STARTER.length} palavras básicas.</p><button class="btn sm" data-starter style="margin-top:10px">Usar pacote inicial</button>`}
      </section>
      <section class="card">
        <div class="card-head"><h3>Tempo de estudo</h3><button class="link-btn" data-session>+ registrar</button></div>
        <div class="big-num">${D.hours(mins)}<small>nesta semana</small></div>
        <p class="tiny muted" style="margin-top:8px">Some aulas, apps, vídeos e leitura. As revisões aqui contam para a sequência automaticamente.</p>
      </section>
      <section class="card span-2">
        <div class="card-head"><div><h3>Revisões por dia</h3><div class="tiny muted">últimos 14 dias</div></div></div>
        <div class="chart-wrap" data-chart="reviews"></div>
      </section>
      <section class="card">
        <div class="card-head"><h3>Seus cartões</h3></div>
        <div class="kv"><span>Total</span><b>${st.total}</b></div>
        <div class="kv"><span>Novos (nunca vistos)</span><b>${st.fresh}</b></div>
        <div class="kv"><span>Aprendendo</span><b>${st.learning}</b></div>
        <div class="kv"><span>Maduros (21+ dias)</span><b>${st.mature}</b></div>
      </section>
    </div>`;
  }

  function cardsView() {
    const q = (Pages.mandarin.search || '').toLowerCase();
    const list = MD().cards.filter(c => !q || [c.hanzi, c.pinyin, M.stripMarks(c.pinyin || ''), c.meaning, c.tags].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return `<div class="row wrap" style="margin-bottom:12px">
        <input class="input" data-search placeholder="Buscar por caractere, pinyin ou significado" value="${esc(Pages.mandarin.search || '')}" style="flex:1;min-width:200px" aria-label="Buscar cartões">
        <button class="btn ghost sm" data-bulk>Vários de uma vez</button>${!MD().cards.length ? '<button class="btn ghost sm" data-starter>Pacote inicial</button>' : ''}<button class="btn sm" data-new-card>${icon('plus')}Cartão</button></div>
      ${list.length ? `<section class="card" style="padding:6px 16px">${list.slice(0, 300).map(c => `<div class="list-item" data-card="${c.id}" style="cursor:pointer">
        <span lang="zh" style="font-size:1.5rem;min-width:64px">${esc(c.hanzi)}</span>
        <div class="grow"><div class="title small">${esc(c.pinyin || '')}</div><div class="tiny muted">${esc(c.meaning)}${c.hsk ? ' · HSK ' + c.hsk : ''}</div></div>
        <span class="tiny muted">${M.isNew(c) ? 'novo' : (c.interval || 0) >= 21 ? 'maduro' : 'aprendendo'}</span></div>`).join('')}</section>
        ${list.length > 300 ? '<p class="tiny muted">Mostrando 300. Use a busca para encontrar os demais.</p>' : ''}`
        : `<div class="card">${empty(q ? 'Nada encontrado' : 'Nenhum cartão ainda', q ? '' : 'Adicione palavras do seu curso ou use o pacote inicial.')}</div>`}`;
  }

  function tonesView() {
    const quiz = Pages.mandarin.quiz;
    const pool = MD().cards.filter(c => c.pinyin);
    let quizHTML;
    if (!pool.length) quizHTML = '<p class="small muted">Adicione cartões com pinyin para praticar.</p>';
    else if (!quiz) quizHTML = `<p class="small muted">Você vê os caracteres e o significado e digita o pinyin com os números dos tons.</p><button class="btn sm" data-quiz>Começar (10 rodadas)</button>`;
    else if (quiz.i >= quiz.ids.length) quizHTML = `<div class="big-num">${quiz.right}<small>de ${quiz.ids.length} acertos</small></div><p class="small muted">Tons levam tempo. Ouvir e repetir em voz alta ajuda muito.</p><button class="btn sm" data-quiz>De novo</button>`;
    else {
      const c = MD().cards.find(x => x.id === quiz.ids[quiz.i]);
      quizHTML = `<div class="small muted">${quiz.i + 1} de ${quiz.ids.length} · ${quiz.right} acertos</div>
        <div lang="zh" style="font-size:2.8rem;margin:8px 0 2px">${esc(c.hanzi)}</div><div class="small muted">${esc(c.meaning)}</div>
        ${quiz.feedback ? `<div class="${quiz.feedback.ok ? 'info-box' : 'warn-box'}" style="margin:10px 0">${quiz.feedback.ok ? 'Certo!' : 'Quase.'} Resposta: <b>${esc(c.pinyin)}</b>${quiz.feedback.ok ? '' : ` (você escreveu ${esc(quiz.feedback.got)})`}</div><button class="btn sm" data-quiz-next>Próxima</button>`
          : `<form class="quick-add" data-quiz-form><input class="input" name="a" placeholder="ex.: ni3 hao3" autocomplete="off" autocapitalize="off" aria-label="Pinyin com números"><button class="btn" type="submit" aria-label="Conferir">${icon('check')}</button></form>`}`;
    }
    return `<div class="grid g-3">
      <section class="card span-2"><div class="card-head"><h3>Praticar tons</h3></div>${quizHTML}</section>
      <section class="card"><div class="card-head"><h3>Conversor</h3></div>
        <p class="tiny muted">Digite com números e veja com as marcas.</p>
        <input class="input" data-conv placeholder="zhong1 guo2" autocomplete="off" autocapitalize="off" aria-label="Pinyin com números">
        <div data-conv-out style="font-size:1.4rem;margin-top:10px;min-height:30px;color:var(--rose-deep);font-weight:600"></div></section>
      <section class="card" style="grid-column:1/-1"><div class="card-head"><h3>Os tons</h3>${M.hasVoice() ? '' : '<span class="tiny muted">sem voz em chinês neste aparelho</span>'}</div>
        ${TONES.map(([n, ex, d]) => `<div class="act-card"><b style="font-size:1.4rem;min-width:46px;color:var(--rose-deep)">${ex}</b><div class="grow"><b class="small">${n}</b><div class="tiny muted">${d}</div></div></div>`).join('')}
        <p class="tiny muted" style="margin-top:8px">Regras úteis: dois 3º tons seguidos → o primeiro vira 2º (nǐ hǎo soa como ní hǎo). 不 antes de 4º tom vira bú.</p></section>
    </div>`;
  }

  function grammarView() {
    const g = MD().grammar;
    return `<div class="row wrap" style="margin-bottom:12px"><p class="small muted" style="flex:1;min-width:220px;margin:0">Suas anotações de gramática, com estrutura e exemplos.</p>${!g.length ? '<button class="btn ghost sm" data-grammar-starter>Pontos básicos</button>' : ''}<button class="btn sm" data-new-grammar>${icon('plus')}Anotação</button></div>
      ${g.length ? g.map(x => `<section class="card" data-grammar="${x.id}" style="cursor:pointer;margin-bottom:10px;padding:16px"><b>${esc(x.title)}</b>${x.body ? `<p class="small" style="margin:6px 0 0">${esc(x.body)}</p>` : ''}${x.examples ? `<p class="small" lang="zh" style="margin:8px 0 0;color:var(--rose-deep);white-space:pre-wrap">${esc(x.examples)}</p>` : ''}</section>`).join('')
        : `<div class="card">${empty('Nenhuma anotação', 'Use os pontos básicos ou registre o que aprender nas aulas.')}</div>`}`;
  }

  function progressView() {
    const by = M.byHsk(), target = MD().hskTarget;
    const levels = Object.keys(by).sort();
    return `<div class="grid g-3">
      <section class="card">
        <div class="card-head"><h3>Meta de nível</h3><button class="link-btn" data-hsk-target>alterar</button></div>
        <div class="big-num">HSK ${target}</div>
        <p class="small muted" style="margin-top:8px">Marque os cartões com o nível HSK do seu material para acompanhar aqui. A lista oficial de cada nível está no site do exame.</p>
      </section>
      <section class="card span-2">
        <div class="card-head"><h3>Cartões por nível</h3></div>
        ${levels.length ? levels.map(h => `<div class="area-row" style="grid-template-columns:70px 1fr 110px"><span class="small">${h === '—' ? 'Sem nível' : 'HSK ' + h}</span>${bar(by[h].mature / by[h].total * 100)}<span class="small muted" style="text-align:right">${by[h].mature} de ${by[h].total} maduros</span></div>`).join('') : '<p class="small muted">Sem cartões ainda.</p>'}
      </section>
      <section class="card span-2"><div class="card-head"><div><h3>Minutos por semana</h3><div class="tiny muted">estudo registrado</div></div></div><div class="chart-wrap" data-chart="mzweeks"></div></section>
      <section class="card"><div class="card-head"><h3>Configurações</h3></div>
        <div class="kv"><span>Cartões novos por dia</span><b>${MD().newPerDay}</b></div>
        <button class="btn ghost sm" data-new-per-day style="margin-top:8px">Alterar</button>
        <p class="tiny muted" style="margin-top:8px">Cada cartão novo gera revisões nos dias seguintes. 5 a 10 por dia é sustentável.</p></section>
    </div>`;
  }

  const TABS = [['hoje', 'Hoje'], ['cartoes', 'Cartões'], ['tons', 'Tons'], ['gramatica', 'Gramática'], ['progresso', 'Progresso']];

  window.Pages = window.Pages || {};
  Pages.mandarin = {
    title: 'Mandarim', tab: 'hoje', rev: null, quiz: null, search: '',
    startReview(limit) {
      let q = M.queue().map(c => c.id);
      if (limit) q = q.slice(0, limit);
      if (!q.length) { toast('Nada para revisar agora.'); return; }
      Pages.mandarin.rev = { queue: q, i: 0, shown: false, done: 0, wrong: 0, start: Date.now(), reverse: false };
      Pages.mandarin.tab = 'hoje'; location.hash = '#/mandarim'; App.refresh();
    },
    render(root) {
      const tab = Pages.mandarin.tab;
      const head = `<div class="page-head"><div><div class="eyebrow">中文 · zhōngwén</div><h1>Mandarim</h1></div></div>`;
      if (Pages.mandarin.rev) root.innerHTML = head + reviewView();
      else root.innerHTML = head + `<div class="tabs">${TABS.map(([v, l]) => `<button class="${tab === v ? 'active' : ''}" data-mtab="${v}">${l}</button>`).join('')}</div>` +
        (tab === 'hoje' ? todayView() : tab === 'cartoes' ? cardsView() : tab === 'tons' ? tonesView() : tab === 'gramatica' ? grammarView() : progressView());

      const rc = root.querySelector('[data-chart="reviews"]');
      if (rc) { const days = [...Array(14)].map((_, i) => D.add(D.today(), i - 13)); Charts.bars(rc, { bars: days.map(d => ({ label: String(D.parse(d).getDate()), value: M.reviewsOn(d), tip: `${M.reviewsOn(d)} revisões · ${D.fmt(d)}`, muted: d === D.today() })), height: 140, aria: 'Revisões por dia' }); }
      const wc = root.querySelector('[data-chart="mzweeks"]');
      if (wc) { const w = [...Array(8)].map((_, i) => D.add(D.monday(), -7 * (7 - i))); Charts.bars(wc, { bars: w.map((m, i) => ({ label: i === 7 ? 'esta' : D.fmt(m, { day: 'numeric', month: 'numeric' }), value: M.minutesInWeek(m), tip: `${D.hours(M.minutesInWeek(m))} · semana de ${D.fmt(m)}`, muted: i === 7 })), height: 150, unit: ' min', aria: 'Minutos de mandarim por semana' }); }

      const conv = root.querySelector('[data-conv]');
      if (conv) conv.addEventListener('input', () => { root.querySelector('[data-conv-out]').textContent = M.numToMarks(conv.value); });
      const search = root.querySelector('[data-search]');
      if (search) search.addEventListener('input', () => { Pages.mandarin.search = search.value; clearTimeout(search._t); search._t = setTimeout(() => { App.refresh(); const s = document.querySelector('[data-search]'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 250); });

      root.onclick = e => {
        const t = e.target.closest('button, [data-card], [data-grammar]'); if (!t) return;
        const ds = t.dataset, st = Pages.mandarin.rev;
        if (ds.mtab) { Pages.mandarin.tab = ds.mtab; Pages.mandarin.quiz = null; return App.refresh(); }
        if (t.hasAttribute('data-start')) return Pages.mandarin.startReview();
        if (t.hasAttribute('data-start-mini')) return Pages.mandarin.startReview(5);
        if (t.hasAttribute('data-back')) { Pages.mandarin.rev = null; return App.refresh(); }
        if (t.hasAttribute('data-show')) { st.shown = true; return App.refresh(); }
        if (ds.speak) { if (!M.speak(ds.speak)) toast('Este aparelho não tem voz em chinês instalada. Dá para adicionar nas configurações de idioma/voz do sistema.'); return; }
        if (ds.grade !== undefined) { const g = Number(ds.grade); M.review(st.queue[st.i], g); st.done++; if (g === 0) st.wrong++; st.i++; st.shown = false; return App.refresh(); }
        if (ds.logSession) return sessionModal({ minutes: Number(ds.logSession), note: 'Revisão de cartões' });
        if (t.hasAttribute('data-session')) return sessionModal();
        if (t.hasAttribute('data-starter')) { const have = new Set(MD().cards.map(c => c.hanzi)); let n = 0; Store.update(s => STARTER.forEach(([hanzi, pinyin, meaning]) => { if (!have.has(hanzi)) { s.mandarin.cards.push(M.newCard({ hanzi, pinyin, meaning, type: hanzi.length === 1 ? 'caractere' : 'palavra', tags: 'básico' })); n++; } })); toast(`${n} cartões adicionados. ${MD().newPerDay} novos por dia entram nas revisões.`, 'ok'); return App.refresh(); }
        if (t.hasAttribute('data-new-card')) return cardModal();
        if (t.hasAttribute('data-bulk')) return bulkModal();
        if (ds.card) return cardModal(MD().cards.find(c => c.id === ds.card));
        if (t.hasAttribute('data-quiz')) { const pool = MD().cards.filter(c => c.pinyin).map(c => c.id).sort(() => Math.random() - 0.5).slice(0, 10); Pages.mandarin.quiz = { ids: pool, i: 0, right: 0, feedback: null }; return App.refresh(); }
        if (t.hasAttribute('data-quiz-next')) { Pages.mandarin.quiz.i++; Pages.mandarin.quiz.feedback = null; App.refresh(); setTimeout(() => { const i = document.querySelector('[data-quiz-form] input'); i && i.focus(); }, 0); return; }
        if (t.hasAttribute('data-grammar-starter')) { Store.update(s => GRAMMAR.forEach(g => s.mandarin.grammar.push({ id: uid(), ...g }))); return App.refresh(); }
        const gFields = [{ name: 'title', label: 'Tópico', required: true, max: 100 }, { name: 'body', label: 'Explicação', type: 'textarea', max: 2000 }, { name: 'examples', label: 'Exemplos', type: 'textarea', max: 2000 }];
        if (t.hasAttribute('data-new-grammar')) return formModal({ title: 'Nova anotação', values: {}, fields: gFields, onSubmit(v) { Store.update(s => s.mandarin.grammar.push({ id: uid(), ...v })); App.refresh(); } });
        if (ds.grammar) { const g = MD().grammar.find(x => x.id === ds.grammar); return formModal({ title: 'Editar anotação', values: g, fields: gFields, onDelete() { Store.update(s => { s.mandarin.grammar = s.mandarin.grammar.filter(x => x.id !== g.id); }); App.refresh(); }, onSubmit(v) { Store.update(s => Object.assign(s.mandarin.grammar.find(x => x.id === g.id), v)); App.refresh(); } }); }
        if (t.hasAttribute('data-hsk-target')) return formModal({ title: 'Meta de nível HSK', values: { h: String(MD().hskTarget) }, fields: [{ name: 'h', label: 'Nível', type: 'chips', options: [1, 2, 3, 4, 5, 6].map(n => ({ value: String(n), label: 'HSK ' + n })) }], onSubmit(v) { Store.update(s => { s.mandarin.hskTarget = Number(v.h); }); App.refresh(); } });
        if (t.hasAttribute('data-new-per-day')) return formModal({ title: 'Cartões novos por dia', values: { n: MD().newPerDay }, fields: [{ name: 'n', label: 'Quantidade', type: 'number', min: 0, max: 50, step: 1, required: true }], onSubmit(v) { Store.update(s => { s.mandarin.newPerDay = v.n; }); App.refresh(); } });
      };
      root.onsubmit = e => {
        const f = e.target.closest('[data-quiz-form]'); if (!f) return;
        e.preventDefault();
        const quiz = Pages.mandarin.quiz, c = MD().cards.find(x => x.id === quiz.ids[quiz.i]);
        const got = f.a.value.trim(); if (!got) { toast('Digite o pinyin.', 'error'); return; }
        const ok = M.normPinyin(got) === M.normPinyin(c.pinyin);
        if (ok) quiz.right++;
        quiz.feedback = { ok, got: M.numToMarks(got) };
        App.refresh();
      };
    },
  };
})();
