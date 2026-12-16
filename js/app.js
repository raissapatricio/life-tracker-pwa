/* Roteador, navegação, onboarding e inicialização. */
(function () {
  const { D, esc, icon, toast, uid } = UI;

  const NAV = [
    { path: '', label: 'Início', icon: 'home', page: 'dashboard' },
    { path: 'agenda', label: 'Agenda', icon: 'calendar', page: 'agenda' },
    { path: 'saude', label: 'Saúde', icon: 'heart', page: 'health' },
    { path: 'carreira', label: 'Carreira', icon: 'briefcase', page: 'career' },
    { path: 'mais', label: 'Mais', icon: 'more', page: 'more' },
  ];
  const ROUTES = { '': 'dashboard', semana: 'week', habitos: 'habits', agenda: 'agenda', saude: 'health', carreira: 'career', metas: 'goals', mandarim: 'mandarin', conquistas: 'achievements', reset: 'reset', retrospectiva: 'retro', vision: 'vision', mais: 'more' };
  const imgCache = new Map();

  function parseHash() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    return { path: parts[0] || '', param: parts[1] ? decodeURIComponent(parts[1]) : null };
  }

  function shell() {
    const navLinks = (cls) => NAV.map(n => `<a href="#/${n.path}" data-path="${n.path}" class="${cls}">${icon(n.icon)}<span>${n.label}</span></a>`).join('');
    document.getElementById('app').innerHTML = `
      <div class="app">
        <aside class="sidebar" aria-label="Navegação">
          <div class="brand"><div class="logo">${L.year()}</div><div class="logo-sub">${esc(L.appName())}</div></div>
          ${NAV.slice(0, 1).map(n => `<a href="#/${n.path}" data-path="${n.path}">${icon(n.icon)}${n.label}</a>`).join('')}
          <a href="#/semana" data-path="semana">${icon('list')}Minha semana</a>
          <a href="#/habitos" data-path="habitos">${icon('habits')}Hábitos</a>
          ${NAV.slice(1, 4).map(n => `<a href="#/${n.path}" data-path="${n.path}">${icon(n.icon)}${n.label}</a>`).join('')}
          <a href="#/metas" data-path="metas">${icon('target')}Metas</a>
          <a href="#/mandarim" data-path="mandarim">${icon('quote')}Mandarim</a>
          <a href="#/conquistas" data-path="conquistas">${icon('star')}Conquistas</a>
          <a href="#/retrospectiva" data-path="retrospectiva">${icon('clock')}Retrospectiva</a>
          <a href="#/vision" data-path="vision">${icon('vision')}Vision board</a>
          <a href="#/mais" data-path="mais">${icon('settings')}Dados e ajustes</a>
          <div class="side-foot">“Consistência não significa perfeição.”</div>
        </aside>
        <main class="main" id="view" tabindex="-1"></main>
        <nav class="bottom-nav" aria-label="Navegação principal">${navLinks('')}</nav>
      </div>`;
  }

  function highlight(path) {
    const mobile = window.innerWidth < 900;
    const active = mobile && ['vision', 'habitos', 'semana', 'metas', 'mandarim', 'conquistas', 'reset', 'retrospectiva'].includes(path) ? 'mais' : path;
    document.querySelectorAll('[data-path]').forEach(a => {
      const on = a.dataset.path === active;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function render(keepScroll = false) {
    const { path, param } = parseHash();
    const pageName = ROUTES[path];
    const view = document.getElementById('view');
    if (!view) return;
    const y = window.scrollY;
    if (!pageName) { location.hash = '#/'; return; }
    view.onclick = view.onsubmit = view.onkeydown = null; // cada tela define seus próprios handlers
    try {
      Pages[pageName].render(view, param);
      document.title = `${Pages[pageName].title} · ${L.appName()}`;
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="card"><h3>Algo deu errado nesta tela.</h3><p class="small muted">Seus dados estão salvos. Tente recarregar a página. Se o erro continuar, exporte um backup em Mais.</p><pre class="tiny muted" style="white-space:pre-wrap">${esc(e.message)}</pre><button class="btn sm" onclick="location.reload()">Recarregar</button></div>`;
    }
    highlight(path);
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
    clearTimeout(achTimer); achTimer = setTimeout(announceAchievements, 400);
  }

  // Avisa conquistas recém-desbloqueadas (sem enxurrada: no máximo duas por vez).
  let achTimer;
  function announceAchievements() {
    if (!Store.state || !Store.state.onboarded) return;
    const fresh = G.check();
    fresh.slice(0, 2).forEach((a, i) => setTimeout(() => toast(`Conquista desbloqueada: ${a.title}`, 'ok'), i * 900));
    if (fresh.length > 2) setTimeout(() => toast(`E mais ${fresh.length - 2}. Veja em Conquistas.`, 'ok'), 1800);
  }

  // ---------------- onboarding ----------------
  function onboarding() {
    const BRIEF = Pages.goals.BRIEF, PRIO = Pages.goals.PRIO;
    document.getElementById('app').innerHTML = `
      <div class="onb">
        <div class="eyebrow">Boas-vindas</div>
        <h1>Seu próximo ano começa aqui</h1>
        <p class="lede">Metas, hábitos, agenda e saúde num só lugar, no seu ritmo. Consistência não significa perfeição.</p>
        <form novalidate class="card" data-onb>
          <div class="field"><label for="o_name">Como quer ser chamada(o)?</label><input class="input" id="o_name" name="name" maxlength="40" placeholder="Seu nome ou apelido"></div>
          <div class="form-row">
            <div class="field"><label for="o_year">Ano de foco</label><input class="input" id="o_year" name="year" type="number" min="2024" max="2100" value="${L.defaultYear()}" inputmode="numeric"></div>
            <div class="field"><label for="o_app">Nome do seu ano (opcional)</label><input class="input" id="o_app" name="appName" maxlength="40" placeholder="Ex.: Ano da virada"></div>
          </div>
          <span class="hint small muted" style="display:block;margin:-6px 0 8px">Dá para mudar depois em Mais → Perfil e preferências.</span>
          <h3 style="margin:18px 0 6px">Sua rotina fixa (opcional)</h3>
          <p class="small muted">Um compromisso que se repete toda semana, como trabalho ou aula. Outros você adiciona depois na Agenda.</p>
          <div class="field"><label for="o_rt">Compromisso</label><input class="input" id="o_rt" name="rt_title" maxlength="80" placeholder="Ex.: Trabalho"></div>
          <div class="field"><label>Dias</label><div class="chip-select">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" name="rt_days" value="${d}"><span>${D.wd[d]}</span></label>`).join('')}</div></div>
          <div class="form-row"><div class="field"><label for="o_rs">Início</label><input class="input" id="o_rs" type="time" name="rt_start"></div><div class="field"><label for="o_re">Fim</label><input class="input" id="o_re" type="time" name="rt_end"></div></div>
          <span class="err small" data-rt-err style="color:var(--err)"></span>
          <h3 style="margin:18px 0 6px">Suas metas para o ano</h3>
          <p class="small muted">Sugestões para começar. Desmarque o que não quiser agora: dá para editar e adicionar depois.</p>
          <div class="suggest-list">${BRIEF.map((b, i) => `<label><input type="checkbox" name="g" value="${i}" checked><span><b class="small">${esc(b.title)}</b><br><span class="tiny muted">${PRIO[b.priority].label}</span></span></label>`).join('')}</div>
          <div class="info-box" style="margin:14px 0">Seus dados ficam só neste aparelho. Nada é enviado para a internet. Em “Mais”, você exporta backups.</div>
          <button class="btn block" type="submit">Começar minha jornada</button>
        </form>
      </div>`;
    document.querySelector('[data-onb]').onsubmit = e => {
      e.preventDefault();
      const f = e.target;
      const rt = { title: f.rt_title.value.trim(), days: [...f.querySelectorAll('[name=rt_days]:checked')].map(i => Number(i.value)), start: f.rt_start.value, end: f.rt_end.value };
      const rtAny = rt.title || rt.days.length || rt.start || rt.end;
      const rtErr = !rtAny ? '' : !rt.title ? 'Dê um nome ao compromisso.' : !rt.days.length ? 'Escolha pelo menos um dia.' : !rt.start || !rt.end ? 'Preencha início e fim.' : rt.end <= rt.start ? 'O fim precisa ser depois do início.' : '';
      f.querySelector('[data-rt-err]').textContent = rtErr;
      if (rtErr) return;
      const yr = Number(f.year.value);
      if (!yr || yr < 2024 || yr > 2100) { toast('Informe um ano de foco válido.', 'error'); f.year.focus(); return; }
      const sel = [...f.querySelectorAll('[name=g]:checked')].map(i => BRIEF[i.value]);
      Store.update(s => {
        s.profile.name = f.name.value.trim();
        s.settings.year = yr;
        s.settings.appName = f.appName.value.trim();
        sel.forEach(b => s.goals.push({ id: uid(), createdAt: new Date().toISOString(), status: 'active', progress: 0, quarters: [], milestones: [], why: '', targetDate: '', ...b }));
        s.onboarded = true;
      });
      if (rtAny) Store.update(s => s.events.push({ id: uid(), title: rt.title, area: 'trabalho', repeat: 'weekly', days: rt.days, date: D.today(), start: rt.start, end: rt.end, until: '', notes: '' }));
      Store.saveNow();
      toast('Tudo pronto. Um passo de cada vez.', 'ok');
      location.hash = '#/';
      start();
    };
  }

  function start() {
    shell();
    render();
  }

  // ---------------- tema ----------------
  const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const mode = (Store.state && Store.state.settings.theme) || localStorage.getItem('glowup-theme') || 'auto';
    const dark = mode === 'dark' || (mode === 'auto' && darkMQ.matches);
    const palette = (Store.state && Store.state.settings.palette) || localStorage.getItem('glowup-palette') || 'rosa';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.palette = palette;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--cream').trim() || (dark ? '#171112' : '#faf6f1');
    try { localStorage.setItem('glowup-theme', mode); localStorage.setItem('glowup-palette', palette); } catch { /* sem localStorage: segue só com o estado */ }
  }
  darkMQ.addEventListener && darkMQ.addEventListener('change', () => { applyTheme(); if (Store.state && Store.state.onboarded) render(true); });

  const App = {
    applyTheme,
    setTheme(mode) {
      Store.update(s => { s.settings.theme = mode; });
      applyTheme();
      render(true);
    },
    setPalette(p) {
      Store.update(s => { s.settings.palette = p; });
      applyTheme();
      render(true);
    },
    PALETTES: [
      ['rosa', 'Rosa queimado', '#c48b8b', '#7b2d3b'], ['lavanda', 'Lavanda', '#a593c9', '#5b3a8a'], ['salvia', 'Sálvia', '#93ad98', '#3f5e48'],
      ['oceano', 'Oceano', '#8fb0c9', '#234e70'], ['terracota', 'Terracota', '#d39a7c', '#8a3f22'], ['neutro', 'Neutro', '#a8a29c', '#3a3632'],
    ],
    async boot() {
      document.getElementById('app').innerHTML = `<div class="loading"><div><div class="logo">·</div><div class="small muted">carregando sua jornada…</div></div></div>`;
      try {
        if (!Store.state) await Store.init();
      } catch (e) {
        console.error(e);
        document.getElementById('app').innerHTML = `<div class="loading"><div class="card" style="max-width:420px"><h3>Não consegui abrir seus dados.</h3><p class="small muted">O navegador pode estar em modo privado ou sem permissão de armazenamento. Tente em uma janela normal.</p></div></div>`;
        return;
      }
      applyTheme();
      if (!Store.state.onboarded) return onboarding();
      start();
      // registra o acesso depois de renderizar, para o Início ainda poder mostrar o "recomeço"
      setTimeout(() => { if (L.daysAway() < 3) App.markOpened(); }, 0);
    },
    refresh() { render(true); },
    rebuild() { shell(); render(true); },
    markOpened() { Store.update(s => { s.lastOpen = D.today(); }); },
    async hydrateImages(root) {
      for (const el of root.querySelectorAll('img[data-img]')) {
        const id = el.dataset.img;
        let url = imgCache.get(id);
        if (!url) { try { url = await Store.getImage(id); } catch { url = null; } if (url) imgCache.set(id, url); }
        if (url) el.src = url; else el.alt = 'Imagem não encontrada';
      }
    },
  };

  window.App = App;
  window.addEventListener('hashchange', () => { if (Store.state && Store.state.onboarded) render(); });
  // Redesenha ao girar o celular / redimensionar (gráficos usam a largura real), sem atrapalhar formulários abertos.
  let rz, lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { if (Math.abs(window.innerWidth - lastW) > 40 && !document.querySelector('.modal') && Store.state && Store.state.onboarded) { lastW = window.innerWidth; render(true); } }, 250);
  });
  window.addEventListener('beforeunload', () => Store.saveNow());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Store.saveNow(); });
  window.addEventListener('error', e => console.error('Erro:', e.message));
  document.addEventListener('DOMContentLoaded', App.boot);
})();
