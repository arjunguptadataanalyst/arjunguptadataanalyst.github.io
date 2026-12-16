// Enhance the charts only when native dialog support is available.
(() => {
  const figures = Array.from(document.querySelectorAll('.project-visual'));
  if (!figures.length || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  const viewer = document.createElement('dialog');
  viewer.id = 'project-viewer';
  viewer.setAttribute('aria-labelledby', 'project-title');
  viewer.innerHTML = `
    <div class="viewer-bar">
      <span class="viewer-count" aria-live="polite"></span>
      <button type="button" class="zoom">Zoom in</button>
      <button type="button" class="close" aria-label="Close chart" autofocus>Close ×</button>
    </div>
    <div class="chart-stage" tabindex="0" role="region" aria-label="Project visual"></div>
    <div class="viewer-info">
      <div><h4 id="project-title"></h4><a class="viewer-source" href="https://github.com/arjunguptadataanalyst">View project on GitHub ↗</a></div>
      <div class="viewer-buttons">
        <button type="button" aria-label="Previous chart">←</button>
        <button type="button" aria-label="Next chart">→</button>
      </div>
    </div>`;
  document.body.append(viewer);
  const stage = viewer.querySelector('.chart-stage');
  const zoom = viewer.querySelector('.zoom');
  const arrows = viewer.querySelector('.viewer-buttons');
  if (figures.length === 1) arrows.hidden = true;
  let current = 0;
  function setZoom(active) {
    stage.classList.toggle('zoomed', active);
    zoom.textContent = active ? 'Fit chart' : 'Zoom in';
    stage.scrollTo(0, 0);
  }
  function reveal(i) {
    current = (i + figures.length) % figures.length;
    const figure = figures[current];
    const image = figure.querySelector('img').cloneNode(false);
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    image.loading = 'eager';
    stage.replaceChildren(image);
    viewer.querySelector('.viewer-count').textContent = 'Visual ' + (current + 1) + ' of ' + figures.length;
    viewer.querySelector('#project-title').textContent = figure.dataset.title;
    viewer.querySelector('.viewer-source').href = figure.closest('article').querySelector('.repo-link').href;
    setZoom(false);
  }
  figures.forEach((figure,i) => {
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'expand-visual';
    open.setAttribute('aria-label', 'Enlarge ' + figure.dataset.title);
    open.setAttribute('aria-haspopup', 'dialog');
    open.innerHTML = '<span aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4H4v5m11-5h5v5M4 15v5h5M20 15v5h-5"/></svg></span> Enlarge';
    open.addEventListener('click', () => { reveal(i); viewer.showModal(); });
    figure.append(open);
  });
  arrows.firstElementChild.onclick = () => reveal(current - 1);
  arrows.lastElementChild.onclick = () => reveal(current + 1);
  zoom.onclick = () => { setZoom(!stage.classList.contains('zoomed')); stage.focus(); };
  stage.onclick = () => setZoom(!stage.classList.contains('zoomed'));
  viewer.querySelector('.close').onclick = () => viewer.close();
  viewer.addEventListener('keydown', e => {
    if (stage.classList.contains('zoomed') || figures.length < 2) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      reveal(current + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  viewer.addEventListener('click', e => {
    if (e.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => stage.replaceChildren());
})();
