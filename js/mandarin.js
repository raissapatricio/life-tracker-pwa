/* Mandarim: utilitários de pinyin, repetição espaçada (SM-2 simplificado) e estatísticas. */
(function () {
  const { D, uid } = UI;
  const S = () => Store.state;
  const MD = () => S().mandarin;

  // ---------- pinyin ----------
  const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
  const UNMARK = {};
  for (const [v, m] of Object.entries(MARKS)) [...m].forEach((c, i) => { UNMARK[c] = [v, i + 1]; });

  // "ni3 hao3" -> "nǐ hǎo". Aceita v ou u: para ü; tom 5 ou 0 = neutro.
  function numToMarks(text) {
    return String(text).replace(/([a-zA-ZüÜ:]+?)([0-5])/g, (all, syl, tone) => {
      let s = syl.replace(/u:/g, 'ü').replace(/v/g, 'ü').replace(/U:/g, 'Ü').replace(/V/g, 'Ü');
      const n = Number(tone);
      if (!n || n === 5) return s;
      const low = s.toLowerCase();
      let idx = low.indexOf('a');
      if (idx < 0) idx = low.indexOf('e');
      if (idx < 0 && low.includes('ou')) idx = low.indexOf('o');
      if (idx < 0) { for (let i = low.length - 1; i >= 0; i--) if ('iouü'.includes(low[i])) { idx = i; break; } }
      if (idx < 0) return s;
      const v = low[idx], mark = MARKS[v][n - 1];
      const out = s[idx] === s[idx].toUpperCase() && s[idx] !== s[idx].toLowerCase() ? mark.toUpperCase() : mark;
      return s.slice(0, idx) + out + s.slice(idx + 1);
    });
  }
  // Forma comparável: minúsculas, sem espaços/apóstrofos, com marcas.
  const normPinyin = t => numToMarks(String(t).trim()).toLowerCase().replace(/[\s'’·-]+/g, '');
  const stripMarks = t => [...String(t)].map(c => (UNMARK[c] ? UNMARK[c][0] : UNMARK[c.toLowerCase()] ? UNMARK[c.toLowerCase()][0].toUpperCase() : c)).join('');
  const tonesOf = t => [...String(t)].map(c => UNMARK[c.toLowerCase()]).filter(Boolean).map(x => x[1]);

  // ---------- áudio (voz do próprio aparelho, quando houver) ----------
  function speak(text) {
    if (!('speechSynthesis' in window)) return false;
    const voices = speechSynthesis.getVoices();
    const v = voices.find(x => /zh[-_](CN|Hans)/i.test(x.lang)) || voices.find(x => /^zh/i.test(x.lang));
    if (!v) return false;
    const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.8;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    return true;
  }

  // ---------- repetição espaçada ----------
  // Notas: 0 = errei, 3 = difícil, 4 = bom, 5 = fácil.
  function schedule(card, grade) {
    const c = { ...card };
    c.ease = c.ease || 2.5;
    if (grade < 3) { c.reps = 0; c.interval = 1; c.lapses = (c.lapses || 0) + 1; }
    else {
      c.reps = (c.reps || 0) + 1;
      if (c.reps === 1) c.interval = grade === 5 ? 3 : 1;
      else if (c.reps === 2) c.interval = grade === 5 ? 7 : 4;
      else c.interval = Math.round((c.interval || 1) * c.ease * (grade === 3 ? 0.8 : grade === 5 ? 1.25 : 1));
      c.interval = Math.min(c.interval, 365);
    }
    c.ease = Math.max(1.3, c.ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
    c.due = D.add(D.today(), c.interval);
    c.lastReview = D.today();
    return c;
  }

  const M = {
    numToMarks, normPinyin, stripMarks, tonesOf, speak, schedule,
    hasVoice() { return 'speechSynthesis' in window && speechSynthesis.getVoices().some(v => /^zh/i.test(v.lang)); },
    isNew: c => !c.reps && !c.lastReview,
    dueCards() { const t = D.today(); return MD().cards.filter(c => !M.isNew(c) && c.due <= t); },
    newToday() { return MD().reviewLog.filter(r => r.date === D.today() && r.first).length; },
    newAvailable() { return Math.max(0, MD().newPerDay - M.newToday()); },
    queue() {
      const due = M.dueCards().sort((a, b) => a.due.localeCompare(b.due));
      const fresh = MD().cards.filter(M.isNew).sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || '')).slice(0, M.newAvailable());
      return [...due, ...fresh];
    },
    // Maduras = intervalo de 21 dias ou mais (já estão na memória de longo prazo).
    stats() {
      const cards = MD().cards;
      return {
        total: cards.length,
        fresh: cards.filter(M.isNew).length,
        learning: cards.filter(c => !M.isNew(c) && (c.interval || 0) < 21).length,
        mature: cards.filter(c => (c.interval || 0) >= 21).length,
        due: M.dueCards().length,
      };
    },
    studyDays() {
      const set = new Set(MD().reviewLog.map(r => r.date));
      MD().sessions.forEach(s => set.add(s.date));
      return set;
    },
    // Sequência de dias estudando; hoje ainda em aberto não quebra, e dias de Reset não contam contra.
    streak() {
      const days = M.studyDays();
      let k = D.today(), n = 0;
      if (!days.has(k)) k = D.add(k, -1);
      for (let i = 0; i < 1000; i++) {
        if (days.has(k)) n++;
        else if (!L.isResetDay(k)) break;
        k = D.add(k, -1);
      }
      return n;
    },
    minutesInWeek(k = D.today()) {
      const days = D.weekDays(k);
      const sess = MD().sessions.filter(s => s.date >= days[0] && s.date <= days[6]).reduce((a, s) => a + Number(s.minutes || 0), 0);
      return sess;
    },
    reviewsOn(k) { return MD().reviewLog.filter(r => r.date === k).length; },
    byHsk() {
      const out = {};
      for (const c of MD().cards) { const h = c.hsk || '—'; out[h] = out[h] || { total: 0, mature: 0 }; out[h].total++; if ((c.interval || 0) >= 21) out[h].mature++; }
      return out;
    },
    review(cardId, grade) {
      let first = false;
      Store.update(s => {
        const i = s.mandarin.cards.findIndex(c => c.id === cardId);
        const c = s.mandarin.cards[i];
        first = !c.reps && !c.lastReview;
        s.mandarin.cards[i] = schedule(c, grade);
        s.mandarin.reviewLog.push({ date: D.today(), cardId, grade, first });
      });
    },
    newCard(data) {
      return { id: uid(), createdAt: new Date().toISOString(), ease: 2.5, interval: 0, reps: 0, lapses: 0, due: D.today(), tags: '', hsk: '', ...data, pinyin: numToMarks(data.pinyin || '') };
    },
  };

  window.M = M;
})();
