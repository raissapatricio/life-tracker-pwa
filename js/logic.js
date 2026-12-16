/* Regras de negócio compartilhadas entre as telas (cálculos sobre os dados registrados). */
(function () {
  const { D } = UI;
  const S = () => Store.state;

  const DEFAULT_NAME = 'Life Tracker';
  // Ano de foco padrão: em dezembro já sugere o ano seguinte.
  const defaultYear = () => { const n = new Date(); return n.getMonth() === 11 ? n.getFullYear() + 1 : n.getFullYear(); };

  const L = {
    DEFAULT_NAME, defaultYear,
    year() { return Number(S().settings.year) || defaultYear(); },
    appName() { return (S().settings.appName || '').trim() || DEFAULT_NAME; },
    yearStart() { return `${L.year()}-01-01`; },
    yearEnd() { return `${L.year()}-12-31`; },
    // ---------- hábitos ----------
    isResetDay(k) { return !!(S().reset && S().reset.days[k]); },
    isScheduled(h, k) {
      if (k < (h.startDate || h.createdAt.slice(0, 10))) return false;
      return (h.days || [0, 1, 2, 3, 4, 5, 6]).includes(D.weekday(k));
    },
    activeHabits() { return S().habits.filter(h => !h.archived); },
    habitsFor(k) { return L.activeHabits().filter(h => L.isScheduled(h, k)); },
    habitStatus(hid, k) { return (S().habitLog[k] || {})[hid] || null; },

    // Sequência: conta dias programados cumpridos (inteiro ou versão mínima).
    // Hoje ainda em aberto não quebra a sequência.
    streak(h) {
      let k = D.today(), n = 0, guard = 0;
      if (!L.habitStatus(h.id, k)) k = D.add(k, -1);
      while (guard++ < 800) {
        if (k < (h.startDate || h.createdAt.slice(0, 10))) break;
        if (L.isScheduled(h, k)) { if (L.habitStatus(h.id, k)) n++; else if (!L.isResetDay(k)) break; }
        k = D.add(k, -1);
      }
      return n;
    },
    // Consistência dos últimos N dias: mais justa que streak, porque um dia perdido não zera nada.
    consistency(h, days = 30) {
      let sched = 0, done = 0;
      for (let i = 0; i < days; i++) {
        const k = D.add(D.today(), -i);
        if (i === 0 && !L.habitStatus(h.id, k)) continue; // hoje ainda não terminou
        if (L.isScheduled(h, k) && (L.habitStatus(h.id, k) || !L.isResetDay(k))) { sched++; if (L.habitStatus(h.id, k)) done++; }
      }
      return sched ? Math.round(done / sched * 100) : null;
    },
    dayHabitPct(k) {
      const hs = L.habitsFor(k);
      if (!hs.length) return null;
      return Math.round(hs.filter(h => L.habitStatus(h.id, k)).length / hs.length * 100);
    },
    weekHabitStats(k = D.today()) {
      let sched = 0, done = 0;
      for (const d of D.weekDays(k)) {
        if (d > D.today()) break;
        for (const h of L.habitsFor(d)) { sched++; if (L.habitStatus(h.id, d)) done++; }
      }
      return { sched, done, pct: sched ? Math.round(done / sched * 100) : null };
    },

    // ---------- metas ----------
    goalProgress(g) {
      if (g.status === 'done') return 100;
      if (g.milestones && g.milestones.length) return Math.round(g.milestones.filter(m => m.done).length / g.milestones.length * 100);
      return Number(g.progress) || 0;
    },
    activeGoals() { return S().goals.filter(g => g.status !== 'paused'); },
    overallProgress() {
      const gs = L.activeGoals();
      if (!gs.length) return null;
      return Math.round(gs.reduce((a, g) => a + L.goalProgress(g), 0) / gs.length);
    },
    areaProgress(area) {
      const gs = L.activeGoals().filter(g => g.area === area);
      if (!gs.length) return null;
      return Math.round(gs.reduce((a, g) => a + L.goalProgress(g), 0) / gs.length);
    },
    monthFocus(ym = D.month()) { return S().monthFocus[ym] || { goalIds: [], note: '' }; },
    weekGoals(k = D.today()) { return S().weekGoals[D.monday(k)] || []; },

    // ---------- agenda ----------
    eventsOn(k) {
      const wd = D.weekday(k);
      return S().events.filter(e => {
        if (e.repeat === 'weekly') {
          if (!(e.days || []).includes(wd)) return false;
          if (e.date && k < e.date) return false;
          if (e.until && k > e.until) return false;
          if ((e.skip || []).includes(k)) return false;
          return true;
        }
        return e.date === k;
      }).sort((a, b) => (a.start || '99').localeCompare(b.start || '99'));
    },
    duration(e) {
      const a = D.toMin(e.start), b = D.toMin(e.end);
      return a !== null && b !== null && b > a ? b - a : 0;
    },
    dayLoad(k) {
      const ev = L.eventsOn(k).reduce((s, e) => s + L.duration(e), 0);
      return ev;
    },
    tasksOn(k) { return S().tasks.filter(t => t.date === k); },
    overdueTasks() { return S().tasks.filter(t => !t.done && t.date && t.date < D.today()); },
    weekAreaMinutes(k = D.today()) {
      const out = {};
      for (const d of D.weekDays(k)) for (const e of L.eventsOn(d)) {
        const a = e.area || 'outros';
        out[a] = (out[a] || 0) + L.duration(e);
      }
      return out;
    },
    upcoming(limit = 5) {
      const out = [], now = D.nowMin();
      for (let i = 0; i < 7 && out.length < limit; i++) {
        const k = D.add(D.today(), i);
        for (const e of L.eventsOn(k)) {
          if (i === 0 && e.end && D.toMin(e.end) < now) continue;
          out.push({ ...e, on: k });
          if (out.length >= limit) break;
        }
      }
      return out;
    },

    // ---------- presença ----------
    daysAway() {
      const lo = S().lastOpen;
      return lo ? D.diff(lo, D.today()) : 0;
    },
  };

  window.L = L;
})();
