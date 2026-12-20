/* ═══════════════════════════════════════════════
   IMPULZIA — Main JavaScript v1.0
   ═══════════════════════════════════════════════ */

'use strict';

/* ══════════════════════════════════════════════
   1. PARTICLE CANVAS — Hero, portfolio and Contact backgrounds
   Colors come from the --net-* roles (css/style.css), read again whenever
   data-theme changes. Where --net-text-fade is above 0 (LIGHT), the drawing
   fades softly behind the text.
   ══════════════════════════════════════════════ */
(function initCosmicConstellations() {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const repaints = []; // one per canvas
  let colors;

  function readColors() {
    const css = getComputedStyle(root);
    const rgb = (name) => css.getPropertyValue('--net-' + name).split(',').map(Number);
    const num = (name) => parseFloat(css.getPropertyValue('--net-' + name));
    colors = {
      nodeFrom: rgb('node-from'), nodeTo: rgb('node-to'),
      lineFrom: rgb('line-from'), lineTo: rgb('line-to'),
      star: rgb('star'), starBlue: rgb('star-blue'), starTeal: rgb('star-teal'),
      lineOpacity: num('line-opacity'), mouseOpacity: num('mouse-opacity'),
      nodeOpacity: num('node-opacity'), haloOpacity: num('halo-opacity'),
      starOpacity: num('star-opacity'), textFade: num('text-fade'),
    };
  }

  function start(canvas) {
    const ctx = canvas.getContext('2d');
    const isPortfolioIntro = !!canvas.closest('.portfolio-list-hero') || !!canvas.closest('.case-detail-main');

    let stars = [];
    let nodes = [];
    let shootingStars = [];
    let animId;
    let W, H;
    let mouse = { x: -1000, y: -1000, active: false };

    function resize() {
      W = canvas.width  = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
    }

    function lerp(a, b, t) { return a + (b - a) * t; }

    function mix(from, to, t, alpha) {
      const [r, g, b] = from.map((v, i) => Math.round(lerp(v, to[i], t)));
      return `rgba(${r},${g},${b},${alpha})`;
    }

    // Soft shape of every text line above the canvas, rebuilt only when needed.
    let textMask = null;
    function buildTextMask() {
      const mask = document.createElement('canvas');
      mask.width = W;
      mask.height = H;
      const m = mask.getContext('2d');
      const box = canvas.getBoundingClientRect();
      const range = document.createRange();
      const FAR = W + 4000; // only the blurred shadow of each shape lands on the mask
      m.shadowColor = '#000';
      m.shadowBlur = 26;
      m.shadowOffsetX = FAR;
      const addTexts = (el, left, top) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          if (!walker.currentNode.data.trim()) continue;
          range.selectNodeContents(walker.currentNode);
          for (const r of range.getClientRects()) {
            if (r.width > 1) m.fillRect(r.left - left - 10 - FAR, r.top - top - 6, r.width + 20, r.height + 12);
          }
        }
      };
      addTexts(canvas.parentElement, box.left, box.top);
      // The header is transparent at the top of the page, right above the first canvas.
      const navbar = document.getElementById('navbar');
      if (navbar && canvas.id === 'particle-canvas') addTexts(navbar, 0, 0);
      return mask;
    }

    function initUniverse() {
      // 1. Distant twinkling stars (deep space background)
      stars = [];
      const starCount = Math.min(Math.floor((W * H) / (isPortfolioIntro ? 22000 : 9000)), isPortfolioIntro ? 38 : 110);
      for (let i = 0; i < starCount; i++) {
        const isCyan = Math.random() < 0.25;
        const isBlue = Math.random() < 0.25;
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          size: Math.random() * 1.5 + 0.6,
          baseAlpha: Math.random() * 0.45 + 0.2,
          twinkleSpeed: Math.random() * 0.025 + 0.01,
          twinklePhase: Math.random() * Math.PI * 2,
          tone: isCyan ? 'starTeal' : (isBlue ? 'starBlue' : 'star'),
          vx: (Math.random() - 0.5) * 0.08,
          vy: (Math.random() - 0.5) * 0.08,
        });
      }

      // 2. Constellation nodes (prominent interconnected cosmic web)
      nodes = [];
      const nodeCount = Math.min(Math.floor((W * H) / (isPortfolioIntro ? 32000 : 12000)), isPortfolioIntro ? 24 : 75);
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          size: Math.random() * 2.4 + 1.2,
          isMajor: Math.random() < 0.35, // larger stars with halo
        });
      }
    }

    const MAX_DIST = isPortfolioIntro ? 125 : 175; // Keep portfolio connections sparse and subtle
    let time = 0;

    function addShootingStar() {
      if (!isPortfolioIntro && Math.random() < 0.008 && shootingStars.length < 2) {
        shootingStars.push({
          x: Math.random() * W * 0.7,
          y: Math.random() * H * 0.3,
          len: Math.random() * 90 + 50,
          speed: Math.random() * 6 + 7,
          angle: Math.PI / 4 + (Math.random() - 0.5) * 0.2,
          opacity: 0.85,
          life: 0,
          maxLife: Math.random() * 35 + 25,
        });
      }
    }

    let isVisible = true;
    const observer = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.1 });
    observer.observe(canvas);

    function paint() {
      ctx.clearRect(0, 0, W, H);
      const step = reduceMotion.matches ? 0 : 1; // 0: redraw the same still image
      time += 0.02 * step;

      // ── Draw Distant Twinkling Stars ──
      for (const s of stars) {
        s.twinklePhase += s.twinkleSpeed * step;
        const alpha = Math.max(0.1, s.baseAlpha + Math.sin(s.twinklePhase) * 0.35);
        ctx.fillStyle = `rgba(${colors[s.tone]},${alpha * colors.starOpacity})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();

        s.x += s.vx * step;
        s.y += s.vy * step;
        if (s.x < 0) s.x = W; else if (s.x > W) s.x = 0;
        if (s.y < 0) s.y = H; else if (s.y > H) s.y = 0;
      }

      // ── Draw Constellation Connections ──
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx   = nodes[i].x - nodes[j].x;
          const dy   = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist >= MAX_DIST) continue;

          // Closer nodes, stronger line
          const normDist = 1 - dist / MAX_DIST;
          const alpha    = normDist * colors.lineOpacity;
          const t        = (nodes[i].x + nodes[j].x) / (2 * W);

          ctx.strokeStyle = mix(colors.lineFrom, colors.lineTo, t, alpha);
          ctx.lineWidth   = normDist * 1.3 + 0.4;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }

        // Connection to mouse cursor if within range
        if (mouse.active) {
          const mdx = nodes[i].x - mouse.x;
          const mdy = nodes[i].y - mouse.y;
          const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
          if (mdist < 180) {
            const malpha = (1 - mdist / 180) * colors.mouseOpacity;
            ctx.strokeStyle = `rgba(${colors.nodeTo},${malpha})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
      }

      // ── Draw Constellation Star Nodes ──
      for (const n of nodes) {
        const t = n.x / W;

        // Halo for major stars
        if (n.isMajor) {
          const glowGrad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.size * 3.8);
          glowGrad.addColorStop(0, mix(colors.nodeFrom, colors.nodeTo, t, colors.haloOpacity));
          glowGrad.addColorStop(1, `rgba(${colors.nodeTo},0)`);
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.size * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Star core
        ctx.fillStyle = mix(colors.nodeFrom, colors.nodeTo, t, colors.nodeOpacity);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size, 0, Math.PI * 2);
        ctx.fill();

        // Move nodes
        n.x += n.vx * step;
        n.y += n.vy * step;
        if (n.x < -15 || n.x > W + 15) n.vx *= -1;
        if (n.y < -15 || n.y > H + 15) n.vy *= -1;
      }

      // ── Draw Rare Shooting Stars ──
      if (step) addShootingStar();
      else shootingStars = [];
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        const tailX = ss.x - Math.cos(ss.angle) * ss.len;
        const tailY = ss.y - Math.sin(ss.angle) * ss.len;

        const streak = ctx.createLinearGradient(tailX, tailY, ss.x, ss.y);
        streak.addColorStop(0, `rgba(${colors.nodeTo},0)`);
        streak.addColorStop(1, `rgba(${colors.star},${ss.opacity * colors.starOpacity})`);

        ctx.strokeStyle = streak;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(ss.x, ss.y);
        ctx.stroke();

        ss.x += Math.cos(ss.angle) * ss.speed;
        ss.y += Math.sin(ss.angle) * ss.speed;
        ss.life++;
        ss.opacity = 0.85 * (1 - ss.life / ss.maxLife);

        if (ss.life >= ss.maxLife) {
          shootingStars.splice(i, 1);
        }
      }

      // ── Fade the drawing behind the text ──
      if (colors.textFade > 0 && W && H) {
        textMask = textMask || buildTextMask();
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.globalAlpha = colors.textFade;
        ctx.drawImage(textMask, 0, 0);
        ctx.restore();
      }
    }

    // Reduced motion: a still image, like the neural network below.
    function draw() {
      if (isVisible || reduceMotion.matches) paint();
      if (!reduceMotion.matches) animId = requestAnimationFrame(draw);
    }

    function restart() {
      cancelAnimationFrame(animId);
      draw();
    }

    // Interactive mouse tracking
    const heroSection = document.getElementById('accueil');
    if (heroSection) {
      heroSection.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        mouse.active = true;
      });
      heroSection.addEventListener('mouseleave', () => {
        mouse.active = false;
      });
    }

    // The text moved (reveal animation, web fonts): measure it again.
    function refreshMask() {
      textMask = null;
      if (reduceMotion.matches) paint();
    }
    canvas.parentElement.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'transform' && e.target.classList.contains('reveal')) refreshMask();
    });
    if (document.fonts) document.fonts.ready.then(refreshMask);

    resize();
    initUniverse();
    draw();
    repaints.push({ paint, refreshMask, restart });

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        initUniverse();
        textMask = null;
        restart();
      }, 200);
    });
  }

  readColors();
  ['particle-canvas', 'contact-particle-canvas'].forEach((id) => {
    const canvas = document.getElementById(id);
    if (canvas) start(canvas);
  });
  if (!repaints.length) return;

  // Repaint at once when the theme changes, whoever changed it.
  new MutationObserver(() => {
    readColors();
    repaints.forEach((c) => { c.refreshMask(); c.paint(); });
  }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', () => repaints.forEach((c) => c.restart()));
  }
})();


