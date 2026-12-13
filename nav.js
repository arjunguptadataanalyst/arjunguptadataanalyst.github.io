// Fallback if a content policy blocks the homepage's early scroll guard.
// Deep links and back/forward visits keep native browser navigation.
(() => {
  if (!['/', '/index.html'].includes(location.pathname) ||
      performance.getEntriesByType?.('navigation')[0]?.type !== 'reload' ||
      history.scrollRestoration !== 'auto') return;
  history.scrollRestoration = 'manual';
  window.addEventListener('pageshow', event => {
    // Chromium can replay the saved scroll offset after pageshow.
    requestAnimationFrame(() => {
      if (!event.persisted && !location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
      history.scrollRestoration = 'auto';
    });
  }, { once: true });
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  if (window.scrollY) window.scrollTo({ top: 0, behavior: 'instant' });
})();

(() => {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const toggle = header.querySelector('.nav-toggle');
  const menu = header.querySelector('.main-nav');
  const closeMenu = () => toggle.setAttribute('aria-expanded', 'false');

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
  });
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      toggle.focus();
    }
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('click', event => {
    if (!header.contains(event.target)) closeMenu();
  });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) closeMenu();
  });
  window.matchMedia('(max-width: 50rem)').addEventListener?.('change', closeMenu);
  window.addEventListener('pagehide', closeMenu);
  header.classList.add('menu-ready');
})();

// The sticky contact strip stays on screen and cannot be a scroll target.
for (const link of document.querySelectorAll('.back-top, .brand[href="#home"]')) {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    document.getElementById('main')?.focus({preventScroll: true});
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
}
