(function () {
  const { esc, icon, empty, AREAS, formModal, toast } = UI;
  const S = () => Store.state;

  window.Pages = window.Pages || {};
  Pages.vision = {
    title: 'Vision board',
    render(root) {
      const items = S().vision.items;
      const filter = Pages.vision.filter || '';
      const shown = filter ? items.filter(i => i.area === filter) : items;
      root.innerHTML = `
        <div class="page-head"><div><div class="eyebrow">A vida que estou construindo</div><h1>Vision board ${L.year()}</h1></div>
          <div class="row wrap">
            <button class="btn sm" data-add="image">${icon('image')}Imagem</button>
            <button class="btn soft sm" data-add="quote">${icon('quote')}Frase</button>
            <button class="btn ghost sm" data-add="goal">${icon('flag')}Objetivo</button>
          </div></div>
        <div class="card tinted" style="margin-bottom:16px;cursor:pointer" data-phrase>
          <div class="eyebrow">Minha frase de ${L.year()} · toque para editar</div>
          <p class="serif" style="font-size:1.45rem;font-style:italic;color:var(--wine-2);margin-top:6px;line-height:1.3">“${esc(S().profile.phrase)}”</p>
        </div>
        ${items.length ? `<div class="tabs" role="tablist"><button class="${!filter ? 'active' : ''}" data-f="">Tudo</button>${Object.entries(AREAS).map(([k, a]) => `<button class="${filter === k ? 'active' : ''}" data-f="${k}">${a.label}</button>`).join('')}</div>` : ''}
        ${shown.length ? `<div class="vision-grid">${shown.map(it => `
          <figure class="vision-item ${it.type}" style="margin:0 0 12px">
            ${it.type === 'image' ? `<img data-img="${it.imageId}" alt="${esc(it.text || 'imagem do vision board')}">${it.text ? `<figcaption class="v-cap">${esc(it.text)}</figcaption>` : ''}`
              : `<div class="v-text">${it.type === 'goal' ? `<div class="eyebrow" style="color:#e7c7c1;margin-bottom:6px">objetivo</div>` : ''}${esc(it.text)}</div>`}
            <div class="v-actions"><button class="icon-btn" data-edit="${it.id}" aria-label="Editar">${icon('edit')}</button></div>
          </figure>`).join('')}</div>`
          : `<div class="card">${empty(filter ? 'Nada nesta área ainda' : 'Seu quadro está esperando', `Adicione fotos que representem a vida que você quer, frases que te movem e objetivos concretos de ${L.year()}.`)}</div>`}
        <p class="tiny muted" style="margin-top:14px">As imagens ficam salvas apenas neste aparelho e entram no backup exportado.</p>`;
      App.hydrateImages(root);

      root.onclick = e => {
        const b = e.target.closest('[data-add],[data-edit],[data-f],[data-phrase]');
        if (!b) return;
        if (b.dataset.add) A.editVision(null, b.dataset.add);
        else if (b.dataset.edit) A.editVision(S().vision.items.find(i => i.id === b.dataset.edit));
        else if (b.dataset.f !== undefined) { Pages.vision.filter = b.dataset.f; App.refresh(); }
        else if (b.hasAttribute('data-phrase')) formModal({
          title: `Minha frase de ${L.year()}`,
          values: { phrase: S().profile.phrase },
          fields: [{ name: 'phrase', label: 'Frase', type: 'textarea', required: true, max: 300 }],
          onSubmit(v) { Store.update(s => { s.profile.phrase = v.phrase; }); toast('Frase atualizada.', 'ok'); App.refresh(); },
        });
      };
    },
  };
})();