/* ══════════════════════════════════════════════
   2. NAVBAR — scroll glass effect + active link
   ══════════════════════════════════════════════ */
(function initNavbar() {
  const navbar  = document.getElementById('navbar');
  const links   = document.querySelectorAll('.nav-links li a:not(.nav-cta)');
  const sections = document.querySelectorAll('section[id]');

  function onScroll() {
    // Glass effect
    if (window.scrollY > 20) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // Active link tracking
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 120) {
        current = sec.id;
      }
    });
    links.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();


/* ══════════════════════════════════════════════
   3. MOBILE MENU
   ══════════════════════════════════════════════ */
(function initMobileMenu() {
  const navbar   = document.getElementById('navbar');
  const burger   = document.getElementById('nav-burger');
  const navLinks = document.getElementById('nav-links');
  if (!navbar || !burger || !navLinks) return;

  const isOpen = () => navLinks.classList.contains('open');

  function setOpen(open) {
    navLinks.classList.toggle('open', open);
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu de navigation' : 'Ouvrir le menu de navigation');
    document.documentElement.classList.toggle('menu-open', open); // veil shown, page scroll locked
  }

  // Veil over the page: a tap on it closes the menu without reaching what lies below.
  const veil = document.createElement('div');
  veil.className = 'nav-veil';
  veil.addEventListener('click', () => setOpen(false));
  document.body.append(veil);

  // Bottom of the menu: the footer's social links, copied so that their URLs
  // and icons have a single source (components/footer.html).
  const footerSocial = document.querySelector('.footer-social');
  let socialItem = null;
  if (footerSocial) {
    const social = footerSocial.cloneNode(true);
    social.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    const label = document.createElement('p');
    label.textContent = 'Suivez-nous';
    socialItem = document.createElement('li');
    socialItem.className = 'nav-social';
    socialItem.append(label, social);
    navLinks.append(socialItem);
  }

  burger.addEventListener('click', () => setOpen(!isOpen()));

  // Close on link click, except for the social links: they open another tab.
  navLinks.addEventListener('click', (e) => {
    if (e.target.closest('a:not([target="_blank"])')) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    burger.focus();
  });

  // Focus moved on to the page: the open menu would cover it.
  navbar.addEventListener('focusout', (e) => {
    if (isOpen() && e.relatedTarget && !navbar.contains(e.relatedTarget)) setOpen(false);
  });

  // Tab follows the HTML order: links after the logo on desktop (as
  // written), right after the burger up to 1024px. CSS cannot change that order.
  // Up to 768px the header has no room for the CTA: it joins the menu, above the social links.
  const desktop     = window.matchMedia('(min-width: 1025px)');
  const phone       = window.matchMedia('(max-width: 768px)');
  const beforeLinks = navLinks.previousElementSibling;
  const afterCta    = navbar.querySelector('.theme-toggle');
  const cta         = navbar.querySelector('.nav-cta');
  const ctaItem     = document.createElement('li');
  ctaItem.className = 'nav-cta-item';

  function placeLinks() {
    if (desktop.matches) beforeLinks.after(navLinks);
    else burger.after(navLinks);
    if (!cta) return;
    if (phone.matches) {
      ctaItem.append(cta);
      navLinks.insertBefore(ctaItem, socialItem);
    } else {
      (afterCta || burger).before(cta);
      ctaItem.remove();
    }
  }
  placeLinks();

  if (desktop.addEventListener) {
    const onChange = () => {
      const focused = document.activeElement;
      // Above 1024px the burger disappears: never leave the menu marked as open.
      if (desktop.matches) setOpen(false);
      placeLinks();
      // Moving a link drops its focus.
      if (navLinks.contains(focused) || focused === cta) focused.focus({ preventScroll: true });
    };
    desktop.addEventListener('change', onChange);
    phone.addEventListener('change', onChange);
  }
})();


