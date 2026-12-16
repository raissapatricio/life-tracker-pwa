/* Lógica de saúde: água, peso (ritmo seguro), atividade e alimentação.
   Tudo calculado só a partir do que a usuária registra. Nenhum dado nutricional embutido. */
(function () {
  const { D, uid } = UI;
  const S = () => Store.state;

  const MEALS = [
    { id: 'cafe', label: 'Café da manhã' },
    { id: 'almoco', label: 'Almoço' },
    { id: 'lanche', label: 'Lanches' },
    { id: 'jantar', label: 'Jantar' },
  ];
  const ACT_TYPES = {
    danca: { label: 'Dança', icon: 'heart' },
    caminhada: { label: 'Caminhada', icon: 'leaf' },
    casa: { label: 'Exercício em casa', icon: 'flame' },
    alongamento: { label: 'Alongamento', icon: 'sparkle' },
    outro: { label: 'Outro', icon: 'star' },
  };

  // Referências gerais usadas para o alerta de ritmo (não são prescrição):
  // perda sustentável costuma ser citada entre 0,5 e 1 kg/semana, ou até ~1% do peso por semana.
  const SAFE_MIN = 0.5, SAFE_MAX = 1.0, PCT_MAX = 0.01;

  const H = {
    MEALS, ACT_TYPES, SAFE_MIN, SAFE_MAX,

    // ---------- água ----------
    waterOn(k = D.today()) { return (S().water.log[k] || []).reduce((a, b) => a + b, 0); },
    addWater(ml, k = D.today()) { Store.update(s => { (s.water.log[k] = s.water.log[k] || []).push(ml); }); },
    undoWater(k = D.today()) {
      Store.update(s => { const l = s.water.log[k]; if (l && l.length) l.pop(); if (l && !l.length) delete s.water.log[k]; });
    },

    // ---------- peso ----------
    weights() { return S().body.weights.slice().sort((a, b) => a.date.localeCompare(b.date)); },
    latest() { const w = H.weights(); return w.length ? w[w.length - 1] : null; },
    startWeight() { const st = S().body.setup; if (st && st.weight) return st.weight; const w = H.weights(); return w.length ? w[0].kg : null; },
    goal() { const st = S().body.setup; return st ? st.goal : null; },

    // Tendência em kg/semana por regressão linear dos últimos 28 dias (positivo = perdendo).
    weeklyRate() {
      const since = D.add(D.today(), -28);
      const ws = H.weights().filter(w => w.date >= since);
      if (ws.length < 2) return null;
      const span = D.diff(ws[0].date, ws[ws.length - 1].date);
      if (span < 7) return null;
      const xs = ws.map(w => D.diff(ws[0].date, w.date)), ys = ws.map(w => w.kg);
      const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
      let num = 0, den = 0;
      for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
      if (!den) return null;
      return -(num / den) * 7;
    },
    pace() {
      const rate = H.weeklyRate(), cur = H.latest();
      if (rate === null || !cur) return { level: 'none' };
      const pct = rate / cur.kg;
      if (rate > SAFE_MAX + 0.05 || pct > PCT_MAX + 0.001) return { level: 'fast', rate, pct };
      if (rate >= SAFE_MIN - 0.05) return { level: 'ok', rate, pct };
      if (rate > -0.15) return { level: 'stable', rate, pct };
      return { level: 'gain', rate, pct };
    },
    // Estimativa de data em ritmo seguro (intervalo, nunca uma promessa).
    projection() {
      const cur = H.latest(), goal = H.goal();
      if (!cur || !goal || cur.kg <= goal) return null;
      const rem = cur.kg - goal;
      return { remaining: rem, slow: D.add(D.today(), Math.round(rem / SAFE_MIN * 7)), fast: D.add(D.today(), Math.round(rem / SAFE_MAX * 7)) };
    },
    // Marcos a cada 5 kg perdidos: viram pequenas vitórias automaticamente.
    checkMilestones() {
      const start = H.startWeight(), cur = H.latest();
      if (!start || !cur) return null;
      const lost = start - cur.kg;
      let hit = null;
      Store.update(s => {
        for (let m = 5; m <= lost + 1e-9; m += 5) {
          if (!s.body.milestonesHit.includes(m)) {
            s.body.milestonesHit.push(m);
            s.wins.push({ id: uid(), date: cur.date, area: 'saude', text: `Marco: ${m} kg a menos desde o início` });
            hit = m;
          }
        }
      });
      return hit;
    },

    // ---------- atividade ----------
    actsOn(k) { return S().activity.log.filter(a => a.date === k); },
    weekActivity(k = D.today()) {
      const days = D.weekDays(k);
      const acts = S().activity.log.filter(a => a.date >= days[0] && a.date <= days[6]);
      return { days: new Set(acts.map(a => a.date)).size, minutes: acts.reduce((s, a) => s + (Number(a.minutes) || 0), 0), count: acts.length };
    },
    weeklySeries(n = 8) {
      const out = [];
      for (let i = n - 1; i >= 0; i--) {
        const m = D.add(D.monday(), -7 * i);
        const w = H.weekActivity(m);
        out.push({ monday: m, ...w });
      }
      return out;
    },
    activeDaysIn(ym) { return new Set(S().activity.log.filter(a => a.date.startsWith(ym)).map(a => a.date)); },
    // Semanas seguidas batendo a meta de dias (a semana atual só conta se já bateu).
    weekStreak() {
      const goal = S().activity.weeklyDays;
      let n = 0, m = D.monday();
      if (H.weekActivity(m).days >= goal) n++;
      m = D.add(m, -7);
      for (let i = 0; i < 104; i++) { if (H.weekActivity(m).days >= goal) { n++; m = D.add(m, -7); } else break; }
      return n;
    },

    // ---------- alimentação ----------
    foodOn(k) { return S().food.entries[k] || []; },
    // Soma só os itens que têm o valor preenchido; informa quantos ficaram sem dado.
    totals(items) {
      const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, known: 0, unknown: 0, has: {} };
      for (const it of items) {
        const q = Number(it.qty) || 1;
        if (it.kcal === '' || it.kcal === null || it.kcal === undefined) { t.unknown++; continue; }
        t.known++;
        t.kcal += Number(it.kcal) * q;
        for (const m of ['protein', 'carbs', 'fat']) if (it[m] !== '' && it[m] != null) { t[m] += Number(it[m]) * q; t.has[m] = true; }
      }
      return t;
    },
    loggedDaysInWeek(k = D.today()) { return D.weekDays(k).filter(d => H.foodOn(d).length).length; },
  };

  window.H = H;
})();
