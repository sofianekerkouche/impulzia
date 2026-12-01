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
