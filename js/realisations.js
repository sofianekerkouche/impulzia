/* ═══════════════════════════════════════════════
   IMPULZIA — Page « Nos réalisations »
   Profondeur légère au défilement sur les visuels.
   Désactivée sur mobile et si prefers-reduced-motion.
   (Apparitions au défilement : .reveal, géré par main.js)
   ═══════════════════════════════════════════════ */
(function initWorksDepth() {
  const layers = Array.from(document.querySelectorAll('.device-pair [data-depth]'));
  if (!layers.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wide = window.matchMedia('(min-width: 900px)');
  const items = layers.map((el) => ({
    el,
    stage: el.closest('.device-pair'),
    depth: parseFloat(el.dataset.depth) || 0,
  }));
  let ticking = false;
  let active = false;

  function update() {
    ticking = false;
    const vh = window.innerHeight;
    items.forEach(({ el, stage, depth }) => {
      const r = stage.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      // -1 (au-dessus) → 0 (centré) → 1 (en dessous)
      const progress = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
      el.style.setProperty('--py', (progress * depth).toFixed(2) + 'px');
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }

  function setup() {
    const enable = wide.matches && !reduced.matches;
    if (enable && !active) {
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      active = true;
      update();
    } else if (!enable && active) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      active = false;
      items.forEach(({ el }) => el.style.removeProperty('--py'));
    }
  }

  setup();
  [reduced, wide].forEach((mq) => {
    if (mq.addEventListener) mq.addEventListener('change', setup);
    else if (mq.addListener) mq.addListener(setup);
  });
})();

/* ═══════════════════════════════════════════════
   Filtres par secteur d'activité (catalogue uniquement).
   Source unique : l'attribut data-sector de chaque projet,
   dont sont déduits l'affichage et les compteurs.
   Sans script, les filtres restent masqués et tout est visible.
   ═══════════════════════════════════════════════ */
(function initWorksFilters() {
  const bar = document.querySelector('.works-filters');
  const list = document.querySelector('.works-list-inner');
  if (!bar || !list) return;

  const buttons = Array.from(bar.querySelectorAll('.works-filter'));
  const works = Array.from(list.querySelectorAll('.work[data-sector]'));
  const empty = list.querySelector('.works-empty');
  const status = document.querySelector('.works-filters-status');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const matching = (filter) => works.filter((work) => filter === 'all' || work.dataset.sector === filter);
  let timer = 0;

  // 01, 02, 03… selon la position parmi les projets affichés
  function number(shown) {
    shown.forEach((work, i) => {
      work.querySelector('.work-num > span').textContent = String(i + 1).padStart(2, '0');
    });
  }

  // Bandeau défilant (mobile) : estompe les bords au-delà desquels il reste des filtres
  function updateEdges() {
    bar.classList.toggle('has-before', bar.scrollLeft > 2);
    bar.classList.toggle('has-after', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 2);
  }

  function center(button) {
    const b = button.getBoundingClientRect();
    const r = bar.getBoundingClientRect();
    bar.scrollBy({ left: b.left + b.width / 2 - r.left - r.width / 2, behavior: reduced.matches ? 'auto' : 'smooth' });
  }

  function show(filter) {
    const shown = matching(filter);
    works.forEach((work) => {
      work.hidden = !shown.includes(work);
      work.classList.add('visible'); // plus d'apparition au défilement après un filtrage
    });
    number(shown);
    empty.hidden = shown.length > 0;
    list.classList.remove('is-switching');
    status.textContent = shown.length + (shown.length > 1 ? ' projets affichés' : ' projet affiché');
    window.dispatchEvent(new Event('scroll')); // recale la profondeur des visuels
  }

  buttons.forEach((button) => {
    const filter = button.dataset.filter;
    button.querySelector('.works-filter-count').textContent = matching(filter).length;
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      center(button);
      window.clearTimeout(timer);
      if (reduced.matches) {
        show(filter);
      } else {
        list.classList.add('is-switching');
        timer = window.setTimeout(() => show(filter), 180);
      }
    });
  });

  number(works);
  bar.hidden = false;
  updateEdges();
  bar.addEventListener('scroll', updateEdges, { passive: true });
  bar.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) center(e.target); });
  window.addEventListener('resize', updateEdges, { passive: true });
  if (document.fonts) document.fonts.ready.then(updateEdges);
})();
