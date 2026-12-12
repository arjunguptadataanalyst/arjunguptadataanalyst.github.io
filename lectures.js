// Enhance local photo links with a keyboard-accessible viewer. Keep links usable if dialog is unsupported.
(() => {
  const dialog = document.getElementById('lecture-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const photos = Array.from(document.querySelectorAll('.lecture-photo'));
  if (!photos.length) return;
  const stage = dialog.querySelector('.viewer-stage');
  const source = dialog.querySelector('.viewer-source');
  const title = dialog.querySelector('#viewer-heading');
  const count = dialog.querySelector('.viewer-count');
  let index = 0;

  function showPhoto(next) {
    index = (next + photos.length) % photos.length;
    const photo = photos[index];
    const caption = photo.parentElement.querySelector('figcaption');
    const image = photo.querySelector('img').cloneNode(false);
    image.loading = 'eager';
    stage.replaceChildren(image);
    title.textContent = caption.querySelector('h4').textContent;
    source.href = caption.querySelector('a').href;
    count.textContent = 'Photo ' + (index + 1) + ' of ' + photos.length;
  }

  photos.forEach((photo, n) => {
    photo.setAttribute('aria-haspopup', 'dialog');
    photo.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      showPhoto(n);
      dialog.showModal();
    });
  });
  const [prev, next] = dialog.querySelectorAll('.viewer-buttons button');
  prev.addEventListener('click', () => showPhoto(index - 1));
  next.addEventListener('click', () => showPhoto(index + 1));
  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => stage.replaceChildren());
})();
