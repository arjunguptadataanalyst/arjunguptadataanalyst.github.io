// Pointer effects: a faint light trails the mouse, pictures lean towards it, the
// lines on the portrait bend to it, and a click sends out a small ring of dots.
// On a touch screen the same things answer a finger instead. Nothing runs while a
// phone scrolls. Nothing here changes the layout, and the page reads the same without it.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const touch = !canHover.matches;
  let calm = false; // Set when a phone turns out to be too slow for the lines.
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

  // A picture leans with the mouse. style.css lifts it off the surface.
  const lean = (area, picture, turnX, turnY) => {
    const part = { x: 0, y: 0, toX: 0, toY: 0, lag: 150, near: 0.004,
      draw() {
        picture.style.setProperty('--lean-x', (this.y * -turnX).toFixed(3) + 'deg');
        picture.style.setProperty('--lean-y', (this.x * turnY).toFixed(3) + 'deg');
        picture.style.setProperty('--shift-x', this.x.toFixed(3));
        picture.style.setProperty('--shift-y', this.y.toFixed(3));
      } };
    area.addEventListener('pointermove', event => {
      if (!mouse(event)) return;
      const box = area.getBoundingClientRect();
      move(part, (event.clientX - box.left) / box.width * 2 - 1, (event.clientY - box.top) / box.height * 2 - 1);
    }, { passive: true });
    area.addEventListener('pointerleave', () => { if (part.x || part.y || moving.has(part)) move(part, 0, 0); });
  };

  // A finger lifts a picture and leans it, and it settles back on release. style.css
  // turns each change into a transition, so there is no work per frame. The short wait
  // tells a press from the start of a scroll, which leaves the picture alone.
  const press = (area, picture, turn, lift, follow = () => {}) => {
    let finger = null, held = false, wait = 0;
    const hold = () => {
      const box = area.getBoundingClientRect();
      const x = finger.clientX - box.left, y = finger.clientY - box.top;
      const side = (at, span) => turn * Math.max(-1, Math.min(1, at / span * 2 - 1));
      held = true;
      area.classList.add('held');
      area.style.setProperty('--light-x', x + 'px');
      area.style.setProperty('--light-y', y + 'px');
      picture.style.transform = 'perspective(700px) rotateX(' + (-side(y, box.height)).toFixed(2) +
        'deg) rotateY(' + side(x, box.width).toFixed(2) + 'deg) scale(' + lift + ')';
      follow(finger);
    };
    const release = () => {
      clearTimeout(wait);
      finger = null;
      if (!held) return;
      held = false;
      area.classList.remove('held');
      picture.style.transform = '';
      follow(null);
    };
    area.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' || !event.isPrimary || reduced.matches || calm) return;
      clearTimeout(wait);
      finger = event;
      wait = setTimeout(hold, 80);
    }, { passive: true });
    area.addEventListener('pointermove', event => {
      if (!finger || !event.isPrimary) return;
      finger = event;
      if (held) hold();
    }, { passive: true });
    area.addEventListener('pointerup', () => {
      if (!finger) return;
      if (!held) hold(); // A quick tap still gets its answer.
      clearTimeout(wait);
      wait = setTimeout(release, 150);
    });
    area.addEventListener('pointercancel', release);
  };
  // On a phone each chart also pops up once, as it comes into view.
  const arrival = touch && 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const { isIntersecting, target, boundingClientRect } of entries) {
      if (!isIntersecting) continue;
      arrival.unobserve(target);
      if (boundingClientRect.top < 0 || reduced.matches || calm) continue;
      target.animate([
        { transform: 'perspective(700px) translateY(18px) rotateX(12deg) scale(.9)' },
        { transform: 'perspective(700px) translateY(0) rotateX(0deg) scale(1)' }
      ], { duration: 620, delay: 110, easing: 'cubic-bezier(.2,.8,.17,1)', fill: 'backwards' });
    }
  }, { rootMargin: '0px 0px 24px 0px' });
  for (const card of document.querySelectorAll('.card')) {
    const chart = card.querySelector('.project-visual');
    if (!chart) continue;
    if (!touch) lean(card, chart, 2.2, 3);
    else {
      press(card, chart, 5, 1.04);
      if (arrival) arrival.observe(chart);
    }
  }

  // The portrait leans too. The photo is only moved, never redrawn. The lines in front
  // of it behave like a live chart: they bend to the mouse, one after another, and mark
  // the point below it. At rest the canvas matches the lines drawn by style.css.
  const portrait = art => {
    if (!touch) lean(art.closest('.hero') || art, art, 2, 2.8);
    const box = art.querySelector('.contours');
    if (!box) return;
    const lines = Array.from(box.children, (_, i) => ({ i, x: 0, y: 0, rise: 0 }));
    const aim = { x: 0, y: 0, on: false };
    const tilt = -16 * Math.PI / 180, cos = Math.cos(tilt), sin = Math.sin(tilt);
    const passTime = 1900;
    let layer, brush, wide = 0, high = 0, playing = 0, before = 0, pass = 0, frames = 0, late = 0;

    const open = () => {
      if (layer) return;
      wide = box.clientWidth;
      high = box.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 2);
      layer = document.createElement('canvas');
      layer.setAttribute('aria-hidden', 'true');
      layer.width = wide * scale;
      layer.height = high * scale;
      brush = layer.getContext('2d');
      brush.scale(scale, scale);
      for (const line of lines) line.points = curve(line);
      box.append(layer);
      box.classList.add('live');
    };
    const close = () => {
      cancelAnimationFrame(playing);
      layer?.remove();
      box.classList.remove('live');
      layer = null;
      playing = pass = 0;
      for (const line of lines) line.rise = 0;
    };
    // Each line is the top of a wide tilted ellipse, as in style.css.
    const curve = line => {
      const top = (0.57 + line.i * 0.032) * high;
      const a = wide * 0.785 - 0.5, b = (high * 1.8 - top) / 2 - 0.5;
      const middleX = wide * 0.535, middleY = (high * 1.8 + top) / 2;
      const points = [];
      for (let step = 0; step <= 110; step++) {
        const turn = Math.PI * (1 + step / 110);
        const x = a * Math.cos(turn), y = b * Math.sin(turn);
        points.push([middleX + x * cos - y * sin, middleY + x * sin + y * cos]);
      }
      return points.filter(([x]) => x > -20 && x < wide + 20);
    };
    const paint = now => {
      const gone = Math.min(now - before, 50);
      frames++;
      if (now - before > 40) late++;
      before = now;
      const passed = pass ? (now - pass) / passTime : 1;
      if (passed >= 1) pass = 0;
      const leading = !aim.on && pass;
      let busy = Boolean(pass);
      brush.clearRect(0, 0, wide, high);
      for (const line of lines) {
        const step = 1 - Math.exp(-gone / (70 + line.i * 26));
        const goalX = leading ? wide * (1.3 * passed - 0.15) : aim.x;
        const goalRise = aim.on || leading ? 1 : 0;
        if (line.rise < 0.01 && goalRise) line.x = goalX;
        line.x += (goalX - line.x) * step;
        line.y += ((leading ? high * 0.3 : aim.y) - line.y) * step;
        line.rise += (goalRise - line.rise) * step;
        if (Math.abs(goalRise - line.rise) < 0.004) line.rise = goalRise;
        if (Math.abs(goalX - line.x) + Math.abs(goalRise - line.rise) > 0.3 || (line.rise && !goalRise)) busy = true;
        const bend = y => Math.max(-26, Math.min(34, (y - line.y) * 0.3)) * line.rise;
        brush.beginPath();
        let mark = null, last = null;
        for (const [x, y] of line.points) {
          const near = Math.exp(-(((x - line.x) / (wide * 0.15)) ** 2));
          const bent = y - bend(y) * near;
          brush.lineTo(x, bent);
          if (last && last[0] <= line.x && x > line.x) {
            mark = last[1] + (bent - last[1]) * (line.x - last[0]) / (x - last[0]);
          }
          last = [x, bent];
        }
        brush.strokeStyle = '#c5ff78a0';
        brush.stroke();
        if (line.rise > 0.02 && mark !== null) {
          brush.beginPath();
          brush.arc(line.x, mark, 2.2 * line.rise, 0, Math.PI * 2);
          brush.fillStyle = '#e1ffbf';
          brush.fill();
        }
      }
      playing = busy ? requestAnimationFrame(paint) : 0;
      if (busy || aim.on) return;
      close(); // Hand back to the plain lines.
      if (touch && frames > 30 && late > frames / 3) calm = true;
      frames = late = 0;
    };
    const play = () => {
      open();
      if (playing) return;
      before = performance.now();
      playing = requestAnimationFrame(paint);
    };
    const wave = () => {
      if (reduced.matches || calm || pass) return;
      pass = performance.now();
      play();
    };

    const bendTo = event => {
      const place = box.getBoundingClientRect();
      aim.x = event.clientX - place.left;
      aim.y = event.clientY - place.top;
      aim.on = true;
      play();
    };
    const letGo = () => { if (aim.on) { aim.on = false; play(); } };
    if (touch) {
      press(art, art.querySelector('img'), 5, 1.03, event => event ? bendTo(event) : letGo());
      addEventListener('scroll', () => { pass = 0; }, { passive: true }); // The wave gives way to a scroll.
    } else {
      art.addEventListener('pointermove', event => { if (mouse(event)) bendTo(event); }, { passive: true });
      art.addEventListener('pointerleave', letGo);
    }
    art.addEventListener('click', wave);
    addEventListener('resize', () => { aim.on = false; close(); });

    // One wave runs through the lines once the visitor is here and the portrait is in view.
    // A phone has no pointer to wait for, so there it follows the opening animation.
    const signs = ['pointermove', 'scroll', 'keydown'];
    let seen = false, here = false, soon = 0;
    const first = () => {
      if (!seen || !here || soon) return;
      soon = setTimeout(() => {
        soon = 0;
        if (!seen) return; // Scrolled past already. It waits for the next time.
        watcher.disconnect();
        for (const sign of signs) removeEventListener(sign, arrive);
        wave();
      }, touch ? 1500 : 900);
    };
    const arrive = () => { here = true; first(); };
    const watcher = new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; first(); }, { threshold: 0.35 });
    watcher.observe(box);
    if (!touch) for (const sign of signs) addEventListener(sign, arrive, { passive: true });
    else if (document.readyState === 'complete') arrive();
    else addEventListener('load', arrive, { once: true });
  };
  document.querySelectorAll('.hero-art').forEach(portrait);

  // A click or tap: eight dots ease outwards and fade. Each ring has its own small
  // canvas, so the browser never has to redraw the whole screen for it.
  const life = 460, room = 28;
  const spare = [];
  let rings = [], drawing = 0;
  const makeRing = () => {
    const canvas = document.createElement('canvas');
    const pen = canvas.getContext('2d');
    if (!pen) return null;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.className = 'click-dots';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = canvas.height = room * 2 * scale;
    pen.scale(scale, scale);
    pen.fillStyle = '#c5ff78';
    return { canvas, pen };
  };
  const drop = ring => { ring.canvas.remove(); spare.push(ring); };
  const draw = now => {
    rings = rings.filter(ring => now - ring.start < life || drop(ring));
    for (const { pen, start, turn } of rings) {
      const time = Math.max(0, now - start) / life;
      const reach = 5 + 20 * (1 - (1 - time) ** 3);
      pen.clearRect(0, 0, room * 2, room * 2);
      pen.globalAlpha = 0.8 * (1 - time) ** 1.4;
      pen.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = turn + i * Math.PI / 4;
        const far = reach * (i % 2 ? 0.72 : 1);
        const x = room + Math.cos(angle) * far, y = room + Math.sin(angle) * far;
        const size = (i % 2 ? 1.4 : 2.1) * (1 - time * 0.5);
        pen.moveTo(x + size, y);
        pen.arc(x, y, size, 0, Math.PI * 2);
      }
      pen.fill();
    }
    drawing = rings.length ? requestAnimationFrame(draw) : 0;
  };
  const ring = (x, y) => {
    if (rings.length > 11) drop(rings.shift());
    const next = spare.pop() || makeRing();
    if (!next) return;
    next.pen.clearRect(0, 0, room * 2, room * 2);
    next.canvas.style.transform = `translate(${x - room}px,${y - room}px)`;
    next.start = performance.now();
    next.turn = Math.random() * Math.PI / 4;
    document.body.append(next.canvas);
    rings.push(next);
    if (!drawing) drawing = requestAnimationFrame(draw);
  };
  let tap = null;
  document.addEventListener('pointerdown', event => {
    tap = null;
    if (!event.isPrimary || event.button || reduced.matches || calm ||
        event.target.closest?.('input, select, textarea, dialog')) return;
    if (event.pointerType === 'mouse') ring(event.clientX, event.clientY);
    else tap = event;
  }, { passive: true });
  // A finger sends out dots only on a tap, never on a scroll or a long press.
  document.addEventListener('pointerup', event => {
    if (tap && event.isPrimary && event.timeStamp - tap.timeStamp < 450 &&
        Math.hypot(event.clientX - tap.clientX, event.clientY - tap.clientY) < 10) ring(event.clientX, event.clientY);
    tap = null;
  }, { passive: true });
  document.addEventListener('pointercancel', () => { tap = null; });
})();
