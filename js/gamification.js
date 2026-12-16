/* Gamificação gentil: XP e nível calculados a partir do que já foi registrado (nada se perde
   por faltar um dia), conquistas permanentes por categoria e histórico de dias ativos. */
(function () {
  const { D } = UI;
  const S = () => Store.state;

  const LEVEL_NAMES = ['Semente', 'Broto', 'Raiz', 'Folha', 'Botão', 'Flor', 'Jardim', 'Pomar', 'Floresta', 'Bosque'];
  const CATS = { saude: 'Saúde', estudos: 'Estudos', carreira: 'Carreira', financas: 'Finanças', pessoal: 'Desenvolvimento pessoal' };

  // ---------- contagens reaproveitadas ----------
  function counts() {
    const s = S();
    let habitDone = 0, habitMin = 0;
    for (const day of Object.values(s.habitLog)) for (const v of Object.values(day)) { if (v === 'min') habitMin++; else habitDone++; }
    const waterGoalDays = Object.keys(s.water.log).filter(k => H.waterOn(k) >= s.water.goal).length;
    const studyMin = s.career.studyLog.reduce((a, l) => a + Number(l.minutes || 0), 0);
    const mzMin = s.mandarin.sessions.reduce((a, l) => a + Number(l.minutes || 0), 0);
    const items = s.career.tracks.flatMap(t => C.trackItems(t));
    const sentApps = s.career.apps.filter(a => a.appliedAt).length;
    const bullets = s.portfolio.experiences.reduce((a, x) => a + (x.bullets || []).length, 0);
    const milestones = s.goals.reduce((a, g) => a + (g.milestones || []).filter(m => m.done).length, 0);
    const weekGoalsDone = Object.values(s.weekGoals).reduce((a, l) => a + l.filter(w => w.done).length, 0);
    const txByMonth = {}; s.finance.tx.forEach(t => { const m = t.date.slice(0, 7); txByMonth[m] = (txByMonth[m] || 0) + 1; });
    return { habitDone, habitMin, waterGoalDays, studyMin, mzMin, items, sentApps, bullets, milestones, weekGoalsDone, txByMonth };
  }

  function bestHabitStreak() {
    // melhor sequência atual entre os hábitos ativos
    return Math.max(0, ...L.activeHabits().map(h => L.streak(h)));
  }
  function reserveGoal() { return S().finance.goals.find(g => g.reserve); }

  // ---------- conquistas ----------
  const A = (id, cat, title, desc, test) => ({ id, cat, title, desc, test });
  const ACH = [
    A('agua1', 'saude', 'Primeiro gole', 'Registrar água pela primeira vez', () => Object.keys(S().water.log).length > 0),
    A('agua7', 'saude', 'Hidratada', 'Bater a meta de água em 7 dias', c => c.waterGoalDays >= 7),
    A('mov1', 'saude', 'Primeiro passo', 'Registrar a primeira atividade física', () => S().activity.log.length >= 1),
    A('mov10', 'saude', 'Em movimento', 'Registrar 10 atividades', () => S().activity.log.length >= 10),
    A('movweek', 'saude', 'Semana ativa', 'Bater a meta de dias ativos em uma semana', () => H.weeklySeries(52).some(w => w.days >= S().activity.weeklyDays)),
    A('mov4w', 'saude', 'Ritmo', 'Bater a meta de movimento 4 semanas seguidas', () => H.weekStreak() >= 4),
    A('diario7', 'saude', 'Conhecendo meus hábitos', 'Usar o diário alimentar em 7 dias', () => Object.keys(S().food.entries).length >= 7),
    A('peso1', 'saude', 'Ponto de partida', 'Registrar seu peso inicial', () => S().body.weights.length >= 1),
    A('peso5', 'saude', 'Primeiro marco', 'Alcançar o primeiro marco de 5 kg', () => S().body.milestonesHit.includes(5)),
    A('peso10', 'saude', 'Segundo marco', 'Alcançar o marco de 10 kg', () => S().body.milestonesHit.includes(10)),
    A('est1', 'estudos', 'Primeira sessão', 'Registrar uma sessão de estudo', () => S().career.studyLog.length >= 1),
    A('est10h', 'estudos', '10 horas', 'Somar 10 horas de estudo', c => c.studyMin + c.mzMin >= 600),
    A('item10', 'estudos', 'Dez passos', 'Concluir 10 itens de trilhas', c => c.items.filter(i => i.status === 'done').length >= 10),
    A('trilha', 'estudos', 'Trilha completa', 'Concluir uma trilha inteira', () => S().career.tracks.some(t => C.trackItems(t).length && C.trackProgress(t) === 100)),
    A('mz10', 'estudos', '你好!', 'Ter 10 cartões de mandarim', () => S().mandarin.cards.length >= 10),
    A('mz100', 'estudos', 'Cem palavras', 'Ter 100 cartões de mandarim', () => S().mandarin.cards.length >= 100),
    A('mzmature', 'estudos', 'Na memória', 'Ter 25 cartões maduros (21+ dias)', () => M.stats().mature >= 25),
    A('mz7', 'estudos', 'Uma semana de mandarim', 'Estudar mandarim 7 dias seguidos', () => M.streak() >= 7),
    A('cert', 'estudos', 'Certificada', 'Conquistar uma certificação', () => S().career.certs.some(c => c.status === 'conquistada')),
    A('vaga1', 'carreira', 'De olho', 'Salvar a primeira vaga', () => S().career.apps.length >= 1),
    A('cand1', 'carreira', 'Coragem', 'Enviar a primeira candidatura', c => c.sentApps >= 1),
    A('cand10', 'carreira', 'Persistência', 'Enviar 10 candidaturas', c => c.sentApps >= 10),
    A('proc', 'carreira', 'Em processo', 'Avançar para uma etapa de seleção', () => S().career.apps.some(a => ['processo', 'oferta'].includes(a.status) || (a.history || []).some(h => h.status === 'processo'))),
    A('cv', 'carreira', 'Currículo em dia', 'Registrar uma atualização do currículo', () => !!S().portfolio.cvUpdatedAt),
    A('bullets5', 'carreira', 'Evidências', 'Escrever 5 conquistas nas experiências', c => c.bullets >= 5),
    A('proj', 'carreira', 'No ar', 'Publicar um projeto', () => S().portfolio.projects.some(p => p.status === 'publicado')),
    A('fin1', 'financas', 'Primeiro lançamento', 'Registrar uma entrada ou despesa', () => S().finance.tx.length >= 1),
    A('fin15', 'financas', 'Mês no papel', 'Fazer 15 lançamentos em um mês', c => Object.values(c.txByMonth).some(n => n >= 15)),
    A('meta1', 'financas', 'Objetivo definido', 'Criar uma meta financeira', () => S().finance.goals.length >= 1),
    A('positivo', 'financas', 'Mês no azul', 'Fechar um mês com saldo positivo', () => C.lastMonths(12).some(m => m.inc > 0 && m.net > 0)),
    A('res25', 'financas', 'Reserva: 25%', 'Juntar 25% da reserva de emergência', () => { const g = reserveGoal(); return !!g && C.goalSaved(g) >= g.target * 0.25; }),
    A('res100', 'financas', 'Reserva completa', 'Completar a reserva de emergência', () => { const g = reserveGoal(); return !!g && C.goalSaved(g) >= g.target; }),
    A('win1', 'pessoal', 'Primeira vitória', 'Registrar uma pequena vitória', () => S().wins.length >= 1),
    A('win25', 'pessoal', 'Coleção de vitórias', 'Registrar 25 vitórias', () => S().wins.length >= 25),
    A('hab1', 'pessoal', 'Primeiro hábito', 'Criar um hábito', () => S().habits.length >= 1),
    A('streak7', 'pessoal', 'Sete dias', 'Manter um hábito por 7 dias seguidos', () => bestHabitStreak() >= 7),
    A('streak30', 'pessoal', 'Trinta dias', 'Manter um hábito por 30 dias seguidos', () => bestHabitStreak() >= 30),
    A('vision5', 'pessoal', 'Visão clara', 'Ter 5 itens no vision board', () => S().vision.items.length >= 5),
    A('reset1', 'pessoal', 'Recomeçar também conta', 'Usar o Reset Day em um dia difícil', () => Object.keys(S().reset.days).length >= 1),
    A('voltei', 'pessoal', 'Voltei', 'Retomar o app depois de alguns dias longe', () => !!S().gamification.returned),
    A('weekly4', 'pessoal', 'Ritual semanal', 'Fazer 4 revisões semanais', () => Object.keys(S().reviews.weekly).length >= 4),
    A('monthly1', 'pessoal', 'Olhando para trás', 'Fazer a primeira retrospectiva mensal', () => Object.keys(S().reviews.monthly).length >= 1),
  ];

  // ---------- XP e nível ----------
  function xp() {
    const s = S(), c = counts();
    let x = 0;
    x += c.habitDone * 10 + c.habitMin * 6;
    x += s.tasks.filter(t => t.done).length * 5;
    x += c.weekGoalsDone * 10 + c.milestones * 15;
    x += s.activity.log.length * 10 + c.waterGoalDays * 5 + Object.keys(s.food.entries).length * 5 + s.body.weights.length * 5;
    x += Math.floor((c.studyMin + c.mzMin) / 5) + s.mandarin.reviewLog.length;
    x += c.sentApps * 20 + s.portfolio.projects.filter(p => p.status === 'publicado').length * 50 + s.career.certs.filter(ce => ce.status === 'conquistada').length * 100;
    x += s.wins.length * 5 + Object.keys(s.reset.days).length * 10;
    x += Object.keys(s.reviews.weekly).length * 20 + Object.keys(s.reviews.monthly).length * 40;
    x += s.finance.tx.length;
    x += Object.keys(s.gamification.unlocked).length * 25;
    return x;
  }
  const threshold = n => 50 * n * (n - 1); // nível n começa em threshold(n): 0, 100, 300, 600, 1000…
  function level(total = xp()) {
    let n = 1; while (total >= threshold(n + 1)) n++;
    const from = threshold(n), to = threshold(n + 1);
    return { n, name: LEVEL_NAMES[n - 1] || `${LEVEL_NAMES[LEVEL_NAMES.length - 1]} ${n - LEVEL_NAMES.length + 1}`, xp: total, from, to, pct: Math.round((total - from) / (to - from) * 100) };
  }

  // ---------- dias ativos (qualquer registro conta) ----------
  function activeDays() {
    const s = S(), set = new Set();
    Object.entries(s.habitLog).forEach(([k, v]) => { if (Object.keys(v).length) set.add(k); });
    s.tasks.forEach(t => t.doneAt && set.add(t.doneAt));
    s.activity.log.forEach(a => set.add(a.date));
    Object.keys(s.food.entries).forEach(k => set.add(k));
    Object.keys(s.water.log).forEach(k => set.add(k));
    s.body.weights.forEach(w => set.add(w.date));
    s.career.studyLog.forEach(l => set.add(l.date));
    s.mandarin.reviewLog.forEach(r => set.add(r.date));
    s.mandarin.sessions.forEach(r => set.add(r.date));
    s.wins.forEach(w => set.add(w.date));
    s.finance.tx.forEach(t => set.add(t.date));
    Object.keys(s.reset.days).forEach(k => set.add(k));
    return set;
  }

  // Confere conquistas novas e as registra. Retorna as recém-desbloqueadas.
  let checking = false;
  function check() {
    if (checking || !S().onboarded) return [];
    checking = true;
    try {
      const c = counts(), unlocked = S().gamification.unlocked, fresh = [];
      for (const a of ACH) { if (unlocked[a.id]) continue; try { if (a.test(c)) fresh.push(a); } catch (e) { console.warn('conquista', a.id, e); } }
      if (fresh.length) Store.update(s => fresh.forEach(a => { s.gamification.unlocked[a.id] = D.today(); }));
      return fresh;
    } finally { checking = false; }
  }

  window.G = { ACH, CATS, xp, level, activeDays, check, threshold };
})();
