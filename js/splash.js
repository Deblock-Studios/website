/* ═══════════════════════════════════════════════════════════
   DEBLOCK STUDIOS — splash.js
   Animation du logo au chargement de l'accueil, puis fondu vers
   le site. Même déroulé que la démo logo-animation :
   le D est là → les deux crochets arrivent de l'extérieur →
   petite réaction du D quand ils se clipsent → la signature
   se compose → pause courte → l'écran s'efface sur le site.

   - Une seule fois par visite (sessionStorage « ds-splash-seen »).
   - Jamais en mouvement réduit (le script en tête de page n'active
     pas le splash ; si le réglage change, on termine sans fondu).
   - Saut possible : clic / touche (pointerdown) ou n'importe quelle
     touche du clavier.
   - Filet de sécurité : le script en tête de page retire le splash
     au bout de 5 s même si ce fichier n'a pas pu s'exécuter.
   ═══════════════════════════════════════════════════════════ */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('ds-splash-on')) return;

  const splash = document.getElementById('ds-splash');
  if (!splash) {
    root.classList.remove('ds-splash-on');
    return;
  }

  const SEEN_KEY = 'ds-splash-seen';

  const inner = splash.querySelector('.ds-splash-inner');
  const logo = splash.querySelector('.ds-splash-logo');
  const els = {
    left: logo.querySelector('.ds-bracket--left'),
    right: logo.querySelector('.ds-bracket--right'),
    dPulse: logo.querySelector('.ds-d-pulse'),
    rule: splash.querySelector('.ds-splash-rule'),
    letters: Array.from(splash.querySelectorAll('.ds-splash-wordmark .ds-ch')),
  };

  const EASE = {
    spring: 'cubic-bezier(0.16, 1.12, 0.3, 1)', // arrivée des crochets avec léger rebond
    out: 'cubic-bezier(0.16, 1, 0.3, 1)',
    soft: 'cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const END = 2350;       // logo composé + petite pause avant le fondu (~2,9 s au total)
  const FADE_OUT = 460;   // durée du fondu vers le site (alignée sur la transition CSS)

  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const anims = [];
  let timers = [];
  let leaving = false;
  let done = false;

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function anim(el, keyframes, options) {
    const a = el.animate(keyframes, Object.assign({ fill: 'both' }, options));
    anims.push(a);
    return a;
  }

  function markSeen() {
    try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* stockage indisponible */ }
  }

  function complete() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    timers = [];
    anims.forEach((a) => a.cancel());
    anims.length = 0;
    root.classList.remove('ds-splash-on', 'ds-splash-out');
    window.removeEventListener('keydown', onKey);
    if (splash.parentNode) splash.parentNode.removeChild(splash);
  }

  /* Ferme le splash : fondu normal, ou immédiat (saut, mouvement réduit). */
  function leave(instant) {
    if (done) return;
    if (leaving) {
      if (instant) complete();
      return;
    }
    leaving = true;
    markSeen();
    window.removeEventListener('keydown', onKey);
    if (instant) {
      complete();
      return;
    }
    root.classList.add('ds-splash-out');
    later(complete, FADE_OUT + 60);
  }

  /* ── Saut : clic / touche, ou n'importe quelle touche ── */
  function onSkip(e) {
    if (e.type === 'keydown' && (e.repeat || e.ctrlKey || e.metaKey || e.altKey)) return;
    leave(true);
  }
  function onKey(e) { onSkip(e); }

  splash.addEventListener('pointerdown', onSkip);
  window.addEventListener('keydown', onKey);

  /* Le réglage système « réduire les animations » passe en route : on rend la main. */
  const onReduceChange = (e) => { if (e.matches) leave(true); };
  if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', onReduceChange);
  else if (reduceQuery.addListener) reduceQuery.addListener(onReduceChange);

  /* Dernier recours : si l'onglet est masqué, on termine tout de suite. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !done) {
      leave(true);
      markSeen();
    }
  });

  /* ── Déroulé ─────────────────────────────────────────── */

  const flight = 900;

  /* 1. Le D est déjà là : simple fondu d'entrée du bloc. */
  anim(inner, [
    { opacity: 0, transform: 'translateY(0) scale(1)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 320, easing: EASE.out });

  /* 2. Les deux crochets arrivent de l'extérieur et se clipsent sur le D. */
  anim(els.left, [
    { transform: 'translateX(-3000px) rotate(-16deg) scale(0.68)', opacity: 0 },
    { offset: 0.14, opacity: 1 },
    { transform: 'translateX(0) rotate(0deg) scale(1)', opacity: 1 },
  ], { delay: 90, duration: flight, easing: EASE.spring });

  anim(els.right, [
    { transform: 'translateX(3000px) rotate(16deg) scale(0.68)', opacity: 0 },
    { offset: 0.14, opacity: 1 },
    { transform: 'translateX(0) rotate(0deg) scale(1)', opacity: 1 },
  ], { delay: 160, duration: flight, easing: EASE.spring });

  /* 3. Réaction du D au clip : il se comprime un peu puis rebondit. */
  anim(els.dPulse, [
    { transform: 'scale(1)' },
    { transform: 'scale(0.972)', offset: 0.2 },
    { transform: 'scale(1.018)', offset: 0.52 },
    { transform: 'scale(0.996)', offset: 0.78 },
    { transform: 'scale(1)' },
  ], { delay: 800, duration: 560, easing: 'ease-in-out' });

  /* 4. La signature se compose : filet orange puis lettres une par une. */
  anim(els.rule, [
    { transform: 'scaleX(0)' },
    { transform: 'scaleX(1)' },
  ], { delay: 1080, duration: 520, easing: EASE.out });

  els.letters.forEach((ch, i) => {
    anim(ch, [
      { opacity: 0, transform: 'translateY(16px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { delay: 1140 + i * 26, duration: 460, easing: EASE.soft });
  });

  /* 5. Pause courte, puis fondu de l'écran qui révèle le site. */
  later(() => leave(false), END);

  markSeen();
})();
