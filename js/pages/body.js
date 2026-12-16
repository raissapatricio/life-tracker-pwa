/* Corpo: peso, ritmo seguro, medidas e fotos de evolução. */
(function () {
  const { D, esc, icon, bar, empty, formModal, toast, uid, confirm, modal } = UI;
  const S = () => Store.state;
  const kg = v => Charts.fmtNum(v, 1) + ' kg';
  const MEASURES = [
    ['waist', 'Cintura'], ['hip', 'Quadril'], ['abdomen', 'Abdômen'], ['chest', 'Busto'], ['arm', 'Braço'], ['thigh', 'Coxa'],
  ];

  function setupModal(first) {
    const st = S().body.setup || {};
    formModal({
      title: first ? 'Seus dados iniciais' : 'Dados iniciais e meta',
      intro: first ? 'Esses dados ficam só neste aparelho.' : '',
      values: { height: st.height ?? '', weight: st.weight ?? '', goal: st.goal ?? '', date: st.date || D.today(), aspiration: st.aspiration ?? '' },
      fields: [
        { name: 'height', label: 'Altura (cm)', type: 'number', min: 120, max: 220, step: 1, required: true, half: true },
        { name: 'weight', label: 'Peso inicial (kg)', type: 'number', min: 30, max: 300, step: 0.1, required: true, half: true },
        { name: 'date', label: 'Data do peso inicial', type: 'date', required: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'goal', label: 'Meta aspiracional (kg)', type: 'number', min: 30, max: 300, step: 0.1, required: true, validate: (v, a) => v >= a.weight ? 'A meta precisa ser menor que o peso inicial.' : null },
        { name: 'aspiration', label: 'Data que você gostaria (opcional)', type: 'date', hint: 'Fica como inspiração, não como prazo. O app mostra o que é realista num ritmo seguro.' },
      ],
      onSubmit(v) {
        Store.update(s => {
          const isFirst = !s.body.setup;
          s.body.setup = v;
          // o peso inicial entra no histórico se ainda não houver registro naquela data
          if (isFirst && !s.body.weights.some(w => w.date === v.date)) s.body.weights.push({ id: uid(), date: v.date, kg: v.weight, note: 'peso inicial' });
        });
        toast('Dados salvos.', 'ok'); App.refresh();
      },
    });
  }

  function weightModal(entry) {
    const isNew = !entry, e = entry || {};
    formModal({
      title: isNew ? 'Registrar peso' : 'Editar registro',
      intro: isNew ? 'Dica: pese-se sempre no mesmo horário (ex.: ao acordar). O peso oscila de um dia para o outro; o que importa é a tendência.' : '',
      values: { date: D.today(), kg: H.latest() ? H.latest().kg : '', ...e },
      fields: [
        { name: 'kg', label: 'Peso (kg)', type: 'number', min: 30, max: 300, step: 0.1, required: true },
        { name: 'date', label: 'Data', type: 'date', required: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'note', label: 'Observação (opcional)', max: 120, placeholder: 'Ex.: período menstrual, dormi mal…' },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.body.weights = s.body.weights.filter(w => w.id !== e.id); }); App.refresh(); },
      onSubmit(v) {
        Store.update(s => {
          const same = s.body.weights.find(w => w.date === v.date && w.id !== e.id);
          if (same) s.body.weights = s.body.weights.filter(w => w !== same);
          if (isNew) s.body.weights.push({ id: uid(), ...v }); else Object.assign(s.body.weights.find(w => w.id === e.id), v);
        });
        const m = H.checkMilestones();
        toast(m ? `Marco alcançado: ${m} kg a menos! Registrei nas suas vitórias.` : 'Peso registrado.', 'ok');
        App.refresh();
      },
    });
  }

  function measureModal(entry) {
    const isNew = !entry, e = entry || {};
    formModal({
      title: isNew ? 'Registrar medidas' : 'Editar medidas',
      intro: 'Em centímetros. Preencha só as que quiser. Medidas mostram mudanças que a balança às vezes não mostra.',
      values: { date: D.today(), ...e },
      fields: [
        { name: 'date', label: 'Data', type: 'date', required: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        ...MEASURES.map(([k, l], i) => ({ name: k, label: l, type: 'number', min: 10, max: 250, step: 0.5, half: true })),
        { name: 'note', label: 'Observação', max: 120 },
      ],
      onDelete: isNew ? null : () => { Store.update(s => { s.body.measures = s.body.measures.filter(m => m.id !== e.id); }); App.refresh(); },
      onSubmit(v) {
        if (!MEASURES.some(([k]) => v[k] !== '')) return 'Preencha pelo menos uma medida.';
        Store.update(s => { if (isNew) s.body.measures.push({ id: uid(), ...v }); else Object.assign(s.body.measures.find(m => m.id === e.id), v); });
        toast('Medidas salvas.', 'ok'); App.refresh();
      },
    });
  }

  function photoModal() {
    const close = formModal({
      title: 'Adicionar foto de evolução',
      intro: 'Totalmente opcional. A foto fica só neste aparelho e entra no backup exportado. Mesma roupa, luz e posição ajudam a comparar.',
      values: { date: D.today() },
      fields: [
        { name: 'date', label: 'Data', type: 'date', required: true, validate: v => v > D.today() ? 'Não pode ser no futuro.' : null },
        { name: 'note', label: 'Legenda (opcional)', max: 100 },
      ],
      async onSubmit(v) {
        const file = document.querySelector('[data-photo-file]').files[0];
        if (!file) return 'Escolha uma foto.';
        const url = await UI.compressImage(file, 1000, 0.8);
        const imageId = uid();
        await Store.putImage(imageId, url);
        Store.update(s => s.body.photos.push({ id: uid(), imageId, ...v }));
        toast('Foto guardada.', 'ok'); App.refresh();
      },
    });
    document.querySelector('.modal form').insertAdjacentHTML('afterbegin', `<div class="field"><label>Foto <span style="color:var(--rose-deep)">*</span></label><input type="file" accept="image/*" class="input" data-photo-file></div>`);
    return close;
  }

  function viewPhoto(p) {
    modal({
      title: D.fmt(p.date, { day: 'numeric', month: 'long', year: 'numeric' }),
      html: `<img data-img="${p.imageId}" alt="Foto de evolução" style="border-radius:14px;width:100%">${p.note ? `<p class="small" style="margin-top:8px">${esc(p.note)}</p>` : ''}
        <div class="modal-actions"><button class="btn danger" data-del>${icon('trash')}Excluir foto</button><button class="btn" data-close>Fechar</button></div>`,
      onMount(body, close) {
        App.hydrateImages(body);
        body.querySelector('[data-del]').onclick = async () => {
          if (!(await confirm('Excluir foto?', 'A foto será removida deste aparelho.', 'Excluir', true))) return;
          await Store.deleteImage(p.imageId);
          Store.update(s => { s.body.photos = s.body.photos.filter(x => x.id !== p.id); });
          close(); App.refresh();
        };
      },
    });
  }

  function paceBox() {
    const p = H.pace();
    if (p.level === 'none') return `<div class="pace">${icon('clock')}<div>Registre seu peso cerca de uma vez por semana. Com pelo menos uma semana de registros, eu mostro seu ritmo e se ele está numa faixa sustentável.</div></div>`;
    const r = Charts.fmtNum(Math.abs(p.rate), 2);
    if (p.level === 'fast') return `<div class="pace warn">${icon('alert')}<div><b>Ritmo acima da faixa sustentável:</b> cerca de ${r} kg por semana nas últimas semanas. Perda muito rápida pode custar massa muscular e energia, e é mais difícil de manter. Nas primeiras semanas parte disso é água, mas se continuar, vale conversar com um profissional de saúde (no SUS é gratuito) e comer um pouco mais.</div></div>`;
    if (p.level === 'ok') return `<div class="pace">${icon('check')}<div><b>Ritmo sustentável:</b> cerca de ${r} kg por semana. Esse é o tipo de constância que se mantém no longo prazo.</div></div>`;
    if (p.level === 'stable') return `<div class="pace">${icon('leaf')}<div><b>Peso estável nas últimas semanas.</b> Platôs são normais. Olhe também suas medidas, sua energia e sua frequência de movimento: progresso não é só balança.</div></div>`;
    return `<div class="pace">${icon('heart')}<div><b>O peso subiu um pouco nas últimas semanas (${r} kg/semana).</b> Acontece, e não apaga nada do que você já construiu. Que tal olhar o diário alimentar desta semana sem julgamento e escolher um ajuste pequeno?</div></div>`;
  }

  window.Pages = window.Pages || {};
  Pages.body = {
    measureSel: 'waist',
    render(root) {
      const b = S().body;
      if (!b.setup) {
        root.innerHTML = `<section class="card tinted" style="max-width:560px">
          <div class="eyebrow">Primeiro passo</div><h2 style="margin:6px 0 8px">Vamos registrar seu ponto de partida</h2>
          <p class="small muted">Altura, peso inicial e sua meta aspiracional. A meta é uma direção, não uma cobrança: o app vai te mostrar um ritmo seguro para chegar lá.</p>
          <button class="btn" data-act="setup">Confirmar meus dados</button></section>`;
        root.onclick = e => { if (e.target.closest('[data-act="setup"]')) setupModal(true); };
        return;
      }
      const st = b.setup, cur = H.latest(), start = H.startWeight(), goal = st.goal;
      const lost = cur ? start - cur.kg : 0;
      const progress = cur ? Math.max(0, Math.min(100, (start - cur.kg) / (start - goal) * 100)) : 0;
      const proj = H.projection();
      const nextM = Math.floor(Math.max(0, lost) / 5) * 5 + 5;
      const ws = H.weights();
      const measures = b.measures.slice().sort((a, c) => a.date.localeCompare(c.date));
      const sel = Pages.body.measureSel;
      const msPts = measures.filter(m => m[sel] !== '' && m[sel] != null).map(m => ({ x: m.date, y: Number(m[sel]) }));
      const firstM = {}; for (const [k] of MEASURES) { const f = measures.find(m => m[k] !== '' && m[k] != null); if (f) firstM[k] = Number(f[k]); }

      root.innerHTML = `
        <div class="grid g-3">
          <section class="card">
            <div class="card-head"><h3>Peso atual</h3><button class="btn sm" data-act="weight">${icon('plus')}Registrar</button></div>
            <div class="big-num">${cur ? Charts.fmtNum(cur.kg, 1) : '—'}<small>kg</small></div>
            <div class="tiny muted" style="margin-top:4px">${cur ? 'em ' + esc(D.fmt(cur.date, { day: 'numeric', month: 'long' })) : ''}</div>
            <div style="margin-top:14px">${bar(progress)}</div>
            <div class="row small muted" style="margin-top:6px"><span>${kg(start)}</span><span class="spacer"></span><span>meta ${kg(goal)}</span></div>
            <div class="kv" style="margin-top:8px"><span>Desde o início</span><b>${lost > 0 ? '−' + kg(lost) : lost < 0 ? '+' + kg(-lost) : '0 kg'}</b></div>
            <div class="kv"><span>Próximo marco</span><b>−${nextM} kg (${kg(start - nextM)})</b></div>
          </section>

          <section class="card span-2">
            <div class="card-head"><div><h3>Evolução do peso</h3><div class="tiny muted">Toque no gráfico para ver cada registro.</div></div></div>
            <div class="chart-wrap" data-chart="weight"></div>
          </section>

          <section class="card span-2">
            <div class="card-head"><h3>Ritmo e expectativa</h3><button class="btn ghost sm" data-act="setup">Ajustar meta</button></div>
            ${paceBox()}
            ${proj ? `<p class="small" style="margin-top:12px">Num ritmo sustentável (${H.SAFE_MIN} a ${H.SAFE_MAX} kg por semana), faltam ${kg(proj.remaining)}, o que levaria até algo <b>entre ${esc(D.fmt(proj.fast, { month: 'long', year: 'numeric' }))} e ${esc(D.fmt(proj.slow, { month: 'long', year: 'numeric' }))}</b>.</p>
              ${st.aspiration && st.aspiration < proj.fast ? `<p class="small muted">Sua data desejada (${esc(D.fmt(st.aspiration, { month: 'long', year: 'numeric' }))}) exigiria um ritmo mais rápido que o recomendado. Continue com ela como inspiração, mas comemore cada marco de 5 kg no caminho: eles são as metas reais.</p>` : ''}` : cur && cur.kg <= goal ? `<p class="small" style="margin-top:12px"><b>Você chegou na sua meta.</b> Que conquista. Agora o foco é manter, com calma.</p>` : ''}
            <p class="tiny muted" style="margin-top:8px">Referências gerais, não prescrição médica. Para um plano individual, procure um profissional de saúde.</p>
          </section>

          <section class="card">
            <div class="card-head"><h3>Histórico</h3></div>
            ${ws.length ? `<div class="table-scroll" style="max-height:300px;overflow-y:auto"><table class="table"><thead><tr><th>Data</th><th>Peso</th><th>Variação</th></tr></thead><tbody>
              ${ws.slice().reverse().map((w, i, arr) => { const prev = arr[i + 1]; const d = prev ? w.kg - prev.kg : null;
                return `<tr data-w="${w.id}" style="cursor:pointer"><td>${esc(D.fmt(w.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</td><td><b>${Charts.fmtNum(w.kg, 1)}</b></td><td class="muted">${d === null ? '—' : (d > 0 ? '+' : '') + Charts.fmtNum(d, 1)}</td></tr>`; }).join('')}
              </tbody></table></div>` : '<p class="small muted">Nenhum registro.</p>'}
          </section>

          <section class="card span-2">
            <div class="card-head"><h3>Medidas</h3><button class="btn soft sm" data-act="measure">${icon('plus')}Registrar</button></div>
            ${measures.length ? `<div class="tabs">${MEASURES.map(([k, l]) => `<button class="${sel === k ? 'active' : ''}" data-msel="${k}">${l}</button>`).join('')}</div>
              <div class="chart-wrap" data-chart="measure"></div>
              <div class="table-scroll" style="margin-top:12px"><table class="table"><thead><tr><th>Data</th>${MEASURES.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>
              ${measures.slice().reverse().map(m => `<tr data-m="${m.id}" style="cursor:pointer"><td>${esc(D.fmt(m.date, { day: 'numeric', month: 'short' }))}</td>${MEASURES.map(([k]) => `<td>${m[k] !== '' && m[k] != null ? Charts.fmtNum(m[k], 1) : '—'}</td>`).join('')}</tr>`).join('')}
              <tr><td class="muted">Diferença</td>${MEASURES.map(([k]) => { const l = [...measures].reverse().find(m => m[k] !== '' && m[k] != null); const d = l && firstM[k] !== undefined ? Number(l[k]) - firstM[k] : null; return `<td><b>${d === null || measures.length < 2 ? '—' : (d > 0 ? '+' : '') + Charts.fmtNum(d, 1)}</b></td>`; }).join('')}</tr>
              </tbody></table></div>` : empty('Sem medidas ainda', 'Uma fita métrica simples basta. Medir a cada 2 a 4 semanas é suficiente.')}
          </section>

          <section class="card span-2" style="grid-column:1/-1">
            <div class="card-head"><div><h3>Fotos de evolução</h3><div class="tiny muted">Opcional e privado: só neste aparelho.</div></div><button class="btn ghost sm" data-act="photo">${icon('image')}Adicionar</button></div>
            ${b.photos.length ? `<div class="photo-grid">${b.photos.slice().sort((a, c) => c.date.localeCompare(a.date)).map(p => `<figure data-photo="${p.id}"><img data-img="${p.imageId}" alt="Foto de ${esc(D.fmt(p.date))}"><figcaption>${esc(D.fmt(p.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</figcaption></figure>`).join('')}</div>`
              : '<p class="small muted">Fotos ajudam a enxergar mudanças que o espelho do dia a dia esconde. Use só se te fizer bem.</p>'}
          </section>
        </div>`;

      Charts.line(root.querySelector('[data-chart="weight"]'), {
        points: ws.map(w => ({ x: w.date, y: w.kg, label: w.note })), unit: ' kg', aria: 'Evolução do peso',
        refs: [{ y: start - nextM, label: `próximo marco · ${kg(start - nextM)}` }, { y: goal, label: `meta · ${kg(goal)}`, inDomain: false }],
        empty: 'Registre seu peso para ver a evolução.',
      });
      const mc = root.querySelector('[data-chart="measure"]');
      if (mc) Charts.line(mc, { points: msPts, unit: ' cm', height: 170, aria: 'Evolução da medida', empty: 'Sem registros desta medida.' });
      App.hydrateImages(root);

      root.onclick = e => {
        const t = e.target.closest('[data-act],[data-w],[data-m],[data-msel],[data-photo]');
        if (!t) return;
        if (t.dataset.w) return weightModal(S().body.weights.find(w => w.id === t.dataset.w));
        if (t.dataset.m) return measureModal(S().body.measures.find(m => m.id === t.dataset.m));
        if (t.dataset.msel) { Pages.body.measureSel = t.dataset.msel; return App.refresh(); }
        if (t.dataset.photo) return viewPhoto(S().body.photos.find(p => p.id === t.dataset.photo));
        const a = t.dataset.act;
        if (a === 'weight') weightModal();
        else if (a === 'measure') measureModal();
        else if (a === 'photo') photoModal();
        else if (a === 'setup') setupModal(false);
      };
    },
    weightModal,
  };
})();