/* ══════════════════════════════════════════════
   3 bis. THEME — DARK / LIGHT toggle
   The initial theme is set in <head> (components/theme-init.html), which also
   holds the single activation switch: without html[data-theme-switch], the
   toggle stays absent and nothing below runs.
   ══════════════════════════════════════════════ */
(function initThemeToggle() {
  const KEY = 'impulzia_theme';
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');
  if (!toggle || !root.hasAttribute('data-theme-switch')) return;

  let theme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';

  function render() {
    root.setAttribute('data-theme', theme);
    toggle.setAttribute('aria-label', theme === 'light'
      ? 'Thème clair actif. Activer le thème sombre'
      : 'Thème sombre actif. Activer le thème clair');
  }

  toggle.addEventListener('click', () => {
    theme = theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, theme); } catch (e) { /* storage unavailable: kept for this page only */ }
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // A quick second click skips the running transition: expected, not an error.
      document.startViewTransition(render).ready.catch(() => {});
    } else {
      render();
    }
  });

  // Other tabs (key is null when the whole storage is cleared).
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    theme = e.newValue === 'light' ? 'light' : 'dark';
    render();
  });

  // Page restored by the Back button: it missed changes made in the meantime.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    try { theme = localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (err) { return; }
    render();
  });

  render();
  toggle.classList.add('is-ready');
})();


