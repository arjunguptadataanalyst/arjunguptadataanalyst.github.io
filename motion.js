// Progressive enhancement: every block starts readable. A visit can reveal it once.
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 50rem), (pointer: coarse)');
  // On a touch screen effects.js pops up the chart in each project card. One movement is enough.
  const popped = matchMedia('(hover: hover) and (pointer: fine)').matches ? null : '.cards > .card';
  const targets = document.querySelectorAll([
    '.section-title h2', '.section-title > p:last-child', '.card', '.about h2', '.about > div:nth-child(2) > p', '.about dl > div',
    ':is(#skills, #education, #credentials, #insights) > div:first-child > p:not(.eyebrow)',
    ':is(#skills, #credentials, #insights) .focus-link',
    '.experience-top h2', '.employer-name', '.experience-list > div', '.csr-brands > li', '.implementation',
    '.student-heading h3', '#lecture-title', '.lecture', '.student-card', '.summit-feature', '.dataset-links li', '.credential-group',
    '.training > h2', '.training-grid > div',
    '.contact h2', '.contact .actions', '.detail section h2', '.detail section p', '.margin-tool'
  ].join(','));
  const reveal = 'cubic-bezier(.21,.8,.25,1)', travel = 'cubic-bezier(.77,0,.175,1)', drawer = 'cubic-bezier(.32,.72,0,1)';
  const pauses = [0, 45, 105, 150]; // Uneven gaps read as one wave instead of a queue.
  const consumed = new WeakSet();
  const active = new Map();
  const settle = element => {
    const animation = active.get(element);
    if (!animation) return;
    active.delete(element);
    animation.cancel(); // The base styles are the fully visible final state.
  };
  const settleAll = () => active.forEach((_, element) => settle(element));
  const observer = new IntersectionObserver(entries => {
    const groups = new Map();
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      observer.unobserve(el);
      if (consumed.has(el)) continue;
      consumed.add(el);
      const bounds = entry.boundingClientRect;
      if (reduced.matches || document.hidden || bounds.bottom < 0 ||
          el.matches(':focus-within') || bounds.top < 0) continue;
      const small = compact.matches;
      const order = groups.get(el.parentElement) || 0;
      groups.set(el.parentElement, order + 1);
      const isCard = el.matches('.card, .lecture, .student-card, .summit-feature');
      const offset = small ? 12 : isCard ? 28 : 20;
      // The heading leads: it rises through its own edge. Everything after it moves less.
      const leads = !small && el.matches('h2, h3');
      const animation = el.animate(leads ? [
        { opacity: 0.2, translate: '0 .45em', clipPath: 'inset(-20% -5% 100%)' },
        { opacity: 1, translate: '0 0', clipPath: 'inset(-20% -5% -25%)' }
      ] : [
        { opacity: small ? 0.35 : 0.12, translate: '0 ' + offset + 'px' },
        { opacity: 1, translate: '0 0' }
      ], {
        duration: small ? 380 : isCard || leads ? 660 : 540,
        delay: small ? 0 : pauses[Math.min(3, order)],
        easing: reveal, fill: 'backwards'
      });
      active.set(el, animation);
      animation.onfinish = animation.oncancel = () => active.delete(el);
    }
  }, { rootMargin: '0px 0px 22px 0px' });
  const observe = () => {
    observer.disconnect();
    settleAll();
    if (!reduced.matches) {
      for (const el of targets) {
        // A figure within a featured project should move with its parent, never twice.
        if (!consumed.has(el) && !(popped && el.matches(popped)) && !el.parentElement?.closest('.student-card, .summit-feature')) {
          observer.observe(el);
        }
      }
    }
  };
  document.addEventListener('focusin', e => {
    active.forEach((_, el) => { if (el.contains(e.target)) settle(el); });
  });
  window.addEventListener('pagehide', settleAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) settleAll(); });
  reduced.addEventListener?.('change', observe);
  observe();

  // Career lines draw from the first role to the last, and each dot lands as the line
  // passes it. The share bars grow to their values.
  const drawn = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      drawn.unobserve(target);
      if (reduced.matches) continue;
      if (target.matches('.bar')) {
        target.firstElementChild.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 800, delay: 180, easing: reveal, fill: 'backwards' });
        continue;
      }
      const duration = 900;
      target.animate({ transform: ['scaleY(0)', 'scaleY(1)'] }, { duration, easing: travel, pseudoElement: '::before' });
      for (const role of target.children) {
        role.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], {
          duration: 260, delay: 200 + 0.55 * duration * role.offsetTop / target.offsetHeight,
          easing: reveal, fill: 'backwards', pseudoElement: '::before'
        });
      }
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.experience-list, #skills .bar').forEach(el => drawn.observe(el));

  // The menu marks the part of the home page being read.
  const parts = new Map();
  for (const link of document.querySelectorAll('.main-nav a[href^="/#"], .main-nav a[href^="#"]')) {
    const part = document.getElementById(link.hash.slice(1));
    if (part && part.matches('main > section')) parts.set(part, link);
  }
  if (parts.size) {
    const reading = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) parts.get(target)?.setAttribute('aria-current', 'location');
        else parts.get(target)?.removeAttribute('aria-current');
      }
    }, { rootMargin: '-38% 0px -61% 0px' });
    for (const part of parts.keys()) reading.observe(part);
  }

  // An enlarged picture grows out of the one that was pressed. Keyboard use opens it at once.
  window.growFrom = (dialog, source, event) => {
    if (reduced.matches || !event.detail) return;
    const from = source.getBoundingClientRect(), to = dialog.getBoundingClientRect();
    for (const image of dialog.querySelectorAll('img')) image.getAnimations().forEach(animation => animation.cancel());
    const x = from.left + from.width / 2 - to.left - to.width / 2;
    const y = from.top + from.height / 2 - to.top - to.height / 2;
    dialog.animate([
      { transform: `translate(${x}px,${y}px) scale(${Math.max(0.2, from.width / to.width)})`, opacity: 0.3 },
      { opacity: 1, offset: 0.4 },
      { transform: 'translate(0,0) scale(1)', opacity: 1 }
    ], { duration: 340, easing: drawer });
  };

  // Opening a case study carries the chart across to the new page. style.css does the rest.
  document.addEventListener('click', event => {
    const link = event.target.closest?.('.card a[href]');
    if (!link || link.origin !== location.origin) return;
    document.querySelectorAll('.card img').forEach(image => { image.style.viewTransitionName = ''; });
    link.closest('.card').querySelector('.project-visual img').style.viewTransitionName = 'chart';
  });
})();
