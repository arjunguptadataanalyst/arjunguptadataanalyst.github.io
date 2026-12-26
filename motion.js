// Progressive enhancement: every block starts readable. A visit can reveal it once.
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 50rem), (pointer: coarse)');
  // On a touch screen effects.js pops up the chart in each project card. One movement is enough.
  const popped = matchMedia('(hover: hover) and (pointer: fine)').matches ? null : '.cards > .card';
  const targets = document.querySelectorAll([
    '.section-title', '.card', '.about h2', '.about > div:nth-child(2) > p', '.about dl > div',
    ':is(#skills, #education, #credentials, #insights) > div:first-child > p:not(.eyebrow)',
    ':is(#skills, #credentials, #insights) .focus-link',
    '.experience-top h2', '.employer-name', '.experience-list > div', '.csr-brands > li', '.implementation',
    '.lecture', '.student-card', '.summit-feature', '.dataset-links li', '.credential-group',
    '.training > h2', '.training-grid > div',
    '.contact h2', '.contact .actions', '.detail section h2', '.detail section p', '.margin-tool'
  ].join(','));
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
      const animation = el.animate([
        { opacity: small ? 0.35 : 0.12, translate: '0 ' + offset + 'px' },
        { opacity: 1, translate: '0 0' }
      ], {
        duration: small ? 380 : isCard ? 660 : 540,
        delay: small ? 0 : Math.min(3, order) * 55,
        easing: 'cubic-bezier(.21,.8,.25,1)', fill: 'backwards'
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
})();

