(() => {
  const editions = {
    actual: [
      { file: 'La_altura_de_los_vivos_Parte_1_nueva_apertura.md', group: 'Antes de la inundación' },
      { file: 'La_altura_de_los_vivos_Parte_1_la_manana_del_agua.md', group: 'La mañana del agua' }
    ],
    original: [{ file: 'La_ciudad_debajo_del_agua_Parte_1.md', group: 'Primera versión · Para revisar' }]
  };
  const $ = id => document.getElementById(id);
  const body = $('pageBody');
  let edition = 'actual', chapters = [], pages = [], current = 0, zoom = 100, generation = 0;
  const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function inline(s) { return escape(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>'); }
  function parse(text, group) {
    const blocks = text.replace(/\r/g, '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
    const out = []; let chapter = null;
    for (const block of blocks) {
      const m = block.match(/^####\s+(.+)$/);
      if (m) { chapter = { title: m[1], group, blocks: [] }; out.push(chapter); continue; }
      if (!chapter) continue;
      if (/^---+$/.test(block)) chapter.blocks.push({tag:'hr', text:''});
      else chapter.blocks.push({tag:'p', text:block.replace(/\n/g, ' ')});
    }
    return out;
  }
  async function load(which) {
    const job = ++generation; edition = which; $('edition').value = which;
    body.innerHTML = '<p>Cargando la historia…</p>'; $('chapters').innerHTML = '';
    try {
      const docs = await Promise.all(editions[which].map(async d => {
        const r = await fetch(encodeURI(d.file)); if (!r.ok) throw Error('No se pudo abrir ' + d.file);
        return parse(await r.text(), d.group);
      }));
      if (job !== generation) return;
      chapters = docs.flat();
      let saved = {}; try { saved = JSON.parse(localStorage.getItem('lector-' + edition) || '{}'); } catch (_) {}
      zoom = Math.max(80, Math.min(140, Number(saved.zoom) || 100));
      document.documentElement.style.setProperty('--size', (17 * zoom / 100) + 'px');
      await document.fonts.ready;
      if (job !== generation) return;
      paginate(saved.chapter || 0, saved.offset || 0);
    } catch (e) { body.innerHTML = '<p>No hemos podido cargar el texto. Abre el lector desde un servidor local e inténtalo de nuevo.</p>'; console.error(e); }
  }
  function paginate(targetChapter = 0, targetOffset = 0) {
    pages = [];
    // Use the real page body for measuring, so fonts, wrapping and available height match the reader.
    chapters.forEach((chapter, ci) => {
      let offset = 0, pageStart = 0;
      body.innerHTML = '';
      const push = () => { if (body.innerHTML) pages.push({html:body.innerHTML, chapter:ci, offset:pageStart}); body.innerHTML = ''; pageStart = offset; };
      const add = (tag, text) => { const el = document.createElement(tag); if (text != null) el.innerHTML = inline(text); body.appendChild(el); return el; };
      add('h4', chapter.title);
      for (const block of chapter.blocks) {
        if (block.tag === 'hr') { add('hr'); if (body.scrollHeight > body.clientHeight) { body.lastChild.remove(); push(); add('hr'); } continue; }
        let remaining = block.text;
        while (remaining.length) {
          const p = add('p', remaining);
          if (body.scrollHeight <= body.clientHeight) { offset += remaining.length; remaining = ''; continue; }
          p.remove();
          // Find the longest word-boundary prefix that fits. Splitting preserves all words.
          const boundaries = [...remaining.matchAll(/\s+/g)].map(m => m.index).concat(remaining.length);
          let low = 0, high = boundaries.length - 1, best = -1;
          while (low <= high) {
            const mid = Math.floor((low + high) / 2), pos = boundaries[mid];
            const probe = add('p', remaining.slice(0, pos));
            const fits = body.scrollHeight <= body.clientHeight; probe.remove();
            if (fits) { best = pos; low = mid + 1; } else high = mid - 1;
          }
          if (best > 0) {
            add('p', remaining.slice(0, best));
            let consumed = best; while (consumed < remaining.length && /\s/.test(remaining[consumed])) consumed++;
            offset += consumed; remaining = remaining.slice(consumed); push();
          } else if (body.children.length) { push(); }
          else { // Extremely large words or font sizes must still make forward progress.
            const end = boundaries[0] || remaining.length; add('p', remaining.slice(0,end)); offset += end; remaining = remaining.slice(end).trimStart(); push();
          }
        }
      }
      push();
    });
    current = 0;
    for (let i = 0; i < pages.length; i++) if (pages[i].chapter === targetChapter && pages[i].offset <= targetOffset) current = i;
    render();
  }
  function render() {
    if (!pages.length) { body.innerHTML = '<p>Esta versión todavía no tiene capítulos disponibles.</p>'; return; }
    current = Math.max(0, Math.min(current, pages.length - 1));
    const page = pages[current], chapter = chapters[page.chapter];
    body.innerHTML = page.html;
    $('chapterLabel').textContent = chapter.title;
    $('pageNumber').textContent = current + 1;
    $('pageCount').textContent = `Página ${current + 1} de ${pages.length}`;
    $('progress').style.width = `${(current + 1) / pages.length * 100}%`;
    $('zoomLabel').textContent = zoom + '%'; $('zoomOut').disabled = zoom <= 80; $('zoomIn').disabled = zoom >= 140;
    $('previous').disabled = current === 0; $('next').disabled = current === pages.length - 1;
    let group = '';
    $('chapters').innerHTML = chapters.map((c, i) => {
      let heading = ''; if (group !== c.group) { group = c.group; heading = `<div class="chapter-group">${escape(group)}</div>`; }
      const match = c.title.match(/^([IVXLCDM]+)\.\s*(.*)$/i);
      return heading + `<button class="chapter ${i === page.chapter ? 'active' : ''}" data-chapter="${i}" ${i === page.chapter ? 'aria-current="true"' : ''}><span class="roman">${match ? escape(match[1]) : '✦'}</span><span>${escape(match ? match[2] : c.title)}</span></button>`;
    }).join('');
    try { localStorage.setItem('lector-' + edition, JSON.stringify({chapter:page.chapter, offset:page.offset, zoom})); } catch (_) {}
  }
  function changeZoom(delta) { if (!pages.length) return; const p = pages[current]; zoom = Math.max(80, Math.min(140, zoom + delta)); document.documentElement.style.setProperty('--size', (17 * zoom / 100) + 'px'); paginate(p.chapter, p.offset); }
  function toggleSidebar(show) { $('sidebar').classList.toggle('open', show); $('scrim').classList.toggle('show', show); }
  $('previous').onclick = () => { current--; render(); };
  $('next').onclick = () => { current++; render(); };
  $('zoomOut').onclick = () => changeZoom(-10); $('zoomIn').onclick = () => changeZoom(10);
  $('edition').onchange = e => load(e.target.value);
  $('chapters').onclick = e => { const btn = e.target.closest('[data-chapter]'); if (!btn) return; const i = pages.findIndex(p => p.chapter === Number(btn.dataset.chapter)); if (i >= 0) {current = i; render(); toggleSidebar(false);} };
  $('openSidebar').onclick = () => toggleSidebar(true); $('closeSidebar').onclick = () => toggleSidebar(false); $('scrim').onclick = () => toggleSidebar(false);
  $('expandReader').onclick = () => {
    const position = pages[current];
    const expanded = document.querySelector('.app').classList.toggle('reading-expanded');
    $('expandReader').setAttribute('aria-pressed', String(expanded));
    $('expandReader').title = expanded ? 'Volver a la vista normal' : 'Ampliar zona de lectura';
    $('expandReader').querySelector('.expand-text').textContent = expanded ? 'Vista normal' : 'Ampliar lectura';
    if (position) paginate(position.chapter, position.offset);
  };
  // A horizontal swipe turns a page; vertical scrolling and text selection remain natural.
  let touchStart = null;
  $('page').addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { touchStart = null; return; }
    touchStart = {x:e.touches[0].clientX, y:e.touches[0].clientY};
  }, {passive:true});
  $('page').addEventListener('touchend', e => {
    if (!touchStart || e.changedTouches.length !== 1) { touchStart = null; return; }
    const dx = e.changedTouches[0].clientX - touchStart.x, dy = e.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || String(window.getSelection()).length) return;
    if (dx < 0 && current < pages.length - 1) { current++; render(); }
    else if (dx > 0 && current > 0) { current--; render(); }
  }, {passive:true});
  $('page').addEventListener('touchcancel', () => { touchStart = null; }, {passive:true});
  document.addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' && current < pages.length-1) {current++; render();} if (e.key === 'ArrowLeft' && current > 0) {current--; render();} if (e.key === 'Escape') toggleSidebar(false); });
  let resize; window.addEventListener('resize', () => { clearTimeout(resize); resize = setTimeout(() => { if (pages.length) { const p = pages[current]; paginate(p.chapter, p.offset); } }, 200); });
  load(edition);
})();
