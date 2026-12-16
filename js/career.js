/* Lógica de carreira, estudos e finanças. Tudo calculado a partir do que a pessoa registra. */
(function () {
  const { D } = UI;
  const S = () => Store.state;

  const APP_STATUS = [
    { id: 'salva', label: 'Salva', hint: 'quero me candidatar' },
    { id: 'enviada', label: 'Candidatura enviada', hint: '' },
    { id: 'processo', label: 'Em processo', hint: 'teste, dinâmica ou entrevista' },
    { id: 'oferta', label: 'Oferta', hint: '' },
    { id: 'encerrada', label: 'Encerrada', hint: 'não seguiu, recusei ou expirou' },
  ];
  const CONC_STATUS = [
    { id: 'acompanhando', label: 'Acompanhando' },
    { id: 'inscrita', label: 'Inscrição feita' },
    { id: 'prova', label: 'Prova feita' },
    { id: 'resultado', label: 'Resultado saiu' },
    { id: 'descartado', label: 'Não vou fazer' },
  ];
  const PATHS = ['Análise de dados', 'Ciência de dados', 'Engenharia de dados', 'Desenvolvimento de software', 'IA e machine learning', 'Suporte e infraestrutura de TI', 'Educação tecnológica'];
  const CRITERIA = [
    { id: 'empregabilidade', label: 'Vagas para iniciantes', hint: 'Quantas vagas de estágio/júnior você encontra?' },
    { id: 'salario', label: 'Remuneração inicial', hint: 'Pelo que você viu nas vagas.' },
    { id: 'remoto', label: 'Trabalho remoto', hint: 'Quantas vagas aceitam remoto ou híbrido?' },
    { id: 'crescimento', label: 'Crescimento', hint: 'Para onde dá para ir em 2 a 5 anos.' },
    { id: 'interesse', label: 'Meu interesse', hint: 'Quanto isso te anima de verdade.' },
    { id: 'base', label: 'Proximidade do que já sei', hint: 'Quanto aproveita o que você já sabe.' },
  ];
  const ITEM_KINDS = { conteudo: 'Conteúdo', pratica: 'Prática', projeto: 'Projeto' };
  const CERT_STATUS = [
    { id: 'pesquisando', label: 'Pesquisando' },
    { id: 'planejada', label: 'Planejada' },
    { id: 'estudando', label: 'Estudando' },
    { id: 'agendada', label: 'Prova agendada' },
    { id: 'conquistada', label: 'Conquistada' },
  ];
  const CAT_OUT = ['Moradia', 'Alimentação', 'Transporte', 'Contas', 'Saúde', 'Educação', 'Lazer', 'Compras', 'Família', 'Outros'];
  const CAT_IN = ['Salário', 'Trabalho extra', 'Bolsa/auxílio', 'Presente', 'Outros'];

  const C = {
    APP_STATUS, CONC_STATUS, PATHS, CRITERIA, ITEM_KINDS, CERT_STATUS, CAT_OUT, CAT_IN,
    money(v) { return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); },

    // ---------- candidaturas ----------
    appsSentInWeek(k = D.today()) {
      const days = D.weekDays(k);
      return S().career.apps.filter(a => a.appliedAt && a.appliedAt >= days[0] && a.appliedAt <= days[6]).length;
    },
    funnel() {
      const out = {}; APP_STATUS.forEach(s => { out[s.id] = 0; });
      S().career.apps.forEach(a => { out[a.status] = (out[a.status] || 0) + 1; });
      return out;
    },
    // Próximos passos de carreira com data (vagas, concursos, certificações), em ordem.
    upcoming(limit = 6) {
      const today = D.today(), list = [];
      for (const a of S().career.apps) if (a.nextDate && a.status !== 'encerrada') list.push({ date: a.nextDate, text: `${a.nextStep || 'Próximo passo'} · ${a.company}`, href: '#/carreira/vagas' });
      for (const c of S().career.concursos) {
        if (['descartado', 'resultado'].includes(c.status)) continue;
        if (c.regEnd && c.status === 'acompanhando') list.push({ date: c.regEnd, text: `Fim das inscrições · ${c.org}`, href: '#/carreira/vagas' });
        if (c.examDate) list.push({ date: c.examDate, text: `Prova · ${c.org}`, href: '#/carreira/vagas' });
      }
      for (const c of S().career.certs) if (c.targetDate && c.status !== 'conquistada') list.push({ date: c.targetDate, text: `Certificação · ${c.name}`, href: '#/carreira/certificacoes' });
      return list.filter(x => x.date >= D.add(today, -1)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit);
    },

    // ---------- caminhos ----------
    weight(id) { return Number(S().career.weights[id]) || 2; },
    pathScore(p) {
      let tot = 0, wsum = 0;
      for (const c of CRITERIA) { const v = Number((p.scores || {})[c.id]); if (v) { tot += v * C.weight(c.id); wsum += C.weight(c.id); } }
      return wsum ? Math.round(tot / wsum * 20) : null; // 0–100
    },
    // Evidências vindas das vagas que a própria pessoa salvou.
    pathEvidence(name) {
      const apps = S().career.apps.filter(a => a.path === name);
      if (!apps.length) return null;
      const remote = apps.filter(a => a.mode === 'remoto' || a.mode === 'hibrido').length;
      const sal = apps.map(a => Number(a.salary)).filter(v => v > 0);
      return { n: apps.length, remotePct: Math.round(remote / apps.length * 100), salAvg: sal.length ? sal.reduce((x, y) => x + y) / sal.length : null, salN: sal.length };
    },

    // ---------- estudos ----------
    trackItems(t) { return t.modules.flatMap(m => m.items); },
    trackProgress(t) {
      const it = C.trackItems(t);
      return it.length ? Math.round(it.filter(i => i.status === 'done').length / it.length * 100) : 0;
    },
    studyMinutesInWeek(k = D.today()) {
      const days = D.weekDays(k);
      return S().career.studyLog.filter(l => l.date >= days[0] && l.date <= days[6]).reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    },
    studyWeeks(n = 8) {
      const out = [];
      for (let i = n - 1; i >= 0; i--) { const m = D.add(D.monday(), -7 * i); out.push({ monday: m, minutes: C.studyMinutesInWeek(m) }); }
      return out;
    },
    // Próximo item: o que está em andamento; senão o primeiro pendente da primeira trilha não concluída.
    nextStudy() {
      for (const t of S().career.tracks) for (const m of t.modules) for (const i of m.items) if (i.status === 'doing') return { track: t, module: m, item: i };
      for (const t of S().career.tracks) for (const m of t.modules) for (const i of m.items) if (i.status !== 'done') return { track: t, module: m, item: i };
      return null;
    },
    certProgress(c) {
      if (c.status === 'conquistada') return 100;
      const t = c.topics || [];
      return t.length ? Math.round(t.filter(x => x.done).length / t.length * 100) : 0;
    },

    // ---------- finanças ----------
    txIn(ym) { return S().finance.tx.filter(t => t.date.startsWith(ym)); },
    monthSummary(ym = D.month()) {
      const tx = C.txIn(ym);
      const inc = tx.filter(t => t.type === 'in').reduce((s, t) => s + Number(t.amount), 0);
      const out = tx.filter(t => t.type === 'out').reduce((s, t) => s + Number(t.amount), 0);
      const byCat = {};
      tx.filter(t => t.type === 'out').forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + Number(t.amount); });
      return { inc, out, net: inc - out, byCat, count: tx.length, savedPct: inc > 0 ? Math.round((inc - out) / inc * 100) : null };
    },
    lastMonths(n = 6) {
      const out = [], now = new Date();
      for (let i = n - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); const ym = D.key(d).slice(0, 7); out.push({ ym, ...C.monthSummary(ym) }); }
      return out;
    },
    // Média de despesas dos meses que têm registro (até 3 meses), para sugerir a reserva.
    avgMonthlyExpense() {
      const ms = C.lastMonths(4).slice(0, 3).filter(m => m.out > 0);
      return ms.length ? ms.reduce((s, m) => s + m.out, 0) / ms.length : null;
    },
    goalSaved(g) { return (g.deposits || []).reduce((s, d) => s + Number(d.amount), 0); },
  };

  window.C = C;
})();
