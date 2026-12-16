/* Persistência local: IndexedDB (sem limite de 5 MB), com fallback para localStorage.
   Nada sai do aparelho. Imagens ficam numa store separada para manter o estado leve. */
(function () {
  const DB_NAME = 'glowup2027';
  const DB_VERSION = 1;
  const SCHEMA = 1;
  let db = null;
  let useLocal = false;
  let saveTimer = null;
  const listeners = new Set();

  function blankState() {
    return {
      schema: SCHEMA,
      createdAt: new Date().toISOString(),
      lastOpen: null,
      onboarded: false,
      profile: { name: '', phrase: 'Pequenos passos, todos os dias, constroem o ano que eu quero.' },
      settings: { focusAreas: [], maxHabitsHint: 6, dailyHoursLimit: 9, theme: 'auto', palette: 'rosa', appName: '', year: null },
      goals: [],
      quarters: { 1: {}, 2: {}, 3: {}, 4: {} },
      monthFocus: {},   // 'YYYY-MM' -> { goalIds: [], note: '' }
      weekGoals: {},    // 'YYYY-MM-DD' (segunda) -> [{id,text,done,goalId}]
      habits: [],
      habitLog: {},     // 'YYYY-MM-DD' -> { habitId: 'done' | 'min' }
      events: [],
      tasks: [],
      vision: { items: [] },
      wins: [],
      // ---- Fase 2: saúde ----
      food: {
        entries: {},      // 'YYYY-MM-DD' -> [{id, meal, name, qty, unit, kcal, protein, carbs, fat, foodId}]
        foods: [],        // catálogo próprio: {id, name, portion, kcal, protein, carbs, fat, source}
        favorites: [],    // refeições salvas: {id, name, meal, items: [...]}
        plan: {},         // 'YYYY-MM-DD' -> {cafe, almoco, lanche, jantar}
        shopping: [],     // {id, text, done}
        kcalRef: null,    // referência diária opcional (definida com profissional)
      },
      water: { goal: 2000, log: {} },   // log: 'YYYY-MM-DD' -> [ml, ml, ...]
      body: { setup: null, weights: [], measures: [], photos: [], milestonesHit: [] },
      activity: { log: [], weeklyDays: 3, weeklyMinutes: 60, saved: [] },
      // ---- Fase 3: carreira, estudos, portfólio e finanças ----
      career: {
        weeklyApps: 3,          // meta de candidaturas por semana
        apps: [],               // vagas: {id, company, role, level, path, salary, mode, requirements, match, link, appliedAt, status, nextStep, nextDate, notes, history}
        concursos: [],          // {id, org, role, board, salary, fee, regEnd, examDate, link, status, notes}
        paths: [],              // caminhos explorados: {id, name, scores: {criterio: 1-5}, notes}
        weights: {},            // peso de cada critério (1-3)
        tracks: [],             // trilhas: {id, name, modules: [{id, title, items: [{id, title, kind, status, link}]}]}
        studyLog: [],           // {id, date, trackId, minutes, note}
        weeklyStudyMinutes: 180,
        certs: [],              // {id, name, provider, status, targetDate, cost, prereqs, topics, links, mocks, notes}
      },
      portfolio: {
        experiences: [], projects: [], events: [], courses: [], skills: [], interview: [],
        checks: {},             // checklists de currículo, LinkedIn e GitHub
        cvUpdatedAt: '',
      },
      finance: {
        income: '', desired: '',
        tx: [],                 // {id, date, type: 'in'|'out', category, amount, desc}
        goals: [],              // {id, name, target, deadline, reserve, deposits: [{id, date, amount}]}
      },
      // ---- Fase 4: desenvolvimento pessoal ----
      mandarin: {
        cards: [],              // {id, hanzi, pinyin, meaning, type, hsk, tags, ease, interval, reps, lapses, due, createdAt}
        reviewLog: [],          // {date, cardId, grade}
        sessions: [],           // {id, date, minutes, note}
        grammar: [],            // {id, title, body, examples}
        newPerDay: 10,
        hskTarget: 1,
      },
      gamification: { unlocked: {} },   // conquistas: id -> data em que foi desbloqueada
      reset: { days: {} },              // 'YYYY-MM-DD' -> {mood, energy, note, essentials, reflection}
      reviews: { weekly: {}, monthly: {} },
    };
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB indisponível'));
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('images')) d.createObjectStore('images');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function idb(storeName, mode, fn) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const st = tx.objectStore(storeName);
      const r = fn(st);
      tx.oncomplete = () => resolve(r && r.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Transação abortada'));
    });
  }

  // Garante campos novos quando o esquema evoluir (migrações futuras entram aqui).
  function migrate(s) {
    const base = blankState();
    for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
    s.settings = Object.assign({}, base.settings, s.settings);
    s.profile = Object.assign({}, base.profile, s.profile);
    for (const q of [1, 2, 3, 4]) if (!s.quarters[q]) s.quarters[q] = {};
    for (const k of ['food', 'water', 'body', 'activity', 'career', 'portfolio', 'finance', 'mandarin', 'gamification', 'reset', 'reviews']) s[k] = Object.assign({}, base[k], s[k]);
    s.schema = SCHEMA;
    return s;
  }

  const Store = {
    state: null,
    backend: 'indexeddb',

    async init() {
      try {
        db = await openDB();
        const raw = await idb('kv', 'readonly', st => st.get('state'));
        Store.state = migrate(raw || blankState());
      } catch (e) {
        console.warn('Usando localStorage:', e);
        useLocal = true;
        Store.backend = 'localstorage';
        const raw = localStorage.getItem(DB_NAME);
        Store.state = migrate(raw ? JSON.parse(raw) : blankState());
      }
      // Pede ao navegador para não apagar os dados automaticamente.
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      return Store.state;
    },

    // Altera o estado e agenda a gravação.
    update(fn) {
      fn(Store.state);
      Store.scheduleSave();
      listeners.forEach(l => l());
    },

    scheduleSave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => Store.saveNow(), 250);
    },

    async saveNow() {
      clearTimeout(saveTimer);
      try {
        if (useLocal) localStorage.setItem(DB_NAME, JSON.stringify(Store.state));
        else await idb('kv', 'readwrite', st => st.put(Store.state, 'state'));
      } catch (e) {
        console.error(e);
        window.UI && UI.toast('Não consegui salvar. Verifique o espaço do navegador e exporte um backup.', 'error');
      }
    },

    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    // ---- imagens ----
    async putImage(id, dataUrl) {
      if (useLocal) { localStorage.setItem(DB_NAME + ':img:' + id, dataUrl); return; }
      await idb('images', 'readwrite', st => st.put(dataUrl, id));
    },
    async getImage(id) {
      if (useLocal) return localStorage.getItem(DB_NAME + ':img:' + id);
      return idb('images', 'readonly', st => st.get(id));
    },
    async deleteImage(id) {
      if (useLocal) { localStorage.removeItem(DB_NAME + ':img:' + id); return; }
      await idb('images', 'readwrite', st => st.delete(id));
    },
    async allImages() {
      const out = {};
      if (useLocal) {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k.startsWith(DB_NAME + ':img:')) out[k.slice((DB_NAME + ':img:').length)] = localStorage.getItem(k);
        }
        return out;
      }
      await new Promise((resolve, reject) => {
        const tx = db.transaction('images', 'readonly');
        const req = tx.objectStore('images').openCursor();
        req.onsuccess = () => { const c = req.result; if (c) { out[c.key] = c.value; c.continue(); } };
        tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
      });
      return out;
    },

    // ---- backup ----
    async exportJSON() {
      await Store.saveNow();
      const images = await Store.allImages();
      return JSON.stringify({ app: 'glowup2027', exportedAt: new Date().toISOString(), state: Store.state, images }, null, 2);
    },

    async importJSON(text) {
      let data;
      try { data = JSON.parse(text); } catch { throw new Error('Arquivo inválido: não é um JSON.'); }
      if (!data || data.app !== 'glowup2027' || !data.state) throw new Error('Este arquivo não é um backup do Life Tracker.');
      Store.state = migrate(data.state);
      await Store.saveNow();
      for (const [id, url] of Object.entries(data.images || {})) await Store.putImage(id, url);
      listeners.forEach(l => l());
    },

    async reset() {
      Store.state = blankState();
      if (useLocal) {
        Object.keys(localStorage).filter(k => k.startsWith(DB_NAME)).forEach(k => localStorage.removeItem(k));
      } else {
        await idb('images', 'readwrite', st => st.clear());
      }
      await Store.saveNow();
    },

    async usage() {
      if (navigator.storage && navigator.storage.estimate) {
        const e = await navigator.storage.estimate();
        return { used: e.usage || 0, quota: e.quota || 0 };
      }
      return null;
    },
  };

  window.Store = Store;
})();
