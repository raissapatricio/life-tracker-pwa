(function () {
  const { D, esc, icon, toast, formModal, confirm, download } = UI;
  const S = () => Store.state;
  const fmtBytes = b => b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round(b / 1e3) + ' KB';

  window.Pages = window.Pages || {};
  Pages.more = {
    title: 'Mais',
    render(root) {
      const s = S();
      const counts = [
        ['metas', s.goals.length], ['hábitos', s.habits.length], ['atividades', s.events.length], ['tarefas', s.tasks.length], ['vitórias', s.wins.length], ['itens no vision board', s.vision.items.length],
      ];
      root.innerHTML = `
        <div class="page-head"><div><div class="eyebrow">Configurações e dados</div><h1>Mais</h1></div></div>
        <div class="grid g-2">
          <a class="card tinted" href="#/vision" style="text-decoration:none;color:inherit">
            <div class="row"><span style="color:var(--wine)">${icon('vision').replace('<svg', '<svg width="28" height="28"')}</span><div style="flex:1"><h3>Vision board ${L.year()}</h3><div class="small muted">Imagens, frases e objetivos.</div></div>${icon('chevR').replace('<svg', '<svg width="20" height="20"')}</div>
          </a>
          <a class="card" href="#/metas" style="text-decoration:none;color:inherit">
            <div class="row"><span style="color:var(--rose-deep);display:grid">${icon('target').replace('<svg', '<svg width="26" height="26"')}</span><div style="flex:1"><h3>Metas e Roadmap</h3><div class="small muted">Prioridades, etapas e planejamento por trimestre.</div></div>${icon('chevR').replace('<svg', '<svg width="20" height="20"')}</div>
          </a>
          ${[['mandarim', 'quote', 'Mandarim', 'Cartões com repetição espaçada, tons e gramática.'], ['conquistas', 'star', 'Conquistas', `Nível ${G.level().n} · ${G.level().name}. Medalhas e consistência.`], ['reset', 'leaf', 'Reset Day', 'Para dias difíceis: só o essencial, sem cobrança.'], ['retrospectiva', 'clock', 'Retrospectiva', 'Retrospectiva do mês e o quanto você já caminhou no ano.']].map(([p, ic, t, d]) => `<a class="card" href="#/${p}" style="text-decoration:none;color:inherit">
            <div class="row"><span style="color:var(--rose-deep);display:grid">${icon(ic).replace('<svg', '<svg width="26" height="26"')}</span><div style="flex:1"><h3>${t}</h3><div class="small muted">${d}</div></div>${icon('chevR').replace('<svg', '<svg width="20" height="20"')}</div>
          </a>`).join('')}
          <a class="card" href="#/habitos" style="text-decoration:none;color:inherit">
            <div class="row"><span style="color:var(--rose-deep);display:grid">${icon('habits').replace('<svg', '<svg width="26" height="26"')}</span><div style="flex:1"><h3>Hábitos</h3><div class="small muted">Semana, sequências, consistência e hábitos pausados.</div></div>${icon('chevR').replace('<svg', '<svg width="20" height="20"')}</div>
          </a>
          <a class="card" href="#/semana" style="text-decoration:none;color:inherit">
            <div class="row"><span style="color:var(--rose-deep);display:grid">${icon('list').replace('<svg', '<svg width="26" height="26"')}</span><div style="flex:1"><h3>Minha semana</h3><div class="small muted">Metas da semana, foco do mês, áreas, resumo e vitórias.</div></div>${icon('chevR').replace('<svg', '<svg width="20" height="20"')}</div>
          </a>
          <section class="card">
            <div class="card-head"><h3>Aparência</h3></div>
            <div class="theme-switch" role="radiogroup" aria-label="Tema">${[['auto', 'auto', 'Automático'], ['light', 'sun', 'Claro'], ['dark', 'moon', 'Escuro']].map(([v, ic, l]) => `<button role="radio" aria-checked="${(s.settings.theme || 'auto') === v}" class="${(s.settings.theme || 'auto') === v ? 'active' : ''}" data-theme-set="${v}">${icon(ic)}${l}</button>`).join('')}</div>
            <p class="tiny muted" style="margin-top:8px">Automático segue a configuração do seu celular ou computador.</p>
            <div class="small" style="font-weight:600;margin-top:14px">Paleta de cores</div>
            <div class="palette-grid" role="radiogroup" aria-label="Paleta de cores">${App.PALETTES.map(([id, label, a, b]) => `<button role="radio" aria-checked="${(s.settings.palette || 'rosa') === id}" class="${(s.settings.palette || 'rosa') === id ? 'active' : ''}" data-palette-set="${id}"><span class="sw"><i style="background:${a}"></i><i style="background:${b}"></i></span>${label}</button>`).join('')}</div>
          </section>
          <section class="card">
            <div class="card-head"><h3>Perfil e preferências</h3><button class="btn ghost sm" data-act="profile">${icon('edit')}Editar</button></div>
            <div class="small"><b>Nome:</b> ${esc(s.profile.name || '—')}</div>
            <div class="small"><b>Nome do app:</b> ${esc(L.appName())}</div>
            <div class="small"><b>Ano de foco:</b> ${L.year()}</div>
            <div class="small"><b>Limite de horas planejadas por dia:</b> ${s.settings.dailyHoursLimit}h</div>
            <div class="small"><b>Alerta de hábitos ativos acima de:</b> ${s.settings.maxHabitsHint}</div>
          </section>

          <section class="card">
            <div class="card-head"><h3>Seus dados</h3></div>
            <p class="small muted">Tudo fica salvo <b>somente neste navegador, neste aparelho</b> (${Store.backend === 'indexeddb' ? 'IndexedDB' : 'localStorage'}). Nada é enviado para servidores. Por isso, <b>exporte um backup</b> com frequência: se você limpar os dados do navegador ou trocar de celular, é o backup que salva seu histórico.</p>
            <div class="small" style="margin:8px 0">${counts.map(([l, n]) => `${n} ${l}`).join(' · ')}</div>
            <div class="small muted" data-usage>Calculando espaço usado…</div>
            <div class="row wrap" style="margin-top:12px">
              <button class="btn sm" data-act="export">${icon('download')}Exportar backup (JSON)</button>
              <label class="btn ghost sm" style="cursor:pointer">${icon('upload')}Importar backup<input type="file" accept="application/json,.json" data-import hidden></label>
            </div>
            ${s.lastBackup ? `<p class="tiny muted" style="margin-top:8px">Último backup: ${esc(D.fmt(s.lastBackup, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>` : `<p class="tiny" style="margin-top:8px;color:var(--rose-deep)">Você ainda não exportou nenhum backup.</p>`}
          </section>

          <section class="card">
            <div class="card-head"><h3>Sobre o app</h3></div>
            <p class="small muted">O ${esc(L.appName())} está sendo construído em fases. Disponível agora: Início, Minha semana, Vision board, Metas e Roadmap trimestral, Hábitos, Agenda, Saúde (alimentação, água, corpo e movimento) Carreira, Mandarim, Conquistas, Reset Day e Retrospectivas, com modo claro e escuro.</p>
            <p class="small muted">Próxima fase: um assistente que analisa seus registros e sugere ajustes.</p>
            <p class="tiny muted">Funciona offline e sem custo, sem assinaturas nem APIs pagas.</p>
          </section>

          <section class="card danger-zone">
            <div class="card-head"><h3>Apagar tudo</h3></div>
            <p class="small muted">Remove todos os dados deste aparelho. Exporte um backup antes.</p>
            <button class="btn danger sm" data-act="reset">${icon('trash')}Apagar todos os dados</button>
          </section>
        </div>`;

      Store.usage().then(u => { const el = root.querySelector('[data-usage]'); if (el) el.textContent = u ? `Espaço usado pelo app: ${fmtBytes(u.used)}` : ''; });

      root.onclick = async e => {
        const th = e.target.closest('[data-theme-set]');
        if (th) return App.setTheme(th.dataset.themeSet);
        const pl = e.target.closest('[data-palette-set]');
        if (pl) { App.setPalette(pl.dataset.paletteSet); return toast('Paleta aplicada.', 'ok'); }
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const act = b.dataset.act;
        if (act === 'profile') formModal({
          title: 'Perfil e preferências',
          values: { name: s.profile.name, appName: s.settings.appName, year: L.year(), dailyHoursLimit: s.settings.dailyHoursLimit, maxHabitsHint: s.settings.maxHabitsHint },
          fields: [
            { name: 'name', label: 'Como quer ser chamada(o)?', max: 40 },
            { name: 'appName', label: 'Nome do app / do seu ano', max: 40, placeholder: L.DEFAULT_NAME, hint: 'Aparece no menu e na aba do navegador. Vazio = "' + L.DEFAULT_NAME + '".' },
            { name: 'year', label: 'Ano de foco', type: 'number', min: 2024, max: 2100, step: 1, required: true, hint: 'Usado no vision board, no roadmap e na contagem de dias.' },
            { name: 'dailyHoursLimit', label: 'Avisar quando um dia passar de (horas planejadas)', type: 'number', min: 2, max: 16, step: 1, required: true },
            { name: 'maxHabitsHint', label: 'Avisar quando houver mais de (hábitos ativos)', type: 'number', min: 1, max: 20, step: 1, required: true },
          ],
          onSubmit(v) { Store.update(st => { st.profile.name = v.name; st.settings.appName = v.appName; st.settings.year = v.year; st.settings.dailyHoursLimit = v.dailyHoursLimit; st.settings.maxHabitsHint = v.maxHabitsHint; }); toast('Preferências salvas.', 'ok'); App.rebuild(); },
        });
        else if (act === 'export') {
          b.disabled = true; b.textContent = 'Preparando…';
          try {
            const json = await Store.exportJSON();
            download(`life-tracker-backup-${D.today()}.json`, json);
            Store.update(st => { st.lastBackup = D.today(); });
            toast('Backup exportado. Guarde em um lugar seguro (ex.: Google Drive).', 'ok');
          } catch (err) { console.error(err); toast('Não consegui gerar o backup.', 'error'); }
          App.refresh();
        } else if (act === 'reset') {
          if (!(await confirm('Apagar todos os dados?', 'Metas, hábitos, agenda, vitórias e imagens deste aparelho serão removidos. Isso não pode ser desfeito.', 'Apagar tudo', true))) return;
          await Store.reset(); toast('Dados apagados.'); location.hash = '#/'; App.boot();
        }
      };

      root.querySelector('[data-import]').onchange = async e => {
        const file = e.target.files[0];
        if (!file) return;
        if (!(await confirm('Importar backup?', 'Os dados atuais deste aparelho serão substituídos pelos do arquivo.', 'Importar'))) { e.target.value = ''; return; }
        try { await Store.importJSON(await file.text()); toast('Backup importado.', 'ok'); App.boot(); }
        catch (err) { toast(err.message, 'error'); }
        e.target.value = '';
      };
    },
  };
})();
