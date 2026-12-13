/* ═══════════════════════════════════════════════
   IMPULZIA — Consentement cookies & Meta Pixel
   ───────────────────────────────────────────────
   - Aucun traceur publicitaire n'est chargé sans accord explicite.
   - L'absence de réponse n'est jamais un consentement.
   - Le choix est conservé 6 mois (localStorage, clé "impulzia_consent").
   - Événements Meta : PageView, ViewContent, Contact, Lead.
   - Aucune donnée personnelle n'est transmise dans les paramètres.

   Points d'intégration :
   - Toute section [data-meta-viewcontent="Nom"] déclenche ViewContent
     (une fois par page) lorsqu'elle est réellement consultée.
   - document.dispatchEvent(new CustomEvent('impulzia:lead'))
     déclenche Lead : à émettre uniquement après un envoi réussi.
   - Tout élément [data-consent-open] rouvre le panneau de préférences.
   ═══════════════════════════════════════════════ */

(function () {
  'use strict';

  if (window.ImpulziaConsent) return; // protection contre une double inclusion

  var PIXEL_ID = '1379076520875549';
  var STORAGE_KEY = 'impulzia_consent';
  var CONSENT_VERSION = 1;
  var CONSENT_MAX_AGE = 182 * 24 * 60 * 60 * 1000; // ~6 mois

  /* Chemin de la politique de confidentialité, relatif à ce script
     (fonctionne depuis la racine comme depuis /realisations/). */
  var scriptSrc = (document.currentScript && document.currentScript.src) || '';
  var POLICY_URL = scriptSrc
    ? new URL('../politique-confidentialite.html', scriptSrc).href
    : '/politique-confidentialite.html';

  /* ── 1. Stockage du choix ───────────────────── */
  var memoryConsent = null; // repli si localStorage est indisponible

  function readConsent() {
    var c = memoryConsent;
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) c = JSON.parse(raw);
    } catch (e) { /* stockage indisponible : on garde la valeur mémoire */ }
    if (!c || c.v !== CONSENT_VERSION || typeof c.ads !== 'boolean') return null;
    if (typeof c.ts !== 'number' || Date.now() - c.ts > CONSENT_MAX_AGE) return null;
    return c;
  }

  function saveConsent(ads) {
    var c = { v: CONSENT_VERSION, ads: !!ads, ts: Date.now() };
    memoryConsent = c;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (e) { /* ignoré */ }
    return c;
  }

  /* ── 2. Meta Pixel ──────────────────────────── */
  var pixel = { loaded: false, active: false };

  function loadPixel() {
    if (pixel.loaded) {
      if (!pixel.active) {
        window.fbq('consent', 'grant');
        pixel.active = true;
      }
      return;
    }

    /* Code de base officiel Meta (sans la balise <noscript>, qui
       enverrait un PageView sans consentement). */
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */

    // Désactive la détection automatique d'événements (clics, métadonnées) :
    // évite les doublons et toute collecte non maîtrisée.
    window.fbq('set', 'autoConfig', false, PIXEL_ID);
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');

    pixel.loaded = true;
    pixel.active = true;
  }

  function disablePixel() {
    if (pixel.loaded && pixel.active) window.fbq('consent', 'revoke');
    pixel.active = false;
    deleteMetaCookies();
  }

  function deleteMetaCookies() {
    var names = ['_fbp', '_fbc'];
    var host = window.location.hostname;
    var parts = host.split('.');
    var domains = ['', host, '.' + host];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    names.forEach(function (name) {
      domains.forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' +
          (d ? '; domain=' + d : '') + '; SameSite=Lax';
      });
    });
  }

  /* Envoi d'un événement standard : uniquement si le consentement est actif. */
  function track(eventName, params) {
    if (!pixel.active || typeof window.fbq !== 'function') return false;
    window.fbq('track', eventName, params || {});
    return true;
  }

  function applyConsent(c) {
    if (c && c.ads) loadPixel();
    else disablePixel();
  }

  /* ── 3. Événements ──────────────────────────── */

  // ViewContent : sections d'offre/service réellement consultées (1 fois par section et par page).
  function initViewContent() {
    var sections = document.querySelectorAll('[data-meta-viewcontent]');
    if (!sections.length || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var visible = entry.intersectionRect.height;
        var needed = Math.min(entry.boundingClientRect.height, window.innerHeight) * 0.5;
        if (visible < needed) return;
        var el = entry.target;
        var sent = track('ViewContent', {
          content_name: el.getAttribute('data-meta-viewcontent'),
          content_category: 'Offre'
        });
        if (sent) observer.unobserve(el); // sans consentement : on réessaiera plus tard
      });
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });

    sections.forEach(function (s) { observer.observe(s); });
  }

  // Contact : clic sur WhatsApp, téléphone ou e-mail (1 fois par canal et par page).
  var contactSent = {};

  function contactChannel(href) {
    if (/^tel:/i.test(href)) return 'Téléphone';
    if (/^mailto:/i.test(href)) return 'Email';
    if (/^whatsapp:|\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|(www\.)?whatsapp\.com)\b/i.test(href)) return 'WhatsApp';
    return null;
  }

  function initContact() {
    document.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!link) return;
      var channel = contactChannel(link.getAttribute('href') || '');
      if (!channel || contactSent[channel]) return;
      if (track('Contact', { content_name: channel })) contactSent[channel] = true;
    }, true);
  }

  // Lead : uniquement sur l'événement émis après un envoi de formulaire réussi.
  function initLead() {
    document.addEventListener('impulzia:lead', function () {
      track('Lead', { content_name: 'Formulaire de contact' });
    });
  }

  /* ── 4. Bannière & préférences ──────────────── */
  var banner = null;
  var lastFocus = null;

  function buildBanner() {
    var el = document.createElement('div');
    el.className = 'cookie-consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'false');
    el.setAttribute('aria-labelledby', 'cookie-consent-title');
    el.setAttribute('aria-describedby', 'cookie-consent-desc');
    el.hidden = true;
    el.innerHTML =
      '<div class="cookie-consent__inner">' +
        '<p class="cookie-consent__title" id="cookie-consent-title">Vos préférences cookies</p>' +
        '<p class="cookie-consent__text" id="cookie-consent-desc">' +
          'Avec votre accord, nous utilisons le pixel Meta pour mesurer l’efficacité de nos campagnes publicitaires. ' +
          'Vous pouvez refuser sans conséquence sur votre navigation et modifier votre choix à tout moment. ' +
          '<a href="' + POLICY_URL + '">Politique de confidentialité</a>' +
        '</p>' +
        '<div class="cookie-consent__prefs" hidden>' +
          '<div class="cookie-consent__option">' +
            '<input type="checkbox" id="cookie-opt-essential" checked disabled />' +
            '<label for="cookie-opt-essential"><strong>Essentiels</strong>' +
              '<span>Nécessaires au fonctionnement du site et à la mémorisation de votre choix. Toujours actifs.</span></label>' +
          '</div>' +
          '<div class="cookie-consent__option">' +
            '<input type="checkbox" id="cookie-opt-ads" />' +
            '<label for="cookie-opt-ads"><strong>Publicité et mesure des campagnes</strong>' +
              '<span>Meta Pixel (Meta Platforms) : mesure des visites et des prises de contact issues de nos publicités.</span></label>' +
          '</div>' +
        '</div>' +
        '<div class="cookie-consent__actions">' +
          '<button type="button" class="cookie-btn cookie-btn--ghost" data-consent-action="customize">Personnaliser</button>' +
          '<button type="button" class="cookie-btn cookie-btn--ghost" data-consent-action="save" hidden>Enregistrer mes choix</button>' +
          '<button type="button" class="cookie-btn cookie-btn--outline" data-consent-action="reject">Tout refuser</button>' +
          '<button type="button" class="cookie-btn cookie-btn--primary" data-consent-action="accept">Tout accepter</button>' +
        '</div>' +
      '</div>';

    el.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-consent-action]');
      if (!btn) return;
      var action = btn.getAttribute('data-consent-action');
      if (action === 'accept') decide(true);
      else if (action === 'reject') decide(false);
      else if (action === 'save') decide(el.querySelector('#cookie-opt-ads').checked);
      else if (action === 'customize') showPrefs(true);
    });

    // Échap ferme uniquement un panneau rouvert (un choix existe déjà) : jamais un consentement.
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && readConsent()) hideBanner();
    });

    document.body.appendChild(el);
    return el;
  }

  function showPrefs(show) {
    banner.querySelector('.cookie-consent__prefs').hidden = !show;
    banner.querySelector('[data-consent-action="customize"]').hidden = show;
    banner.querySelector('[data-consent-action="save"]').hidden = !show;
    if (show) banner.querySelector('#cookie-opt-ads').focus();
  }

  function showBanner(opts) {
    if (!banner) banner = buildBanner();
    var prefs = !!(opts && opts.prefs);
    var c = readConsent();
    if (opts && opts.focus) lastFocus = document.activeElement;
    banner.querySelector('#cookie-opt-ads').checked = !!(c && c.ads);
    banner.hidden = false; // afficher avant de déplacer le focus
    showPrefs(prefs);
    if (!(opts && opts.focus)) return;
    if (!prefs) banner.querySelector('[data-consent-action="accept"]').focus();
  }

  function hideBanner() {
    if (!banner) return;
    banner.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    lastFocus = null;
  }

  function decide(ads) {
    applyConsent(saveConsent(ads));
    hideBanner();
  }

  function openPreferences() {
    showBanner({ prefs: true, focus: true });
  }

  // Lien « Gestion des cookies » ajouté au pied de page de chaque page.
  function injectFooterLink() {
    var legal = document.querySelector('.footer-legal-links');
    if (!legal || legal.querySelector('[data-consent-open]')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'footer-cookie-btn';
    btn.setAttribute('data-consent-open', '');
    btn.textContent = 'Gestion des cookies';
    legal.appendChild(btn);
  }

  function initOpeners() {
    document.addEventListener('click', function (e) {
      var opener = e.target && e.target.closest ? e.target.closest('[data-consent-open]') : null;
      if (!opener) return;
      e.preventDefault();
      openPreferences();
    });
  }

  /* ── 5. Démarrage ───────────────────────────── */
  function init() {
    injectFooterLink();
    initOpeners();
    initViewContent();
    initContact();
    initLead();

    var c = readConsent();
    if (c) applyConsent(c);
    else showBanner();

    // Choix modifié dans un autre onglet : on l'applique ici aussi.
    window.addEventListener('storage', function (e) {
      if (e.key !== STORAGE_KEY) return;
      var updated = readConsent();
      if (!updated) return;
      applyConsent(updated);
      hideBanner();
    });
  }

  window.ImpulziaConsent = {
    open: openPreferences,
    get: readConsent
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
