// Pointer effects: a faint light trails the mouse, a project chart leans towards it,
// and a click sends out a small ring of dots. Nothing here changes the layout, and
// the page reads the same without this file.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const mouse = event => event.pointerType === 'mouse' && canHover.matches && !reduced.matches;

  // One loop eases every moving part towards its target, then stops.
  const moving = new Set();
  let frame = 0, last = 0;
  const tick = now => {
    const gone = Math.min(now - last, 50);
    last = now;
    for (const part of moving) {
      const step = 1 - Math.exp(-gone / part.lag);
      part.x += (part.toX - part.x) * step;
      part.y += (part.toY - part.y) * step;
      if (Math.abs(part.toX - part.x) + Math.abs(part.toY - part.y) < part.near) {
        part.x = part.toX;
        part.y = part.toY;
        moving.delete(part);
      }
      part.draw();
    }
    frame = moving.size ? requestAnimationFrame(tick) : 0;
  };
  const move = (part, x, y) => {
    part.toX = x;
    part.toY = y;
    moving.add(part);
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  // Light behind the content. A card also carries it across its own surface.
  let glow;
  const light = { x: 0, y: 0, toX: 0, toY: 0, lag: 130, near: 0.5,
    draw() { glow.style.transform = `translate3d(${this.x}px,${this.y}px,0)`; } };
  const hideLight = () => glow?.classList.remove('on');
  document.addEventListener('pointermove', event => {
    if (!mouse(event)) return hideLight();
    const { clientX, clientY } = event;
    if (!glow) {
      glow = document.createElement('div');
      glow.className = 'pointer-glow';
      glow.setAttribute('aria-hidden', 'true');
      document.body.append(glow);
    }
    if (!glow.classList.contains('on')) {
      light.x = clientX;
      light.y = clientY;
      glow.classList.add('on');
    }
    move(light, clientX, clientY);
    const surface = event.target.closest?.('.card, .focus-link');
    if (surface) {
      const box = surface.getBoundingClientRect();
      surface.style.setProperty('--light-x', clientX - box.left + 'px');
      surface.style.setProperty('--light-y', clientY - box.top + 'px');
    }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', hideLight);

  // The chart in a card leans with the mouse. style.css lifts it off the surface.
  for (const card of document.querySelectorAll('.card')) {
    const chart = card.querySelector('.project-visual');
    if (!chart) continue;
    const lean = { x: 0, y: 0, toX: 0, toY: 0, lag: 110, near: 0.004,
      draw() {
        chart.style.setProperty('--lean-x', (this.y * -3).toFixed(3) + 'deg');
        chart.style.setProperty('--lean-y', (this.x * 4).toFixed(3) + 'deg');
      } };
    card.addEventListener('pointermove', event => {
      if (!mouse(event)) return;
      const box = card.getBoundingClientRect();
      move(lean, (event.clientX - box.left) / box.width * 2 - 1, (event.clientY - box.top) / box.height * 2 - 1);
    }, { passive: true });
    card.addEventListener('pointerleave', () => { if (lean.x || lean.y || moving.has(lean)) move(lean, 0, 0); });
  }

  // A click or tap: eight dots ease outwards and fade.
  const life = 460;
  let canvas, pen, rings = [], drawing = 0;
  const fit = () => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.fillStyle = '#c5ff78';
  };
  const draw = now => {
    pen.clearRect(0, 0, innerWidth, innerHeight);
    rings = rings.filter(ring => now - ring.start < life);
    for (const ring of rings) {
      const time = Math.max(0, now - ring.start) / life;
      const reach = 6 + 24 * (1 - (1 - time) ** 3);
      pen.globalAlpha = 0.9 * (1 - time) ** 1.4;
      pen.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = ring.turn + i * Math.PI / 4;
        const far = reach * (i % 2 ? 0.72 : 1);
        const x = ring.x + Math.cos(angle) * far, y = ring.y + Math.sin(angle) * far;
        const size = (i % 2 ? 1.4 : 2.1) * (1 - time * 0.5);
        pen.moveTo(x + size, y);
        pen.arc(x, y, size, 0, Math.PI * 2);
      }
      pen.fill();
    }
    drawing = rings.length ? requestAnimationFrame(draw) : 0;
    if (!drawing) canvas.remove(); // Leave no full-screen layer behind between clicks.
  };
  const ring = (x, y) => {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'click-dots';
      canvas.setAttribute('aria-hidden', 'true');
      pen = canvas.getContext('2d');
    }
    if (!pen) return;
    if (!canvas.isConnected) {
      fit();
      document.body.append(canvas);
    }
    rings.push({ x, y, start: performance.now(), turn: Math.random() * Math.PI / 4 });
    if (rings.length > 12) rings.shift();
    if (!drawing) drawing = requestAnimationFrame(draw);
  };
  let touch = null;
  document.addEventListener('pointerdown', event => {
    touch = null;
    if (!event.isPrimary || event.button || reduced.matches ||
        event.target.closest?.('input, select, textarea, dialog')) return;
    if (event.pointerType === 'mouse') ring(event.clientX, event.clientY);
    else touch = { x: event.clientX, y: event.clientY, at: event.timeStamp };
  }, { passive: true });
  // On a touch screen only a tap counts. A scroll or a long press sends out nothing.
  document.addEventListener('pointerup', event => {
    if (!touch || !event.isPrimary) return;
    const slid = Math.hypot(event.clientX - touch.x, event.clientY - touch.y);
    if (slid < 10 && event.timeStamp - touch.at < 450) ring(event.clientX, event.clientY);
    touch = null;
  }, { passive: true });
  document.addEventListener('pointercancel', () => { touch = null; });
  addEventListener('resize', () => { if (canvas?.isConnected) fit(); });
})();
