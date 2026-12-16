/* Ações de cadastro/edição reutilizadas em várias telas. */
(function () {
  const { D, uid, formModal, toast, areaOptions, modal, esc, icon } = UI;
  const S = () => Store.state;
  const refresh = () => window.App && App.refresh();

  const PRIORITIES = [
    { value: 'max', label: 'Prioridade máxima' },
    { value: 'mid', label: 'Prioridade intermediária' },
    { value: 'personal', label: 'Desenvolvimento pessoal' },
  ];
  const dayOptions = [1, 2, 3, 4, 5, 6, 0].map(d => ({ value: String(d), label: D.wd[d] }));
  const goalOptions = () => [{ value: '', label: '— nenhuma —' }, ...S().goals.filter(g => g.status !== 'done').map(g => ({ value: g.id, label: g.title }))];

  function choice(title, text, options) {
    return new Promise(resolve => {
      modal({
        title,
        html: `<p class="muted">${text}</p><div class="stack" style="margin-top:12px">${options.map((o, i) => `<button class="btn ${o.cls || 'ghost'} block" data-i="${i}">${esc(o.label)}</button>`).join('')}</div>`,
        onMount(body, close) {
          body.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { close(); resolve(options[b.dataset.i].value); });
        },
      });
    });
  }

  const A = {
    PRIORITIES, dayOptions, choice,

    // ---------------- metas ----------------
    editGoal(goal, preset = {}) {
      const isNew = !goal;
      const g = goal || {};
      formModal({
        title: isNew ? 'Nova meta' : 'Editar meta',
        intro: isNew ? 'Metas grandes viram ações pequenas: depois de salvar, quebre-a em etapas.' : '',
        values: { area: 'carreira', priority: 'max', status: 'active', progress: 0, quarters: [], ...g, ...preset, quarters: (g.quarters || preset.quarters || []).map(String) },
        fields: [
          { name: 'title', label: 'Meta', required: true, placeholder: 'Ex.: Conseguir um estágio remoto em dados', max: 140 },
          { name: 'area', label: 'Área', type: 'chips', options: areaOptions, required: true },
          { name: 'priority', label: 'Prioridade', type: 'select', options: PRIORITIES },
          { name: 'why', label: 'Por que isso importa para mim?', type: 'textarea', placeholder: 'Quando a motivação cair, você vai reler isto.', max: 1000 },
          { name: 'targetDate', label: 'Data alvo (opcional)', type: 'date', half: true, min: '2026-01-01', max: '2030-12-31' },
          { name: 'status', label: 'Situação', type: 'select', half: true, options: [{ value: 'active', label: 'Em andamento' }, { value: 'paused', label: 'Pausada' }, { value: 'done', label: 'Concluída' }] },
          { name: 'quarters', label: `Trimestres de ${L.year()} em que vou trabalhar nela`, type: 'multichips', options: [1, 2, 3, 4].map(q => ({ value: String(q), label: 'T' + q })) },
          { name: 'progress', label: 'Progresso manual (%)', type: 'number', min: 0, max: 100, step: 5, hint: 'Usado só enquanto a meta não tiver etapas. Com etapas, o progresso é calculado sozinho.' },
        ],
        onDelete: isNew ? null : () => {
          Store.update(s => {
            s.goals = s.goals.filter(x => x.id !== g.id);
            for (const m of Object.values(s.monthFocus)) m.goalIds = (m.goalIds || []).filter(id => id !== g.id);
            s.tasks.forEach(t => { if (t.goalId === g.id) t.goalId = ''; });
          });
          toast('Meta excluída.'); refresh();
        },
        onSubmit(v) {
          v.quarters = v.quarters.map(Number);
          v.progress = v.progress === '' ? 0 : v.progress;
          Store.update(s => {
            if (isNew) s.goals.push({ id: uid(), createdAt: new Date().toISOString(), milestones: [], ...v, completedAt: v.status === 'done' ? D.today() : null });
            else {
              const t = s.goals.find(x => x.id === g.id);
              if (v.status === 'done' && t.status !== 'done') t.completedAt = D.today();
              Object.assign(t, v);
            }
          });
          toast(isNew ? 'Meta criada. Agora divida em etapas.' : 'Meta atualizada.', 'ok');
          refresh();
        },
      });
    },

    // ---------------- hábitos ----------------
    editHabit(habit, preset = {}) {
      const isNew = !habit;
      const h = habit || {};
      const active = L.activeHabits().length;
      formModal({
        title: isNew ? 'Novo hábito' : 'Editar hábito',
        intro: isNew && active >= S().settings.maxHabitsHint
          ? `Você já tem ${active} hábitos ativos. Pesquisas sobre formação de hábitos e a sua própria experiência com constância sugerem: menos hábitos, mais bem cumpridos. Que tal pausar um antes?`
          : (isNew ? 'Comece pequeno. Um hábito que você cumpre em dia ruim vale mais que um perfeito que você abandona.' : ''),
        values: { area: 'saude', days: ['0', '1', '2', '3', '4', '5', '6'], ...preset, ...h, days: (h.days || preset.days || [0, 1, 2, 3, 4, 5, 6]).map(String) },
        fields: [
          { name: 'title', label: 'Hábito', required: true, placeholder: 'Ex.: Dançar 20 minutos', max: 100 },
          { name: 'minimal', label: 'Versão mínima (para dias difíceis)', placeholder: 'Ex.: Dançar 1 música', max: 100, hint: 'Cumprir a versão mínima também conta para a sequência.' },
          { name: 'area', label: 'Área', type: 'chips', options: areaOptions, required: true },
          { name: 'days', label: 'Dias da semana', type: 'multichips', options: dayOptions, required: true },
        ],
        onDelete: isNew ? null : () => {
          Store.update(s => {
            s.habits = s.habits.filter(x => x.id !== h.id);
            for (const day of Object.values(s.habitLog)) delete day[h.id];
          });
          toast('Hábito excluído.'); refresh();
        },
        onSubmit(v) {
          v.days = v.days.map(Number);
          Store.update(s => {
            if (isNew) s.habits.push({ id: uid(), createdAt: new Date().toISOString(), startDate: D.today(), archived: false, ...v });
            else Object.assign(s.habits.find(x => x.id === h.id), v);
          });
          toast(isNew ? 'Hábito criado.' : 'Hábito atualizado.', 'ok'); refresh();
        },
      });
    },

    // Ciclo: vazio → feito → versão mínima → vazio
    toggleHabit(hid, k, cycleMin = true) {
      const h = S().habits.find(x => x.id === hid);
      Store.update(s => {
        const day = s.habitLog[k] || (s.habitLog[k] = {});
        const cur = day[hid];
        if (!cur) day[hid] = 'done';
        else if (cur === 'done' && cycleMin && h && h.minimal) day[hid] = 'min';
        else delete day[hid];
        if (!Object.keys(day).length) delete s.habitLog[k];
      });
      const st = L.habitStatus(hid, k);
      if (st === 'min') toast('Versão mínima registrada. Isso também é constância.');
      refresh();
    },

    // ---------------- agenda ----------------
    editEvent(ev, preset = {}) {
      const isNew = !ev;
      const e = ev || {};
      const fields = [
        { name: 'title', label: 'Atividade', required: true, placeholder: 'Ex.: Estudar SQL', max: 100 },
        { name: 'area', label: 'Área', type: 'chips', options: [...areaOptions, { value: 'trabalho', label: 'Trabalho atual' }, { value: 'descanso', label: 'Descanso' }], required: true },
        { name: 'repeat', label: 'Repetição', type: 'chips', options: [{ value: 'once', label: 'Uma vez' }, { value: 'weekly', label: 'Toda semana' }] },
        { name: 'date', label: 'Data (ou início da repetição)', type: 'date', required: true },
        { name: 'days', label: 'Dias (se repetir toda semana)', type: 'multichips', options: dayOptions, validate: (v, all) => all.repeat === 'weekly' && !v.length ? 'Escolha ao menos um dia.' : null },
        { name: 'start', label: 'Início', type: 'time', required: true, half: true },
        { name: 'end', label: 'Fim', type: 'time', required: true, half: true, validate: (v, all) => all.start && v && v <= all.start ? 'O fim precisa ser depois do início.' : null },
        { name: 'until', label: 'Repetir até (opcional)', type: 'date', validate: (v, all) => v && all.date && v < all.date ? 'Precisa ser depois da data de início.' : null },
        { name: 'notes', label: 'Observações', type: 'textarea', max: 500 },
      ];
      formModal({
        title: isNew ? 'Nova atividade' : 'Editar atividade',
        values: { area: 'estudos', repeat: 'once', date: D.today(), ...e, ...preset, days: (e.days || preset.days || []).map(String) },
        fields,
        onDelete: isNew ? null : async () => {
          let mode = 'all';
          if (e.repeat === 'weekly' && preset.on) {
            mode = await choice('Excluir atividade recorrente', 'Excluir só neste dia ou todas as repetições?', [
              { label: `Só em ${D.fmt(preset.on)}`, value: 'one' }, { label: 'Todas as repetições', value: 'all', cls: 'danger' },
            ]);
            if (!mode) return;
          }
          Store.update(s => {
            if (mode === 'one') { const t = s.events.find(x => x.id === e.id); t.skip = [...(t.skip || []), preset.on]; }
            else s.events = s.events.filter(x => x.id !== e.id);
          });
          toast('Atividade removida.'); refresh();
        },
        onSubmit(v) {
          v.days = v.repeat === 'weekly' ? v.days.map(Number) : [];
          if (v.repeat !== 'weekly') v.until = '';
          const data = { ...v };
          // aviso de conflito de horário (não bloqueia)
          const checkDay = v.repeat === 'weekly' ? null : v.date;
          if (checkDay) {
            const clash = L.eventsOn(checkDay).find(x => x.id !== e.id && x.start < v.end && v.start < x.end);
            if (clash) toast(`Atenção: conflita com "${clash.title}" (${clash.start}–${clash.end}).`, 'error');
          }
          Store.update(s => {
            if (isNew) s.events.push({ id: uid(), ...data });
            else Object.assign(s.events.find(x => x.id === e.id), data);
          });
          toast(isNew ? 'Atividade adicionada.' : 'Atividade atualizada.', 'ok'); refresh();
        },
      });
    },

    editTask(task, preset = {}) {
      const isNew = !task;
      const t = task || {};
      formModal({
        title: isNew ? 'Nova tarefa' : 'Editar tarefa',
        values: { area: 'carreira', date: D.today(), goalId: '', ...t, ...preset },
        fields: [
          { name: 'title', label: 'Tarefa', required: true, placeholder: 'Ex.: Atualizar o currículo', max: 140 },
          { name: 'area', label: 'Área', type: 'chips', options: areaOptions, required: true },
          { name: 'date', label: 'Data', type: 'date', hint: 'Deixe vazio para guardar sem data (caixa de entrada).' },
          { name: 'goalId', label: 'Ligada a qual meta?', type: 'select', options: goalOptions() },
        ],
        onDelete: isNew ? null : () => { Store.update(s => { s.tasks = s.tasks.filter(x => x.id !== t.id); }); toast('Tarefa excluída.'); refresh(); },
        onSubmit(v) {
          Store.update(s => {
            if (isNew) s.tasks.push({ id: uid(), done: false, createdAt: new Date().toISOString(), ...v });
            else Object.assign(s.tasks.find(x => x.id === t.id), v);
          });
          toast(isNew ? 'Tarefa adicionada.' : 'Tarefa atualizada.', 'ok'); refresh();
        },
      });
    },

    toggleTask(id) {
      Store.update(s => { const t = s.tasks.find(x => x.id === id); t.done = !t.done; t.doneAt = t.done ? D.today() : null; });
      refresh();
    },

    // ---------------- pequenas vitórias ----------------
    addWin(preset = {}) {
      formModal({
        title: 'Registrar uma pequena vitória',
        intro: 'Nada é pequeno demais: mandou um currículo, bebeu água, dançou uma música, explicou bem uma aula.',
        values: { date: D.today(), area: 'pessoal', ...preset },
        fields: [
          { name: 'text', label: 'O que você conquistou?', type: 'textarea', required: true, max: 400 },
          { name: 'area', label: 'Área', type: 'chips', options: areaOptions, required: true },
          { name: 'date', label: 'Quando', type: 'date', required: true, validate: v => v > D.today() ? 'Vitórias são de hoje ou do passado.' : null },
        ],
        onSubmit(v) {
          Store.update(s => s.wins.push({ id: uid(), ...v }));
          toast('Vitória registrada. Olha você construindo!', 'ok'); refresh();
        },
      });
    },
    deleteWin(id) { Store.update(s => { s.wins = s.wins.filter(w => w.id !== id); }); refresh(); },

    // ---------------- vision board ----------------
    editVision(item, type = 'quote') {
      const isNew = !item;
      const it = item || { type };
      const t = it.type;
      const fields = t === 'image'
        ? [{ name: 'text', label: 'Legenda (opcional)', max: 140 }, { name: 'area', label: 'Área', type: 'chips', options: areaOptions }]
        : [{ name: 'text', label: t === 'quote' ? 'Frase' : 'Objetivo', type: 'textarea', required: true, max: 300 }, { name: 'area', label: 'Área', type: 'chips', options: areaOptions }];
      const intro = t === 'image' && isNew ? `<div class="field"><label>Imagem <span style="color:var(--rose-deep)">*</span></label><input type="file" accept="image/*" class="input" data-file><span class="hint">A imagem é reduzida e guardada só no seu aparelho.</span></div>` : '';
      const close = formModal({
        title: isNew ? ({ image: 'Adicionar imagem', quote: 'Adicionar frase', goal: 'Adicionar objetivo' })[t] : 'Editar item',
        values: { area: 'pessoal', ...it },
        fields,
        onDelete: isNew ? null : async () => {
          if (it.imageId) await Store.deleteImage(it.imageId);
          Store.update(s => { s.vision.items = s.vision.items.filter(x => x.id !== it.id); }); refresh();
        },
        async onSubmit(v) {
          let imageId = it.imageId;
          if (t === 'image' && isNew) {
            const file = document.querySelector('[data-file]').files[0];
            if (!file) return 'Escolha uma imagem.';
            const dataUrl = await UI.compressImage(file);
            imageId = uid();
            await Store.putImage(imageId, dataUrl);
          }
          Store.update(s => {
            if (isNew) s.vision.items.push({ id: uid(), type: t, imageId, createdAt: new Date().toISOString(), ...v });
            else Object.assign(s.vision.items.find(x => x.id === it.id), v);
          });
          toast('Vision board atualizado.', 'ok'); refresh();
        },
      });
      if (intro) document.querySelector('.modal form').insertAdjacentHTML('afterbegin', intro);
      return close;
    },
  };

  window.A = A;
})();
