// Pointer effects: a soft light follows the mouse, cards light up where it rests,
// and each click scatters a few chart marks. Nothing is added to the page until a
// visitor moves or clicks, so the content, layout and markup stay as they are.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const lit = '.card, .focus-link';

  // Light behind the content, trailing the mouse.
  let glow, frame = 0, last = 0, x = 0, y = 0, toX = 0, toY = 0;
  const place = () => { glow.style.transform = `translate3d(${x}px,${y}px,0)`; };
  const follow = now => {
    const step = 1 - Math.exp(-Math.min(now - last, 50) / 110);
    last = now;
    x += (toX - x) * step;
    y += (toY - y) * step;
    if (Math.abs(toX - x) + Math.abs(toY - y) < 0.5) {
      x = toX; y = toY; frame = 0;
    } else {
      frame = requestAnimationFrame(follow);
    }
    place();
  };
  const hideGlow = () => glow?.classList.remove('on');

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !canHover.matches || reduced.matches) return hideGlow();
    toX = event.clientX;
    toY = event.clientY;
    if (!glow) {
      glow = document.createElement('div');
      glow.className = 'pointer-glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.append(glow);
    }
    if (!glow.classList.contains('on')) {
      x = toX; y = toY;
      place();
      glow.classList.add('on');
    }
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(follow);
    }
    const card = event.target.closest?.(lit);
    if (card) {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--light-x', toX - box.left + 'px');
      card.style.setProperty('--light-y', toY - box.top + 'px');
    }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hideGlow);

  // Click marks: the dots and bars of a chart, in the site's own colours.
  const colours = ['#c5ff78', '#c5ff78', '#98d8d2', '#f4f5ed'];
  const limit = 220;
  let canvas, pen, marks = [], drawing = 0, before = 0;
  const fit = () => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
  };
  const draw = now => {
    const seconds = Math.min(now - before, 40) / 1000;
    before = now;
    pen.clearRect(0, 0, innerWidth, innerHeight);
    marks = marks.filter(mark => (mark.age += seconds) < mark.life);
    const drag = Math.exp(-3.4 * seconds);
    for (const mark of marks) {
      mark.vx *= drag;
      mark.vy = mark.vy * drag + 150 * seconds;
      mark.x += mark.vx * seconds;
      mark.y += mark.vy * seconds;
      const left = 1 - mark.age / mark.life;
      pen.globalAlpha = Math.min(1, left * 1.8);
      pen.fillStyle = mark.colour;
      if (mark.bar) {
        pen.fillRect(mark.x - 1.5, mark.y - mark.size * 1.6, 3, mark.size * 3.2);
      } else {
        pen.beginPath();
        pen.arc(mark.x, mark.y, mark.size * (0.5 + left / 2), 0, Math.PI * 2);
        pen.fill();
      }
    }
    if (marks.length) {
      drawing = requestAnimationFrame(draw);
    } else {
      drawing = 0;
      canvas.remove(); // Leave no full-screen layer behind between clicks.
    }
  };
  const scatter = (left, top) => {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'click-marks';
      canvas.setAttribute('aria-hidden', 'true');
      pen = canvas.getContext('2d');
    }
    if (!pen) return;
    if (!canvas.isConnected) {
      fit();
      document.body.append(canvas);
    }
    const count = 16;
    const turn = Math.random() * Math.PI;
    for (let i = 0; i < count && marks.length < limit; i++) {
      const angle = turn + (i + Math.random() * 0.7) / count * Math.PI * 2;
      const speed = 90 + Math.random() * 190;
      marks.push({
        x: left, y: top, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
        size: 1.6 + Math.random() * 1.7, bar: i % 4 === 0,
        colour: colours[i % colours.length], age: 0, life: 0.5 + Math.random() * 0.35
      });
    }
    if (!drawing) {
      before = performance.now();
      drawing = requestAnimationFrame(draw);
    }
  };
  const allowed = target => !reduced.matches && !target.closest?.('input, select, textarea, dialog');

  let touch = null;
  document.addEventListener('pointerdown', event => {
    touch = null;
    if (!event.isPrimary || event.button || !allowed(event.target)) return;
    if (event.pointerType === 'mouse') scatter(event.clientX, event.clientY);
    else touch = { x: event.clientX, y: event.clientY, at: event.timeStamp };
  }, { passive: true });
  // On a touch screen only a tap counts. A scroll or a long press leaves no marks.
  document.addEventListener('pointerup', event => {
    if (!touch || !event.isPrimary) return;
    const moved = Math.hypot(event.clientX - touch.x, event.clientY - touch.y);
    if (moved < 10 && event.timeStamp - touch.at < 450) scatter(event.clientX, event.clientY);
    touch = null;
  }, { passive: true });
  document.addEventListener('pointercancel', () => { touch = null; });
  addEventListener('resize', () => { if (canvas?.isConnected) fit(); });
})();