/* ══════════════════════════════════════════════
   4. SCROLL REVEAL — IntersectionObserver
   ══════════════════════════════════════════════ */
(function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -48px 0px' }
  );

  els.forEach(el => observer.observe(el));
})();


/* ══════════════════════════════════════════════
   5. STATS COUNTER — animated on first view
   ══════════════════════════════════════════════ */
(function initCounters() {
  const counters = document.querySelectorAll('.stat-number[data-target]');
  if (!counters.length) return;

  function animateCounter(el) {
    const target   = parseInt(el.getAttribute('data-target'), 10);
    const duration = 1800;
    const start    = performance.now();

    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      // Ease out
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target;
    }
    requestAnimationFrame(step);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach(c => observer.observe(c));
})();





/* ══════════════════════════════════════════════
   7. SMOOTH SCROLL — anchor links
   ══════════════════════════════════════════════ */
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();



/* ══════════════════════════════════════════════
   8. CONTACT FORM — UX feedback
   ══════════════════════════════════════════════ */
(function initForm() {
  const form = document.getElementById('contact-form');
  const submit = document.getElementById('submit-btn');
  const status = document.getElementById('form-status');

  if (!form || !submit || !status) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    submit.disabled = true;
    submit.textContent = 'Envoi en cours...';
    submit.style.opacity = '0.7';

    status.hidden = false;
    status.className = 'form-status is-loading';
    status.textContent = 'Envoi de votre message en cours…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: {
          Accept: 'application/json'
        }
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Échec de l’envoi');
      }

      status.className = 'form-status is-success';
      status.textContent =
        'Votre message a bien été envoyé ! Nous reviendrons vers vous rapidement.';

      form.reset();

      // Envoi confirmé par Web3Forms : signale un Lead (géré par js/consent.js, sous réserve de consentement).
      document.dispatchEvent(new CustomEvent('impulzia:lead'));
    } catch (error) {
      status.className = 'form-status is-error';
      status.textContent =
        'Une erreur est survenue lors de l’envoi. Veuillez réessayer ou nous contacter directement.';

    } finally {
      submit.disabled = false;
      submit.textContent = 'Envoyer le message';
      submit.style.opacity = '';
    }
  });
})();



