// Native image and source links still work without dialog support.
(() => {
  const dialog = document.getElementById('lecture-viewer');
  if (!dialog || !dialog.showModal) return;
  const stage = dialog.querySelector('.viewer-stage');
  const source = dialog.querySelector('.viewer-source');
  const title = dialog.querySelector('#viewer-heading');
  const count = dialog.querySelector('.viewer-count');
  const zoom = dialog.querySelector('.viewer-zoom');
  const controls = dialog.querySelector('.viewer-buttons');
  const [prev, next] = controls.querySelectorAll('button');
  let group, photos, index;

  function magnify(on) {
    stage.classList.toggle('zoomed', on);
    zoom.textContent = on ? 'Fit image' : 'Zoom in';
    stage.scrollTo(0, 0);
  }

  function showPhoto(n) {
    index = (n + photos.length) % photos.length;
    const link = photos[index];
    const caption = link.parentElement.querySelector('figcaption');
    const image = link.querySelector('img').cloneNode(false);
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    image.loading = 'eager';
    image.src = link.href;
    stage.replaceChildren(image);
    magnify(false);
    const heading = caption.querySelector('h4').textContent;
    const author = caption.querySelector('.student-credit');
    title.textContent = author ? heading + ' · ' + author.firstChild.textContent.trim() : heading;
    source.href = (caption.querySelector('a') || group.querySelector('.summit-links a')).href;
    controls.hidden = photos.length === 1;
    const label = author ? 'Project' : 'Photo';
    count.textContent = controls.hidden ? 'Roundtable' : label + ' ' + (index + 1) + ' of ' + photos.length;
  }
  document.querySelectorAll('.show-photo').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
      group = link.closest('.lecture-showcase, .summit-feature');
      if (!group) return;
      photos = Array.from(group.querySelectorAll('.show-photo'));
      e.preventDefault();
      showPhoto(photos.indexOf(link));
      dialog.showModal();
    });
  });
  prev.addEventListener('click', () => showPhoto(index - 1));
  next.addEventListener('click', () => showPhoto(index + 1));
  zoom.addEventListener('click', () => {
    magnify(!stage.classList.contains('zoomed'));
    if (stage.classList.contains('zoomed')) stage.focus({ preventScroll: true });
  });
  stage.addEventListener('click', () => magnify(!stage.classList.contains('zoomed')));
  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', e => {
    if (controls.hidden || stage.classList.contains('zoomed')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      showPhoto(index + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => stage.replaceChildren());
})();
