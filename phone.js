// Phones only: a bottom menu, and the home page shown one part at a time. Every part
// stays in the same document, so its address, text and links match the laptop version.
// The head of index.html adds `paged` to <html> before the first paint.
(() => {
  const root = document.documentElement;
  const phone = matchMedia('(max-width: 41.99rem) and (any-pointer: coarse)');
  const parts = {
    home: ['Home', 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z'],
    work: ['Projects', 'M4 20V10m5.5 10V4M15 20v-7m5 7V7'],
    about: ['About', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 3.8-6 8-6s7.4 2 8 6'],
    experience: ['Career', 'M3 8h18v12H3zM9 8V4h6v4M3 13h18'],
    contact: ['Contact', 'M3 5h18v14H3zM3 6l9 7 9-7']
  };
  const isHome = Boolean(document.querySelector('main > section#work'));

  const bar = document.createElement('nav');
  bar.className = 'phone-bar';
  bar.setAttribute('aria-label', 'Main sections');
  bar.innerHTML = Object.entries(parts).map(([name, [label, icon]]) =>
    `<a href="${isHome ? '' : '/'}#${name}" data-part="${name}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${icon}"/></svg>${label}</a>`).join('');
  const place = () => { if (phone.matches && !bar.isConnected) document.body.append(bar); };
  place();
  phone.addEventListener?.('change', place);
  const mark = name => {
    for (const link of bar.children) {
      if (link.dataset.part === name) link.setAttribute('aria-current', isHome ? 'true' : 'location');
      else link.removeAttribute('aria-current');
    }
  };
  if (!isHome) {
    if (document.querySelector('main > a.case-link[href="/#work"]')) mark('work');
    return;
  }

  // style.css lists which sections belong to each part.
  const partOf = hash => {
    const target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!target || target === document.body) return 'home';
    return getComputedStyle(target.closest('main > section') || document.body).getPropertyValue('--part').trim() || 'home';
  };
  const show = name => {
    const changed = root.dataset.part !== name;
    root.dataset.part = name;
    mark(name);
    return changed;
  };
  const jump = hash => {
    const target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target && target !== document.body && !target.matches('main > section:is(#work,#about,#experience,#contact)')) target.scrollIntoView({ behavior: 'instant' });
    else window.scrollTo({ top: 0, behavior: 'instant' });
  };

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link || !phone.matches || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.matches('.back-top') || link.origin !== location.origin || link.pathname !== location.pathname || !link.hash) return;
    event.preventDefault();
    event.stopPropagation();
    document.querySelector('.nav-toggle')?.setAttribute('aria-expanded', 'false');
    if (link.hash !== (location.hash || '#home')) history.pushState(null, '', link.hash);
    show(partOf(link.hash));
    jump(link.hash);
    document.getElementById('main').focus({ preventScroll: true });
  }, true);
  addEventListener('popstate', () => { if (phone.matches && show(partOf(location.hash))) jump(location.hash); });

  const start = () => {
    root.classList.toggle('paged', phone.matches);
    show(partOf(location.hash));
  };
  phone.addEventListener?.('change', start);
  start();
  if (phone.matches && location.hash) jump(location.hash);
})();
