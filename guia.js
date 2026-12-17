(() => {
  const $ = id => document.getElementById(id);
  const sidebar = $('guideSidebar'), overlay = $('guideOverlay');
  function menu(open) { sidebar.classList.toggle('open', open); overlay.classList.toggle('open', open); }
  $('guideMenu').addEventListener('click', () => menu(true));
  $('guideClose').addEventListener('click', () => menu(false));
  overlay.addEventListener('click', () => menu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  const sections = [...document.querySelectorAll('[data-section]')];
  const links = [...document.querySelectorAll('.guide-nav a')];
  links.forEach(link => link.addEventListener('click', () => menu(false)));
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  $('guideSearch').addEventListener('input', e => {
    const query = normalize(e.target.value.trim());
    let visible = 0;
    sections.forEach((section, i) => {
      const show = !query || normalize(section.textContent).includes(query);
      section.hidden = !show; links[i].hidden = !show;
      if (show) visible++;
    });
    $('searchStatus').textContent = query ? `${visible} ${visible === 1 ? 'apartado encontrado' : 'apartados encontrados'}. Borra la búsqueda para ver toda la guía.` : '';
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
    }), {rootMargin:'-15% 0px -70% 0px'});
    sections.forEach(section => observer.observe(section));
  }
})();