/* ══════════════════════════════════════════════
   9. HERO GRID OVERLAY — subtle CSS grid lines
   ══════════════════════════════════════════════ */
(function initHeroGrid() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const grid = document.createElement('div');
  grid.setAttribute('aria-hidden', 'true');
  grid.style.cssText = `
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(var(--hero-grid) 1px, transparent 1px),
      linear-gradient(90deg, var(--hero-grid) 1px, transparent 1px);
    background-size: 60px 60px;
    pointer-events: none;
    z-index: 0;
  `;
  hero.appendChild(grid);
})();


/* ══════════════════════════════════════════════
   10. ARTICULATED NEURAL NETWORK
   Smooth kinematic joints & traveling synaptic pulses
   ══════════════════════════════════════════════ */
(function initArticulatedNeuralNetwork() {
  const svgs = document.querySelectorAll('.neural-articulated-svg');
  if (!svgs.length) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  svgs.forEach((svg) => {
    const get = (id) => svg.querySelector(`[id$="${id}"]`);
    const nodeA = get('node-a');
    const nodeB = get('node-b');
    const nodeC = get('node-c');
    const nodeD = get('node-d');
    const nodeE = get('node-e');
    const lineAB = get('link-a-b');
    const lineBC = get('link-b-c');
    const lineDB = get('link-d-b');
    const lineEB = get('link-e-b');
    const lineEC = get('link-e-c');
    const pulse1 = get('pulse-1');
    const pulse2 = get('pulse-2');
    const rippleC = get('ripple-c-ring');
    if (!nodeA || !nodeB || !nodeC || !lineAB || !lineBC) return;

    let isVisible = true;
    const observer = new IntersectionObserver((entries) => { isVisible = entries[0].isIntersecting; }, { threshold: 0.1 });
    observer.observe(svg);
    function lerp(start, end, amt) { return (1 - amt) * start + amt * end; }

    function frame(timestamp) {
      if (isVisible) {
        const t = timestamp;
        const bx = 180 + Math.sin(t * 0.0011) * 12;
        const by = 180 + Math.cos(t * 0.0009) * 10;
        const ax = 75 + Math.sin(t * 0.0008 + 1.2) * 8;
        const ay = 285 + Math.cos(t * 0.0013 + 0.5) * 7;
        const cx = 270 + Math.sin(t * 0.0014 + 2.1) * 11;
        const cy = 80 + Math.cos(t * 0.0010 + 1.8) * 9;
        const dx = 285 + Math.sin(t * 0.0015 + 3.0) * 12;
        const dy = 230 + Math.cos(t * 0.0012 + 2.5) * 10;
        const ex = 95 + Math.sin(t * 0.0013 + 4.2) * 10;
        const ey = 100 + Math.cos(t * 0.0016 + 3.8) * 8;
        nodeA.setAttribute('transform', `translate(${ax - 75}, ${ay - 285})`);
        nodeB.setAttribute('transform', `translate(${bx - 180}, ${by - 180})`);
        nodeC.setAttribute('transform', `translate(${cx - 270}, ${cy - 80})`);
        if (nodeD) nodeD.setAttribute('transform', `translate(${dx - 285}, ${dy - 230})`);
        if (nodeE) nodeE.setAttribute('transform', `translate(${ex - 95}, ${ey - 100})`);
        lineAB.setAttribute('x1', ax); lineAB.setAttribute('y1', ay); lineAB.setAttribute('x2', bx); lineAB.setAttribute('y2', by);
        lineBC.setAttribute('x1', bx); lineBC.setAttribute('y1', by); lineBC.setAttribute('x2', cx); lineBC.setAttribute('y2', cy);
        if (lineDB) { lineDB.setAttribute('x1', dx); lineDB.setAttribute('y1', dy); lineDB.setAttribute('x2', bx); lineDB.setAttribute('y2', by); }
        if (lineEB) { lineEB.setAttribute('x1', ex); lineEB.setAttribute('y1', ey); lineEB.setAttribute('x2', bx); lineEB.setAttribute('y2', by); }
        if (lineEC) { lineEC.setAttribute('x1', ex); lineEC.setAttribute('y1', ey); lineEC.setAttribute('x2', cx); lineEC.setAttribute('y2', cy); }
        if (rippleC) { rippleC.setAttribute('cx', cx); rippleC.setAttribute('cy', cy); }
        if (pulse1) {
          const p1 = (t * 0.0006) % 2;
          const px1 = p1 < 1 ? lerp(ax, bx, p1) : lerp(bx, cx, p1 - 1);
          const py1 = p1 < 1 ? lerp(ay, by, p1) : lerp(by, cy, p1 - 1);
          pulse1.setAttribute('cx', px1); pulse1.setAttribute('cy', py1);
        }
        if (pulse2) {
          const p2 = (t * 0.0005 + 0.6) % 2;
          const px2 = p2 < 1 ? lerp(ex, bx, p2) : lerp(bx, dx, p2 - 1);
          const py2 = p2 < 1 ? lerp(ey, by, p2) : lerp(by, dy, p2 - 1);
          pulse2.setAttribute('cx', px2); pulse2.setAttribute('cy', py2);
        }
      }
      // prefers-reduced-motion: the first frame draws a static pose, then the loop stops.
      if (!reduceMotion.matches) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    // Resume the animation if the user turns reduced motion off.
    const onMotionChange = (e) => { if (!e.matches) requestAnimationFrame(frame); };
    if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', onMotionChange);
    else if (reduceMotion.addListener) reduceMotion.addListener(onMotionChange);
  });
})();

/* ══════════════════════════════════════════════
   TESTIMONIAL CAROUSEL — advances one card every 5.5s
   ══════════════════════════════════════════════ */
(function initTestimonialCarousel() {
  const root = document.querySelector('.testimonial-carousel');
  if (!root) return;
  const viewport = root.querySelector('.testimonial-viewport');
  const track = root.querySelector('.testimonial-track');
  const cards = Array.from(track.querySelectorAll('.testimonial-card'));
  const dotsRoot = root.querySelector('.testimonial-dots');
  const prev = root.querySelector('[data-testimonial-prev]');
  const next = root.querySelector('[data-testimonial-next]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let visible = 1;
  let timer = null;
  let startX = 0;
  const maxIndex = () => Math.max(0, cards.length - 1);
  function measure() {
    visible = 1;
    index = Math.min(index, maxIndex());
    const needed = maxIndex() + 1;
    while (dotsRoot.children.length > needed) dotsRoot.lastElementChild.remove();
    while (dotsRoot.children.length < needed) {
      const dot = document.createElement('button');
      dot.type = 'button'; dot.className = 'testimonial-dot';
      dot.addEventListener('click', () => { go(Number(dot.dataset.index)); start(); });
      dotsRoot.appendChild(dot);
    }
    Array.from(dotsRoot.children).forEach((dot, i) => { dot.dataset.index = String(i); });
    render();
  }
  function render() {
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    const cardWidth = cards[0]?.getBoundingClientRect().width || 0;
    track.style.transform = `translateX(-${index * (cardWidth + gap)}px)`;
    dotsRoot.querySelectorAll('button').forEach((dot, i) => {
      dot.setAttribute('aria-current', String(i === index));
      dot.setAttribute('aria-label', `Afficher l’avis ${i + 1}`);
    });
    prev.disabled = maxIndex() === 0;
    next.disabled = maxIndex() === 0;
  }
  function go(to) { index = to > maxIndex() ? 0 : (to < 0 ? maxIndex() : to); render(); }
  function stop() { if (timer) window.clearInterval(timer); timer = null; }
  function start() { stop(); if (!reducedMotion && maxIndex() > 0 && !document.hidden) timer = window.setInterval(() => go(index + 1), 5500); }
  prev.addEventListener('click', () => { go(index - 1); start(); });
  next.addEventListener('click', () => { go(index + 1); start(); });
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  viewport.addEventListener('touchstart', e => { startX = e.changedTouches[0].clientX; }, {passive:true});
  viewport.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - startX; if (Math.abs(dx) > 45) { go(index + (dx < 0 ? 1 : -1)); start(); } }, {passive:true});
  window.addEventListener('resize', measure);
  measure(); start();
})();
