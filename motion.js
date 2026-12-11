// Animate an element once it enters view. The document is readable before this runs.
(() => {
  if (!('IntersectionObserver' in window) ||
      !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  const targets = document.querySelectorAll(
    '.section-title, .card, .about h2, .training h2, .training-grid > div, ' +
    '.experience-list > div, .contact h2, .detail section h2'
  );
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: .08 });

  for (const target of targets) observer.observe(target);
})();
