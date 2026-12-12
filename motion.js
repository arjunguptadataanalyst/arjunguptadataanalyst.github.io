// Keep the static document fully visible, even if a browser skips animation.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const elements = document.querySelectorAll([
    '.section-title', '.card', '.study-stats', '.margin-chart',
    '.about h2', '.about > div:nth-child(2) > p', '.about dl > div',
    '.experience-top h2', '.employer-name', '.experience-list > div', '.csr-brands > li', '.implementation', '.lecture',
    '.dataset-links li', '.credential-group', '.training > h2', '.training-grid > div',
    '.contact h2', '.contact .actions', '.detail section h2', '.detail section p', '.margin-tool'
  ].join(','));
  const seen = new WeakSet();
  const observer = new IntersectionObserver(entries => {
    const siblings = new Map();
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      observer.unobserve(el);
      if (reduced.matches || seen.has(el)) continue;
      seen.add(el);
      // Don't replay a whole screen on history restoration or a jump to a deep link.
      if (entry.boundingClientRect.bottom < 0 || el.matches(':focus-within')) continue;
      const group = el.parentElement;
      const index = siblings.get(group) || 0;
      siblings.set(group, index + 1);
      if (index) el.style.setProperty('--lag', Math.min(3, index) * 85 + 'ms');
      el.classList.add('in-view');
    }
  }, {threshold: 0});
  function syncMotion() {
    observer.disconnect();
    for (const el of elements) {
      if (reduced.matches) el.classList.remove('in-view');
      else if (!seen.has(el)) observer.observe(el);
    }
  }
  syncMotion();
  reduced.addEventListener('change', syncMotion);
})();
