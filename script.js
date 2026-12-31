/* ============================================================
   Everything on the site that moves or reacts lives here. Every page
   shares this file, and parts a page doesn't have are skipped.
   1. Mobile menu            4. Star cursor
   2. "Coming soon" links    5. Sticker maker
   3. Hero: pencil + stars       6. Visitors' sticker pile
   7. Liquid glass menu          8. Photo comments (Me! page)
   9. Menu: hiding + page change 10. Things fading in
   11. The list of sections      12. Carousels, video, big pictures
   13. Case studies: slideshow + tabs
   14. Going from page to page without reloading
   ============================================================ */

/* Everything up to section 14 runs once for each page you open. */
function startPage() {
/* These listen to the whole window, so they have to stop when you go to another page. */
const leaving = new AbortController();
window.leavePage = () => leaving.abort();
const onWindow = (type, run, options) => window.addEventListener(type, run, { ...options, signal: leaving.signal });
const onDocument = (type, run, options) => document.addEventListener(type, run, { ...options, signal: leaving.signal });
const onceLoaded = (run) => { if (document.readyState === 'complete') run(); else onWindow('load', run, { once: true }); };

const $ = (selector) => document.body.querySelector(selector);
const $$ = (selector) => [...document.body.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Mobile menu ---------- */
const nav = $('.nav');
const toggle = $('.nav-toggle');
function setMenu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
if (toggle) {
toggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
onDocument('click', (e) => { if (!nav.contains(e.target)) setMenu(false); });
onDocument('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
}

/* ---------- 2. "Coming soon" links ---------- */
const toast = $('.toast');
let toastTimer;
$$('[data-soon]').forEach((link) => link.addEventListener('click', (e) => {
  e.preventDefault();
  toast.textContent = `${link.dataset.soon} is coming soon ✦`;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}));

/* ---------- 3. Hero ---------- */
const hero = $('.hero');
if (hero) { /* only on the homepage */
const ink = $('.ink');
const pencil = $('.pencil');
const random = (min, max) => min + Math.random() * (max - min);

/* The pencil's line. To match the hand-drawn doodle it isn't a plain line:
   it's a ribbon whose two edges are uneven, with sudden nicks and flecks. */
const brush = {
  points: [], left: [], right: [], path: null, length: 0, normal: null, cap: null,
  into: ink, wide: 1, rub: 1, /* where the line goes; the eraser is the same brush, only wider */
  edges: [{ run: 0, off: 0 }, { run: 0, off: 0 }],
  add(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    this.into.append(el);
    return el;
  },
  /* how far this edge is nudged in or out right now */
  rough(edge) {
    if (edge.run-- <= 0) {
      const kind = Math.random();
      if (kind < 0.62) { edge.run = random(7, 24); edge.off = random(-0.35, 0.35); }       /* smooth stretch */
      else if (kind < 0.88) { edge.run = random(1, 5); edge.off = random(-1.7, -0.6); }    /* nick */
      else { edge.run = random(1, 3); edge.off = random(0.5, 1.1); }                       /* bump */
    }
    return edge.off + random(-0.12, 0.12);
  },
  stamp(x, y, nx, ny) {
    const screen = innerWidth < 700 ? 0.75 : 1, size = screen * this.rub;
    const grow = Math.min(1, this.length / 160);
    const half = this.half = screen * this.wide * (2.7 + grow * (1.7 + 1.1 * Math.sin(this.length / 47) + 0.7 * Math.sin(this.length / 19)));
    /* on a sharp corner, fill the gap with a small blob */
    if (this.normal && this.normal[0] * nx + this.normal[1] * ny < 0.6) {
      this.add('path', { d: `M${x - half} ${y}a${half} ${half} 0 1 0 ${half * 2} 0a${half} ${half} 0 1 0 ${-half * 2} 0Z` });
    }
    if (this.fresh) { this.fresh = false; this.add('path', { d: this.blob(x, y) }); }
    this.normal = [nx, ny];
    const l = half + this.rough(this.edges[0]) * size, r = half + this.rough(this.edges[1]) * size;
    this.left.push(`${(x + nx * l).toFixed(1)} ${(y + ny * l).toFixed(1)}`);
    this.right.push(`${(x - nx * r).toFixed(1)} ${(y - ny * r).toFixed(1)}`);
    if (Math.random() < 0.022) {
      const side = (Math.random() < 0.5 ? -1 : 1) * half * random(0.45, 0.8);
      this.flecks.push([x + nx * side, y + ny * side, random(0.4, 0.9) * size]);
    }
    if (this.left.length > 150) { this.draw(); this.left = this.left.slice(-2); this.right = this.right.slice(-2); this.path = null; }
  },
  flecks: [],
  /* a rough round end */
  blob(x, y) {
    this.dents ||= Array.from({ length: 18 }, () => random(0.86, 1.04));
    return `M${this.dents.map((dent, i) => [Math.cos, Math.sin].map((f, k) => ((k ? y : x) + f(i / 18 * 2 * Math.PI) * dent * this.half).toFixed(1)).join(' ')).join('L')}Z`;
  },
  /* tip = where the pencil is now, so the line always reaches it */
  draw(tip) {
    if (this.left.length < 2) return;
    if (!this.path) this.path = this.add('path', {});
    /* a thin line ends in a point; the wide eraser ends round */
    let end = tip ? `${tip.map((n) => n.toFixed(1)).join(' ')}L` : '';
    if (tip && this.wide > 1) {
      const [nx, ny] = this.normal.map((n) => n * this.half * 0.95);
      end = `${(tip[0] + nx).toFixed(1)} ${(tip[1] + ny).toFixed(1)}L${(tip[0] - nx).toFixed(1)} ${(tip[1] - ny).toFixed(1)}L`;
      this.cap ||= this.add('path', {});
      this.cap.setAttribute('d', this.blob(...tip));
    }
    this.path.setAttribute('d', `M${this.left.join('L')}L${end}${[...this.right].reverse().join('L')}Z`);
    this.flecks.splice(0).forEach(([cx, cy, r]) => this.add('circle', { class: 'fleck', cx, cy, r }));
  },
  curve(a, b, c) {
    const steps = Math.max(1, Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 2.2));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
      const dx = u * (b[0] - a[0]) + t * (c[0] - b[0]), dy = u * (b[1] - a[1]) + t * (c[1] - b[1]);
      const len = Math.hypot(dx, dy) || 1;
      this.length += 2.2;
      this.stamp(x, y, -dy / len, dx / len);
    }
  },
  to(p) {
    const last = this.points.at(-1);
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 3) return;
    this.points = [...this.points, p].slice(-3);
    if (this.points.length < 3) return;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const [a, b, c] = this.points;
    this.curve(this.end || a, b, this.end = mid(b, c));
    this.draw(c);
  },
  /* begin inside the end of the hand-drawn doodle, so the two join up */
  start([x, y]) {
    this.edges.forEach((edge) => { edge.run = 5; edge.off = 0; });
    const inside = innerWidth < 700 ? [[-7, 1.3], [-2, 2.6]] : [[-10, 2.8], [-3, 4.4]];
    this.points = inside.map(([dx, dy]) => [x + dx, y + dy]);
  },
  /* a new line that starts from nothing */
  startFresh(p) {
    this.lift();
    Object.assign(this, { points: [p], length: 160, fresh: true, dents: null });
  },
  /* pencil up: the next line won't join this one */
  lift() { Object.assign(this, { points: [], left: [], right: [], path: null, length: 0, normal: null, end: null, flecks: [], cap: null }); },
  clear() {
    ink.replaceChildren();
    this.lift();
  },
};

/* where the pencil's tip sits inside its box (0 = left/top, 1 = right/bottom) */
const TIP = { x: 0.149, y: 0.908 };
const RUBBER = { x: 0.172, y: 0.893 }; /* the eraser end, once the pencil has flipped over */
/* how much of the pencil may slide off the left, right and top of the page */
const OFF_SCREEN = 0.4;

function pencilTip() {
  const box = pencil.getBoundingClientRect();
  const page = $('.hero-art').getBoundingClientRect();
  const end = tool === 'erase' ? RUBBER : TIP;
  return [box.left - page.left + box.width * end.x, box.top - page.top + box.height * end.y];
}

/* --- Draw or erase ---
   Erasing doesn't paint over the green, it cuts it away: everything drawn so far goes behind
   a mask, and the eraser's strokes are the holes in it. So the page behind shows through, and
   you can draw on top of an erased spot again. */
let tool = 'draw', doodleCopy = null, cuts = 0, hole = null;
const svg = (tag, attrs) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
};
/* the hand-drawn doodle is a separate picture, so put a copy of it in with the pencil's lines */
function copyDoodle() {
  if (doodleCopy) return;
  const turned = $('.doodle > span'), inner = $('.doodle i');
  const w = turned.offsetWidth, h = turned.offsetHeight;
  const x = doodle.offsetLeft + (doodle.offsetWidth - w) / 2, y = doodle.offsetTop + (doodle.offsetHeight - h) / 2;
  doodleCopy = svg('image', {
    href: $('.doodle img').currentSrc, preserveAspectRatio: 'none', visibility: 'hidden',
    x: x + inner.offsetLeft, y: y + inner.offsetTop, width: inner.offsetWidth, height: inner.offsetHeight,
    transform: `rotate(${parseFloat(getComputedStyle(turned).rotate) || 0} ${x + w / 2} ${y + h / 2})`,
  });
  ink.prepend(doodleCopy);
}
function startErasing() {
  copyDoodle();
  if (doodleCopy.getAttribute('visibility')) {
    doodleCopy.removeAttribute('visibility');
    doodle.style.visibility = 'hidden';
  }
  if (hole && ink.lastElementChild.matches('g')) return hole; /* nothing new was drawn since */
  const area = { x: -300, y: -150, width: innerWidth + 600, height: hero.offsetHeight + 300 };
  const group = svg('g', { mask: `url(#cut-${++cuts})` });
  hole = svg('mask', { id: `cut-${cuts}`, maskUnits: 'userSpaceOnUse', ...area });
  hole.append(svg('rect', { ...area, fill: '#fff' }));
  group.append(...ink.children);
  ink.append(hole, group);
  return hole;
}
function restoreDoodle() {
  doodleCopy = hole = null;
  doodle.style.visibility = '';
}
const tools = $$('.tool');
tools.forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.tool === tool) return;
  finishDrawing();
  tool = button.dataset.tool;
  tools.forEach((b) => b.setAttribute('aria-pressed', b === button));
  $('.tools').classList.toggle('erasing', tool === 'erase');
  pencil.classList.toggle('flipped', tool === 'erase');
  brush.lift();
  if (tool === 'erase') copyDoodle(); /* ready before the first stroke */
}));

/* The first time someone opens the site, the pencil draws the doodle. After that (coming back
   from another page, or refreshing) the finished drawing is simply there. These points follow the middle
   of the doodle's line; the page only shows the part the pencil has reached. */
const DOODLE = [[8, 12], [20, 36], [35, 51], [55, 64], [80, 73], [95, 75], [115, 72], [135, 64], [149, 50], [156, 32], [153, 15], [142, 9], [128, 13], [120, 26], [122, 43], [131, 58], [142, 67], [155, 71], [170, 72], [190, 68], [215, 63], [232, 62], [255, 65], [275, 69], [292, 73]];
const doodle = $('.doodle');
let drawing = 0;
function finishDrawing() {
  cancelAnimationFrame(drawing);
  doodle.style.clipPath = pencil.style.transform = '';
  [doodle, pencil].forEach((el) => el.classList.add('seen'));
}
function drawDoodle(delay) {
  const scale = doodle.offsetWidth / 294.7;
  /* a smooth curve through the points, cut into equal steps */
  const curve = [];
  for (let i = 0; i < DOODLE.length - 1; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((n) => DOODLE[Math.min(DOODLE.length - 1, Math.max(0, i + n))]);
    for (let t = 0; t < 1; t += 0.125) {
      curve.push([0, 1].map((k) => scale * 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  const end = DOODLE.at(-1).map((n) => n * scale);
  curve.push(end);
  const lengths = [0];
  curve.forEach((p, i) => { if (i) lengths.push(lengths[i - 1] + Math.hypot(p[0] - curve[i - 1][0], p[1] - curve[i - 1][1])); });
  /* the two sides of a wide ribbon around the curve */
  const half = 11 * scale;
  const sides = curve.map((p, i) => {
    const a = curve[Math.max(0, i - 1)], b = curve[Math.min(curve.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / len * half, ny = (b[0] - a[0]) / len * half;
    const back = i ? 0 : 16 / len; /* start a little early, to include the round end */
    const x = p[0] - (b[0] - a[0]) * back, y = p[1] - (b[1] - a[1]) * back;
    return [`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`, `${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`];
  });
  const time = 1500;
  let began = 0;
  const step = (now) => {
    began ||= now + delay;
    const t = Math.min(1, Math.max(0, (now - began) / time));
    if (t === 1) return finishDrawing();
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const at = lengths.findIndex((l) => l >= eased * lengths.at(-1));
    const shown = sides.slice(0, Math.max(2, at + 1));
    doodle.style.clipPath = `path("M${shown.map((p) => p[0]).join('L')}L${shown.map((p) => p[1]).reverse().join('L')}Z")`;
    pencil.style.transform = `translate(${curve[at][0] - end[0]}px, ${curve[at][1] - end[1]}px)`;
    if (now >= began) doodle.classList.add('seen');
    drawing = requestAnimationFrame(step);
  };
  pencil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: Math.max(0, delay - 200), fill: 'backwards' });
  pencil.classList.add('seen');
  step(performance.now());
}
let drawnBefore = !!window.pageWas;
try { drawnBefore ||= !!sessionStorage.getItem('seen-drawing'); sessionStorage.setItem('seen-drawing', '1'); } catch (e) {}
hero.addEventListener('draw', (e) => (e.detail === null || drawnBefore ? finishDrawing() : drawDoodle(e.detail)));

let grab = null;
pencil.pos = [0, 0];
pencil.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  finishDrawing();
  pencil.setPointerCapture(e.pointerId);
  const box = pencil.getBoundingClientRect();
  const area = hero.getBoundingClientRect();
  const [x, y] = pencil.pos;
  const spareX = box.width * OFF_SCREEN, spareY = box.height * OFF_SCREEN;
  grab = {
    x: e.clientX - x, y: e.clientY - y,
    minX: x + area.left - box.left - spareX, maxX: x + area.right - box.right + spareX,
    minY: y + area.top - box.top - spareY, maxY: y + area.bottom - box.bottom, /* never past the divider */
  };
  pencil.classList.add('dragging');
  if (brush.points.length) return; /* carry on with the same line */
  const erase = tool === 'erase';
  Object.assign(brush, erase ? { into: startErasing(), wide: 3.1, rub: 1.9 } : { into: ink, wide: 1, rub: 1 });
  /* the very first line carries on from the end of the doodle */
  if (erase || ink.querySelector('path') || pencil.pos.some(Boolean)) brush.startFresh(pencilTip());
  else brush.start(pencilTip());
});
pencil.addEventListener('pointermove', (e) => {
  if (!grab) return;
  const x = Math.min(grab.maxX, Math.max(grab.minX, e.clientX - grab.x));
  const y = Math.min(grab.maxY, Math.max(grab.minY, e.clientY - grab.y));
  pencil.pos = [x, y];
  pencil.style.translate = `${x}px ${y}px`;
  brush.to(pencilTip());
});
const drop = () => { grab = null; pencil.classList.remove('dragging'); };
pencil.addEventListener('pointerup', drop);
pencil.addEventListener('pointercancel', drop);

/* If the window changes width, put the pencil back where it started */
let lastWidth = innerWidth;
onWindow('resize', () => {
  if (innerWidth === lastWidth) return;
  finishDrawing();
  lastWidth = innerWidth;
  pencil.pos = [0, 0]; pencil.style.translate = '';
  brush.clear();
  restoreDoodle();
  if (tool === 'erase' && !$('.tools').offsetWidth) tools[0].click(); /* phones only draw */
  if (tool === 'erase') copyDoodle();
});

/* Little gray stars scatter behind the mouse: 1 to 3 at a time, four shapes */
const TRAIL_COLORS = ['#a9a295', '#cfcabf']; /* dark/100, and the lighter gray on the pencil */
const TRAIL_SHAPES = [
  { count: 4, ratio: 24, radius: 1 },
  { count: 8, ratio: 26, radius: 3.4 },
  { count: 5, ratio: 36, radius: 3 },
  { count: 6, ratio: 40, radius: 3 },
];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
let lastStar = [0, 0];
let lastShape = null;
hero.addEventListener('pointermove', (e) => {
  if (calm || e.pointerType !== 'mouse' || e.buttons) return;
  const [dx, dy] = [e.clientX - lastStar[0], e.clientY - lastStar[1]];
  const gone = Math.hypot(dx, dy);
  if (gone < 46) return;
  lastStar = [e.clientX, e.clientY];
  const area = hero.getBoundingClientRect();
  const amount = pick([1, 1, 2, 2, 3]);
  for (let i = 0; i < amount; i++) {
    const shape = pick(TRAIL_SHAPES.filter((t) => t !== lastShape));
    lastShape = shape;
    const size = i ? random(8, 13) : random(14, 21);
    /* sit just behind the mouse, spread out to either side */
    const back = random(10, 34), side = random(8, 30) * (i % 2 ? -1 : 1) * (Math.random() < 0.5 ? -1 : 1);
    const x = e.clientX - area.left - (dx / gone) * back - (dy / gone) * side;
    const y = e.clientY - area.top - (dy / gone) * back + (dx / gone) * side;
    const star = document.createElement('span');
    star.className = 'trail';
    star.setAttribute('aria-hidden', 'true');
    star.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;rotate:${random(-20, 20)}deg;animation-delay:${i * 70}ms;opacity:0`;
    star.innerHTML = `<svg viewBox="-51 -51 102 102"><path fill="${pick(TRAIL_COLORS)}" d="${starPath(shape)}"/></svg>`;
    star.addEventListener('animationend', () => star.remove());
    hero.append(star);
  }
});
}

/* ---------- 4. Star cursor (only for a real mouse) ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const cursor = $('.cursor');
  const label = $('.cursor > span');
  let spins = 0, wasActive = '', nearMinis = false;
  /* A calm area around the small buttons on canvases, and by the big pencil: DRAG ME! folds away before you reach them.
     It ends a little further out than it starts, so the label can't flicker at the edge. */
  const byMinis = (e, el) => {
    const minis = !e.buttons && (el.closest('.pan')?.querySelector('.minis') || (el.closest('.pencil, .tools') && $('.tools')));
    if (!minis) return false;
    const box = minis.getBoundingClientRect(), room = nearMinis ? 44 : 28;
    return e.clientX > box.left - room && e.clientX < box.right + room && e.clientY > box.top - room && e.clientY < box.bottom + room;
  };
  const appearAt = (x, y) => {
    document.documentElement.classList.add('has-cursor');
    cursor.classList.add('on');
    cursor.style.translate = `${x}px ${y}px`;
    window.mouseAt = [x, y];
  };
  if (window.pageWas?.mouse) { /* still where it was on the last page, and just as big */
    document.querySelector('.ghost .cursor')?.remove();
    cursor.classList.toggle('hover', !!window.pageWas.big);
    appearAt(...window.pageWas.mouse);
  }
  onDocument('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    appearAt(e.clientX, e.clientY);
    const el = e.target instanceof Element ? e.target : document.body;
    /* any element can have its own label: add data-cursor="WORDS" to it in the HTML */
    nearMinis = byMinis(e, el);
    const onMini = !e.buttons && !!el.closest('.mini, .tool');
    const text = nearMinis || onMini || el.closest('.opens') ? '' : el.closest('[data-cursor]')?.dataset.cursor || (el.closest('[data-drag]') ? 'DRAG ME!' : el.closest('.card') ? 'EXPLORE!' : '');
    if (text) {
      label.textContent = text;
      /* near the right edge the label opens to the left, and stays there until there is plenty of room again */
      const open = cursor.classList.contains('pill'), was = cursor.classList.contains('flip');
      const flip = e.clientX + label.offsetWidth - (open && was ? -60 : 10) > innerWidth;
      cursor.classList.toggle('flip', flip);
      if (open && flip !== was && moving) label.animate([{ clipPath: `inset(0 ${flip ? '0 0 100%' : '100% 0 0'} round 100px)` }, {}], { duration: 250, easing: 'ease-out' });
    }
    const active = text || (onMini ? 'melt' : nearMinis ? '' : el.closest('a, button, input, .columns img, .slides, .player, .opens') ? 'hover' : '');
    cursor.classList.toggle('pill', !!text);
    cursor.classList.toggle('hover', active === 'hover');
    cursor.classList.toggle('melt', active === 'melt'); /* on a small button the star melts into it, so the icon stays clear */
    /* one turn when a text label (EXPLORE!, DRAG ME!) appears; plain links only make the star grow */
    if (text && active !== wasActive) cursor.style.setProperty('--spin', `${++spins * 360}deg`);
    wasActive = active;
  });
  document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('on'), { signal: leaving.signal });
}

/* ---------- 5. Sticker maker ---------- */
const COLORS = { green: '#9bb853', orange: '#eb781c', blue: '#81b4e1', 'dark brown': '#736960', taupe: '#a9a295', 'light gray': '#eceae6' };
const TEXTURES = ['none', 'dots', 'stripes', 'crosshatch', 'speckles'];
const SLIDERS = {
  radius: { min: 0, max: 11, show: (v) => String(v).padStart(2, '0') },
  ratio: { min: 10, max: 54, show: (v) => `${v}%` },
  count: { min: 3, max: 14, show: (v) => String(v).padStart(2, '0') },
};
const design = { radius: 5, ratio: 30, count: 8, color: 'orange', texture: 'none' };

/* Works out the outline of the star: round tips joined by lines that meet
   at a slightly softened inner corner. R is the distance to the tips. */
function starPath({ radius, ratio, count }, R = 51) {
  const step = Math.PI / count;
  const widest = (R * Math.sin(step)) / (1 + Math.sin(step));
  const tip = Math.max(0.01, Math.min(radius * 1.554, widest * 0.95));
  const inner = R * ratio * 0.01327;
  const soft = tip * 0.7;
  const spin = (x, y, a) => `${(x * Math.cos(a) - y * Math.sin(a)).toFixed(2)} ${(x * Math.sin(a) + y * Math.cos(a)).toFixed(2)}`;
  /* one arm pointing up: inner corner -> edge of the round tip */
  const ix = inner * Math.sin(step), iy = -inner * Math.cos(step), cy = tip - R;
  const far = Math.hypot(ix, iy - cy);
  const angle = Math.atan2(iy - cy, ix) - Math.acos(Math.min(1, tip / far));
  const ex = tip * Math.cos(angle), ey = cy + tip * Math.sin(angle);
  const edge = Math.hypot(ex - ix, ey - iy);
  const cut = Math.min(soft, edge * 0.45) / edge;
  const sx = ix + (ex - ix) * cut, sy = iy + (ey - iy) * cut;
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = i * step * 2;
    d += `${i ? 'L' : 'M'}${spin(-ex, ey, a)}A${tip.toFixed(2)} ${tip.toFixed(2)} 0 ${ey > cy ? 1 : 0} 1 ${spin(ex, ey, a)}`
       + `L${spin(sx, sy, a)}Q${spin(ix, iy, a)} ${spin(-sx, sy, a + step * 2)}`;
  }
  return d + 'Z';
}

/* Pattern drawings for the texture option */
let patternId = 0;
function pattern(texture, ink) {
  const id = `texture-${patternId++}`;
  const art = {
    dots: ['5" height="6', `<circle cx="1.25" cy="1.5" r="1.07"/><circle cx="3.75" cy="4.5" r="1.07"/>`],
    stripes: ['3.54" height="3.54" patternTransform="rotate(45)', `<path d="M0 0H.9V4H0Z"/>`],
    crosshatch: ['6" height="6" patternTransform="rotate(45)', `<path d="M0 0H1V6H0ZM0 0H6V1H0Z"/>`],
    speckles: ['16" height="16', `<circle cx="2" cy="3" r="1.1"/><circle cx="9" cy="2" r=".6"/><circle cx="13" cy="6" r="1.3"/><circle cx="6" cy="8" r=".8"/><circle cx="2" cy="12" r=".6"/><circle cx="10" cy="12" r="1.1"/><circle cx="14" cy="14" r=".5"/><circle cx="6" cy="14" r=".5"/>`],
  }[texture];
  if (!art) return null;
  return { id, svg: `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="${art[0]}"><g fill="${ink}">${art[1]}</g></pattern></defs>` };
}
function stickerSVG(d) {
  const path = starPath(d);
  const p = pattern(d.texture, d.color === 'light gray' ? '#a9a295' : '#ffffff99');
  return `<svg viewBox="-72 -72 144 144" style="filter:drop-shadow(2.2px 5.6px 2.8px #0000001a)">${p ? p.svg : ''}
    <path class="edge" d="${path}" fill="#fff" stroke="#fff" stroke-width="13.5" stroke-linejoin="round"/>
    <path d="${path}" fill="${COLORS[d.color]}"/>${p ? `<path d="${path}" fill="url(#${p.id})"/>` : ''}</svg>`;
}

const panel = $('.maker-panel');
const preview = $('.maker-star');
const showPreview = () => { preview.innerHTML = stickerSVG(design); };

/* Slide the gray tab (and the ring around a color) to whatever is picked */
const tabs = $('.maker-tabs');
function follow() {
  [tabs, panel.querySelector('.swatches')].forEach((row) => {
    const on = row?.querySelector('[aria-pressed="true"]');
    if (!on) return;
    row.style.setProperty('--x', `${on.offsetLeft}px`);
    row.style.setProperty('--w', `${on.offsetWidth}px`);
  });
}
/* The slider's handle and number glide from the old option's value to the new one's */
let gliding = 0;
function glideSlider(input, output, { min, max, show }, value, from) {
  const draw = (part) => {
    input.value = min + part * (max - min);
    input.style.setProperty('--fill', `${part * 100}%`);
  };
  const to = (value - min) / (max - min), start = performance.now(), mine = ++gliding;
  output.textContent = show(value);
  const step = (now) => {
    if (mine !== gliding) return;
    const t = calm ? 1 : Math.min(1, Math.max(0, now - start) / 380);
    draw(from + (to - from) * (1 - (1 - t) ** 3));
    if (t < 1) return requestAnimationFrame(step);
    input.step = 1;
    input.value = value;
  };
  input.step = 'any';
  step(start);
}
function showTab(tab) {
  const options = [...tabs.children];
  const side = Math.sign(options.findIndex((b) => b.dataset.tab === tab) - options.findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
  options.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  if (SLIDERS[tab]) {
    const option = SLIDERS[tab];
    let input = panel.querySelector('input');
    const from = input ? (input.value - input.min) / (input.max - input.min) : (design[tab] - option.min) / (option.max - option.min);
    if (!input) {
      panel.innerHTML = '<div class="slider"><output></output><input class="range" type="range"></div>';
      input = panel.querySelector('input');
    }
    const output = panel.querySelector('output');
    input.min = option.min;
    input.max = option.max;
    input.setAttribute('aria-label', `Star ${tab}`);
    input.oninput = () => {
      gliding++;
      input.step = 1;
      design[tab] = Math.round(input.value);
      output.textContent = option.show(design[tab]);
      input.style.setProperty('--fill', `${((design[tab] - option.min) / (option.max - option.min)) * 100}%`);
      showPreview();
    };
    glideSlider(input, output, option, design[tab], from);
    if (!calm && side) output.animate([{ opacity: 0, transform: `translateX(${side * 10}px)` }, {}], { duration: 280, easing: 'ease-out' });
  } else {
    gliding++;
    const choices = tab === 'color' ? Object.keys(COLORS) : TEXTURES;
    panel.innerHTML = `<div class="swatches">${choices.map((name) => {
      const fill = tab === 'color' ? COLORS[name] : name === 'dots' ? '#faf8f5' : '#eceae6';
      const inside = tab === 'texture' && name !== 'none' ? `<img src="images/texture-${name}.svg" alt="">` : '';
      return `<button type="button" data-name="${name}" aria-label="${tab}: ${name}" aria-pressed="${design[tab] === name}" style="background:${fill}">${inside}</button>`;
    }).join('')}</div>`;
    const buttons = [...panel.querySelectorAll('button')];
    buttons.forEach((b) => b.addEventListener('click', () => {
      const old = COLORS[design.color];
      design[tab] = b.dataset.name;
      buttons.forEach((o) => o.setAttribute('aria-pressed', o === b));
      follow();
      showPreview();
      if (calm) return;
      /* the star's color or texture blends into the new one */
      const [, color, texture] = preview.querySelectorAll('svg > path');
      if (tab === 'color') color.animate([{ fill: old }, {}], 250);
      else texture?.animate([{ opacity: 0 }, {}], 250);
    }));
    if (!calm) buttons.forEach((b, i) => b.animate([{ opacity: 0, transform: `translateX(${side * 18}px) scale(.8)` }, {}], { duration: 340, delay: (side < 0 ? buttons.length - 1 - i : i) * 25, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' }));
  }
  follow();
}
$$('.maker-tabs button').forEach((b) => b.addEventListener('click', () => {
  tabs.classList.add('glide');
  showTab(b.dataset.tab);
}));
if (tabs) new ResizeObserver(follow).observe(tabs);

if (panel) { showPreview(); showTab('radius'); } /* the maker is only on the homepage */

/* ---------- 6. Visitors' sticker pile ---------- */

/* The most stickers shown at once. When it's full, the newest sticker takes
   the oldest one's place. Your own sticker is always shown to you. */
/* Where each place sits is in styles.css (.place-0 to .place-8) */
const MAX_STICKERS = 9;
const PLACES = Array.from({ length: MAX_STICKERS }, (_, i) => i);
const KEY = 'my-sticker-2';
const pile = $('.pile');

let others = [];      /* newest stickers from everyone, if shared storage is there */
let mine = null;      /* this visitor's sticker */
let flying = false;

/* Starter stickers, so the pile never looks bare. They are random designs from
   the sticker maker, but the same ones on every visit (change SEED for a new
   set). Real stickers push them out, one by one. For none, set STARTERS to 0. */
const STARTERS = 7;
const SEED = 108;
const starters = (() => {
  let n = SEED;
  const roll = () => { /* like Math.random(), but repeatable */
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (min, max) => min + Math.floor(roll() * (max - min + 1));
  const shuffle = (list) => list.map((v) => [roll(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
  const colors = [...shuffle(Object.keys(COLORS)), ...shuffle(Object.keys(COLORS))];
  const textures = [...shuffle(TEXTURES), ...shuffle(TEXTURES)];
  return Array.from({ length: STARTERS }, (_, i) => ({
    id: `starter-${i}`, radius: between(2, 11), ratio: between(24, 50), count: between(4, 10),
    color: colors[i % colors.length], texture: textures[i % textures.length], at: [3, 2, 1, 6, 0, 4, 5][i] * 100 + between(0, 40), place: i, /* at = who overlaps whom */
  }));
})();

/* Only accept stickers that make sense (shared data can hold anything) */
function clean(d, id) {
  if (!d || !Object.hasOwn(COLORS, d.color) || !TEXTURES.includes(d.texture)) return null;
  if (!Object.keys(SLIDERS).every((k) => Number.isFinite(d[k]) && d[k] >= SLIDERS[k].min && d[k] <= SLIDERS[k].max)) return null;
  if (!Number.isInteger(d.count) || !Number.isFinite(d.at) || d.at > Date.now() + 3e5) return null;
  const place = Number.isInteger(d.place) && d.place >= 0 && d.place < MAX_STICKERS ? d.place : 0;
  return { id, radius: d.radius, ratio: d.ratio, count: d.count, color: d.color, texture: d.texture, at: d.at, place };
}

/* Which stickers to show, oldest first, each in its own place */
function visible() {
  const all = [...others, ...starters].filter((o) => o.id !== mine?.id).sort((a, b) => b.at - a.at).slice(0, MAX_STICKERS - (mine ? 1 : 0));
  if (mine) all.push(mine);
  all.sort((a, b) => b.at - a.at);
  const taken = new Set();
  if (mine) taken.add(mine.place);
  return all.map((o) => {
    let place = o.place;
    if (o !== mine) {
      if (taken.has(place)) place = PLACES.find((i) => !taken.has(i));
      taken.add(place);
    }
    return { ...o, place };
  }).reverse();
}
/* A new sticker takes the first empty place, or the oldest sticker's */
function nextPlace() {
  const now = visible();
  const free = PLACES.find((i) => !now.some((o) => o.place === i));
  return free ?? now[0].place;
}

const placed = new Map();
function put(el, place) {
  PLACES.forEach((i) => el.classList.toggle(`place-${i}`, i === place));
}
function drawPile() {
  if (!pile) return; /* not on this page */
  const list = visible();
  placed.forEach((el, id) => { if (!list.some((o) => o.id === id)) { el.remove(); placed.delete(id); } });
  list.forEach((o, i) => {
    let el = placed.get(o.id);
    if (!el || el.made !== o.at) {
      el?.remove();
      el = document.createElement('div');
      el.className = 'sticker';
      el.made = o.at;
      el.innerHTML = stickerSVG(o);
      el.style.setProperty('--tilt', `${(o.at % 41) - 20}deg`);
      pile.append(el);
      placed.set(o.id, el);
    }
    put(el, o.place);
    el.style.zIndex = i;
  });
}

function showScreen(done) {
  if (!panel) return;
  $('.maker-edit').hidden = done;
  $('.maker-thanks').hidden = !done;
}

/* Sticker made: the green screen melts in over the maker, then Emily and the words
   float up one after the other. If the two screens differ in height, it glides too. */
function smoothThanks() {
  const maker = $('.maker'), edit = $('.maker-edit'), thanks = $('.maker-thanks');
  const before = maker.offsetHeight;
  showScreen(true);
  if (calm) return;
  const after = maker.offsetHeight, soft = 'cubic-bezier(.4, 0, .2, 1)';
  edit.hidden = false;
  maker.classList.add('melting');
  const all = [
    maker.animate([{ height: `${before}px` }, { height: `${after}px` }], { duration: 650, easing: soft }),
    thanks.animate([{ opacity: 0, height: `${before}px` }, { opacity: 1, height: `${after}px` }], { duration: 650, easing: soft }),
    edit.animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: 650 }),
    ...[$('.thanks-me'), ...$$('.thanks-text p')].map((el, i) => el.animate(
      [{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }],
      { duration: 700, delay: 300 + i * 110, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' })),
  ];
  const end = () => { maker.classList.remove('melting'); edit.hidden = !!mine; };
  Promise.all(all.slice(0, 2).map((a) => a.finished)).then(end, end);
}

/* Peel off the maker, float over to the pile, hover, then press down */
function stickOn(el, from, place) {
  if (calm) return;
  flying = true;
  const art = el.firstElementChild;
  const to = el.getBoundingClientRect();
  const tilt = parseFloat(el.style.getPropertyValue('--tilt')) * Math.PI / 180;
  const move = (x, y) => { /* undo the sticker's own tilt so it flies straight */
    const c = Math.cos(-tilt), n = Math.sin(-tilt);
    return `translate(${x * c - y * n}px, ${x * n + y * c}px)`;
  };
  const size = el.offsetWidth;
  el.querySelector('.edge').animate([{ strokeWidth: '13.5' }, { strokeWidth: '27' }], { duration: 500, easing: 'ease-out' });
  const dx = from.left + from.width / 2 - to.left - to.width / 2, dy = from.top + from.height / 2 - to.top - to.height / 2;
  const s = from.width / size;
  const flat = 'drop-shadow(2px 5px 4px #0000001f)', high = 'drop-shadow(14px 34px 14px #00000026)';
  el.classList.add('flying');
  el.style.zIndex = 99;
  const time = 2900;
  const flight = art.animate([
    { offset: 0, transform: `${move(dx, dy)} scale(${s})`, filter: flat, easing: 'ease-out' },
    { offset: 0.16, transform: `${move(dx, dy - 24)} scale(${s * 1.4}) rotate(-10deg)`, filter: high, easing: 'ease-in-out' },
    { offset: 0.55, transform: `${move(0, -62)} scale(1.28) rotate(9deg)`, filter: high, easing: 'ease-in-out' },
    { offset: 0.66, transform: `${move(0, -70)} scale(1.32) rotate(-7deg)`, filter: high, easing: 'ease-in-out' },
    { offset: 0.75, transform: `${move(0, -74)} scale(1.36) rotate(3deg)`, filter: high, easing: 'cubic-bezier(.6, 0, .9, .4)' },
    { offset: 0.83, transform: `${move(0, 0)} scale(.86)`, filter: flat, easing: 'ease-out' },
    { offset: 0.9, transform: `${move(0, 0)} scale(1.07)`, filter: flat, easing: 'ease-in-out' },
    { offset: 0.96, transform: `${move(0, 0)} scale(.97)`, filter: flat, easing: 'ease-in-out' },
    { offset: 1, transform: 'none', filter: flat },
  ], { duration: time });
  setTimeout(() => {
    const burst = document.createElement('div');
    burst.className = `burst place-${place}`;
    burst.style.zIndex = 98;
    burst.innerHTML = `<svg viewBox="-72 -72 144 144">${Array.from({ length: 10 }, (_, i) => `<path pathLength="1" d="M0 -78V-98" transform="rotate(${i * 36})"/>`).join('')}</svg>`;
    pile.append(burst);
    setTimeout(() => burst.remove(), 800);
  }, time * 0.82);
  const land = () => { flying = false; el.classList.remove('flying'); drawPile(); };
  flight.finished.then(land, land);
}

/* Where stickers are kept.
   - On the real website: api/stickers.mjs keeps them in a database, so everyone sees them.
   - On the Claude preview link: a small shared database there.
   - Opened as a plain file: only this browser remembers your own sticker. */
async function connect(onList) {
  if (!pile) return null;
  if (!window.claude) return /^http/.test(location.protocol) ? connectSite(onList) : null;
  const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
  const id = await user?.id();
  if (!db) return null;
  const own = id && db.doc(`stickers/${id}`);
  db.collection('stickers').orderBy('at', 'desc').limit(MAX_STICKERS).onSnapshot(async (snap) => {
    const list = snap.docs.map((d) => clean(d.data(), d.id)).filter(Boolean);
    let me = list.find((o) => o.id === id) || null;
    if (snap.metadata.fromCache) return onList(list, me || undefined);
    try {
      if (!me && own) { const d = await own.get(); me = d.exists ? clean(d.data(), id) : null; }
      onList(list, own ? me : undefined);
    } catch (e) { onList(list, undefined); }
  }, () => {});
  return own && {
    id,
    async save(sticker) {
      if ((await own.get()).exists) return; /* one sticker each */
      const { id: _, ...data } = sticker;
      await own.set(data);
    },
    isOwner: () => user.isOwner(),
    async forget() { if (await user.isOwner()) await own.delete(); },
  };
}

async function connectSite(onList) {
  const answer = await fetch('/api/stickers');
  const { ready, stickers } = await answer.json();
  if (!ready) return null; /* no database connected yet */
  onList(stickers.map((d) => clean(d, d?.id)).filter(Boolean), undefined);
  return {
    async save({ radius, ratio, count, color, texture, place }) {
      const sent = await fetch('/api/stickers', { method: 'POST', body: JSON.stringify({ radius, ratio, count, color, texture, place }) });
      if (!sent.ok) throw new Error('not saved');
      return (await sent.json()).id;
    },
    isOwner: () => false,
    forget() {},
  };
}

const remember = (sticker) => { try { sticker ? localStorage.setItem(KEY, JSON.stringify(sticker)) : localStorage.removeItem(KEY); } catch (e) {} };
let saving = false;
const shared = connect((list, me) => {
  others = list;
  /* undefined = "don't know yet", null = "you have not made one" */
  if (me !== undefined && !saving && !flying && (me || mine)) {
    mine = me;
    remember(mine);
    showScreen(!!mine);
  }
  if (!flying) drawPile();
}).catch(() => null);

if (panel) {
$('.maker-done').addEventListener('click', async () => {
  if (mine) return;
  const from = preview.getBoundingClientRect();
  mine = { ...design, at: Date.now(), place: nextPlace(), id: 'me' };
  remember(mine);
  drawPile();
  const el = placed.get('me');
  smoothThanks();
  $('.maker-thanks p').focus({ preventScroll: true });
  stickOn(el, from, mine.place);
  $('.footer').scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
  saving = true;
  try {
    const store = await shared;
    if (store) {
      const id = await store.save(mine) || store.id;
      placed.delete('me'); placed.set(id, el);
      mine = { ...mine, id };
      remember(mine);
    }
  } catch (e) {
    toast.textContent = 'Your sticker is saved on this device only';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4000);
  }
  saving = false;
});

/* Start over, for testing: a button on the green screen that only you can see */
const again = $('.maker-again');
async function reset() {
  mine = null; remember(null); showScreen(false); drawPile();
  saving = true;
  try { await (await shared)?.forget(); } catch (e) {}
  saving = false;
}
again.addEventListener('click', reset);
again.hidden = location.protocol !== 'file:';
shared.then(async (store) => { if (await store?.isOwner()) again.hidden = false; }).catch(() => {});
/* made a sticker before the database was there, or while offline? Share it now */
shared.then(async (store) => {
  if (!store || window.claude || saving || mine?.id !== 'me') return;
  saving = true;
  try {
    const id = await store.save(mine), el = placed.get('me');
    if (el) { placed.delete('me'); placed.set(id, el); }
    mine = { ...mine, id };
    remember(mine);
  } catch (e) {}
  saving = false;
}).catch(() => {});
if (new URLSearchParams(location.search).has('reset')) reset();
}

try { const d = JSON.parse(localStorage.getItem(KEY)); mine = clean(d, d?.id || 'me'); } catch (e) {}
showScreen(!!mine);
drawPile();

/* ---------- 7. Liquid glass menu ---------- */

/* Draws a "bend map" the size of the menu: flat in the middle, and stronger
   towards the rim, like a drop of glass. The browser uses it to shift whatever
   is behind the menu. Chrome, Edge and similar browsers can do this; Safari
   and Firefox can't yet, so they show frosted glass instead. */
const BEND = 34;   /* how far things shift at the rim, in pixels */
const RIM = 28;    /* how wide the curved rim is */
let reshapeGlass = () => {};
if (/Chrom(e|ium)\//.test(navigator.userAgent)) {
  const nav = $('.nav');
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="glass" filterUnits="userSpaceOnUse" x="0" y="0" color-interpolation-filters="sRGB"><feImage x="0" y="0" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${BEND * 2}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  const filter = $('#glass'), image = $('#glass feImage');
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  let drawn = '';
  const shape = () => {
    const w = nav.offsetWidth, h = nav.offsetHeight;
    if (!w || !h || drawn === `${w} ${h}` || nav.classList.contains('morph')) return;
    drawn = `${w} ${h}`;
    canvas.width = w; canvas.height = h;
    const map = pen.createImageData(w, h);
    const r = Math.min(parseFloat(getComputedStyle(nav).borderTopLeftRadius), w / 2, h / 2);
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i += 4) {
        /* distance to the rim, and which way the rim is from here */
        const px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
        const qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
        const corner = qx > 0 && qy > 0;
        const len = corner ? Math.hypot(qx, qy) || 1 : 1;
        const deep = r - (corner ? len : Math.max(qx, qy));
        const nx = (corner ? qx / len : qx > qy ? 1 : 0) * Math.sign(px), ny = (corner ? qy / len : qx > qy ? 0 : 1) * Math.sign(py);
        const t = Math.min(1, Math.max(0, 1 - deep / RIM));
        const push = 1 - Math.sqrt(1 - t * t);
        map.data[i] = 127.5 - nx * push * 127;
        map.data[i + 1] = 127.5 - ny * push * 127;
        map.data[i + 2] = 128;
        map.data[i + 3] = 255;
      }
    }
    pen.putImageData(map, 0, 0);
    [filter, image].forEach((el) => { el.setAttribute('width', w); el.setAttribute('height', h); });
    image.setAttribute('href', canvas.toDataURL());
    nav.style.setProperty('--lens', 'url(#glass)');
  };
  reshapeGlass = shape;
  new ResizeObserver(shape).observe(nav);
}

/* Notice when the menu is floating over something busy */
const busy = $$('.card, .more, .portrait, .photo, .club, .gallery img, .player, .busy, .footer');
const checkBehind = () => {
  const menu = $('.nav').getBoundingClientRect();
  $('.nav').classList.toggle('over', busy.some((el) => {
    const r = el.getBoundingClientRect();
    return r.top < menu.bottom && r.bottom > menu.top;
  }));
};
onWindow('scroll', checkBehind, { passive: true });
onWindow('resize', checkBehind);
checkBehind();

/* ---------- 8. Photo comments (Me! page) ---------- */
const comments = $$('.comment');
function openComment(comment, open) {
  if (open) {
    comments.forEach((c) => { if (c !== comment) openComment(c, false); });
    /* measure the words, then slide left if they would run off the page */
    const words = comment.querySelector('.comment-text > span').offsetWidth;
    const left = comment.parentElement.getBoundingClientRect().left + comment.offsetLeft;
    const room = document.documentElement.clientWidth - 12 - (left + 64 + words);
    comment.style.setProperty('--w', `${words}px`);
    comment.style.setProperty('--shift', `${Math.min(0, room)}px`);
  }
  comment.classList.toggle('open', open);
  comment.setAttribute('aria-expanded', open);
}
/* a mouse opens a comment by hovering over it. A finger can't hover, so there a tap opens it
   and a second tap closes it. */
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
comments.forEach((comment) => {
  const mouse = (e) => canHover && e.pointerType === 'mouse';
  let byMouse = false, wasOpen = false;
  comment.addEventListener('pointerenter', (e) => { if (mouse(e)) openComment(comment, true); });
  comment.addEventListener('pointerleave', (e) => { if (mouse(e)) openComment(comment, false); });
  comment.addEventListener('focus', () => { if (comment.matches(':focus-visible')) openComment(comment, true); });
  comment.addEventListener('blur', () => openComment(comment, false));
  /* what it was like just before the tap, as some browsers also open it by "focusing" it */
  comment.addEventListener('pointerdown', (e) => { byMouse = mouse(e); wasOpen = comment.classList.contains('open'); });
  comment.addEventListener('click', (e) => {
    if (!e.detail) return openComment(comment, !comment.classList.contains('open')); /* Enter or space */
    if (!byMouse) openComment(comment, !wasOpen);
  });
});
if (comments.length) {
  onDocument('click', (e) => { if (!e.target.closest('.comment')) comments.forEach((c) => openComment(c, false)); });
  onDocument('keydown', (e) => { if (e.key === 'Escape') comments.forEach((c) => openComment(c, false)); });
}

/* ---------- 9. Menu: hiding on scroll, and changing pages ---------- */
const page = document.documentElement;
const SOFT = 'cubic-bezier(.2, .7, .2, 1)', SPRING = 'cubic-bezier(.3, 1.45, .5, 1)';
const moving = page.classList.contains('anim');

/* Scroll down: the menu slides away. Scroll up: it comes back. */
let lastY = scrollY;
onWindow('scroll', () => {
  const y = Math.min(Math.max(0, scrollY), page.scrollHeight - innerHeight); /* ignore iPhone's bounce */
  if (performance.now() < 500 || nav.classList.contains('open')) { lastY = y; return; }
  if (y < 80) nav.classList.remove('away');
  else if (Math.abs(y - lastY) < 6) return;
  else nav.classList.toggle('away', y > lastY);
  lastY = y;
}, { passive: true });

/* Changing pages. As you leave, the page saves a copy of what is on screen. The next
   page shows that copy first (start.js), then blends into its own content while the
   menu grows or shrinks to its new size. So there is no empty moment in between. */
function arrive(was) {
  page.classList.remove('arriving');
  const ghost = document.querySelector('.ghost');
  if (!was || !moving || was.grown) return ghost?.remove();
  const fade = (el, from, to, duration, easing = 'ease') => el?.animate([{ opacity: from }, { opacity: to }], { duration, easing, fill: to ? 'none' : 'forwards' });
  if (ghost) {
    ['main', '.footer'].forEach((part) => {
      fade(ghost.querySelector(part), 1, 0, 260);
      fade($(part), 0, 1, 260);
    });
    setTimeout(() => ghost.remove(), 300);
    ghost.style.zIndex = 49; /* just under the menu */
  }
  const from = was.nav, oldNav = ghost?.querySelector('.nav');
  const home = !nav.matches('.crumbs'); /* going back home is calmer: no bounce */
  const options = { duration: 620, easing: home ? 'cubic-bezier(.3, 0, .1, 1)' : 'cubic-bezier(.35, 1.15, .4, 1)' };
  if (!from) { /* the menu was hidden, so it slides back in */
    nav.animate([{ translate: '-50% calc(-100% - 70px)' }, {}], { duration: 450, easing: SOFT });
    return;
  }
  const to = nav.getBoundingClientRect();
  nav.classList.add('morph');
  const grow = nav.animate([
    { width: `${from.w}px`, height: `${from.h}px`, borderRadius: from.r },
    { width: `${to.width}px`, height: `${to.height}px`, borderRadius: getComputedStyle(nav).borderRadius },
  ], options);
  const done = () => { nav.classList.remove('morph'); reshapeGlass(); };
  grow.finished.then(done, done);
  (home ? spreadWords : swapWords)(oldNav, options);
  if (!oldNav) return;
  /* the old words roll away inside the menu, just in front of the new ones */
  const front = document.createElement('div');
  front.className = 'ghost';
  front.style.width = '100%';
  front.append(oldNav);
  page.append(front); /* outside the body, so the code below only finds the new menu */
  setTimeout(() => front.remove(), 560);
  oldNav.classList.add('words-only');
  const dx = Math.max(0, (from.w - to.width) / 2);
  const dy = Math.max(0, from.h - to.height);
  oldNav.animate([{ clipPath: 'inset(0 0 0)' }, { clipPath: `inset(0 ${dx}px ${dy}px)` }], options);
}

/* The menu's words, letter by letter: old ones roll up and away, new ones hop up from
   below in their section's color. A word that is on both pages glides to its new spot. */
const WORD_COLORS = { SKETCHBOOK: '--green', 'ME!': '--blue' }; /* everything else is orange */
const findWords = (menu) => [...menu.querySelectorAll('.nav-name, .nav-links > a, .chevron, .crumbs > span, .nav-toggle')]
  .filter((el) => el.offsetWidth && getComputedStyle(el).visibility !== 'hidden')
  .map((el) => ({ el, word: el.textContent.trim().toUpperCase() || el.classList[0], box: (el.querySelector('.nav-icon + span') || el).getBoundingClientRect() }));
function swapWords(oldNav, glide) {
  const old = oldNav ? findWords(oldNav) : [], fresh = findWords(nav);
  old.forEach(({ el, word }, i) => {
    if (fresh.some((f) => f.word === word)) { el.style.visibility = 'hidden'; return; }
    letters(el).forEach((piece, k) => piece.animate(
      [{}, { opacity: 0, transform: `translateY(-26px) rotate(${k % 2 ? 9 : -9}deg)` }],
      { duration: 170, delay: i * 14 + k * 5, easing: 'ease-in', fill: 'forwards' }));
  });
  fresh.forEach(({ el, word, box }, i) => {
    const was = old.find((o) => o.word === word);
    const star = el.matches('.nav-name') && el.querySelector('img');
    if (star) star.animate([{ transform: was ? 'rotate(-180deg)' : 'rotate(-270deg) scale(0)' }, {}], { duration: 750, delay: was ? 0 : 90, easing: SPRING, fill: 'backwards' });
    if (was) {
      el.animate([{ translate: `${was.box.left - box.left}px ${was.box.top + was.box.height / 2 - box.top - box.height / 2}px` }, { translate: '0 0' }], star ? glide : { ...glide, delay: 90, duration: 560, fill: 'backwards' });
      el.querySelector('.nav-icon')?.animate([{ opacity: 0 }, {}], { duration: 200, delay: 300, fill: 'backwards' });
      return;
    }
    const color = `var(${WORD_COLORS[word] || '--orange'})`;
    const hops = letters(el).filter((piece) => piece !== star).map((piece, k) => piece.animate([
      { opacity: 0, color, transform: `translateY(26px) rotate(${k % 2 ? -12 : 12}deg)` },
      { opacity: 1, color, offset: 0.55 },
      {},
    ], { duration: 520, delay: 110 + i * 40 + k * 16, easing: SPRING, fill: 'backwards' }));
    /* once they have landed, it is plain text again */
    const tidy = () => el.querySelectorAll('.letters').forEach((box) => box.replaceWith(box.dataset.text));
    Promise.all(hops.map((hop) => hop.finished)).then(tidy, tidy);
  });
}
/* Back home, the words just rearrange themselves: the one you were on slides back to its
   place in the row, and the others spread out from around it. Their letters rise in a soft
   ripple, nearest word first, with a hint of their color (gentler than swapWords) */
function spreadWords(oldNav, glide) {
  const old = oldNav ? findWords(oldNav) : [], fresh = findWords(nav);
  const middle = (box) => box.left + box.width / 2;
  const shared = fresh.find((f) => old.some((o) => o.word === f.word));
  const to = shared ? middle(shared.box) : innerWidth / 2;
  const from = shared ? middle(old.find((o) => o.word === shared.word).box) : to;
  old.forEach(({ el, word }) => {
    if (fresh.some((f) => f.word === word)) el.style.visibility = 'hidden';
    else letters(el).forEach((piece, k) => piece.animate([{}, { opacity: 0, transform: 'translateY(-9px)' }], { duration: 150, delay: k * 6, easing: 'ease-in', fill: 'forwards' }));
  });
  const ripple = [...fresh].sort((a, b) => Math.abs(middle(a.box) - to) - Math.abs(middle(b.box) - to)).filter((f) => f !== shared);
  fresh.forEach(({ el, word, box }) => {
    const was = old.find((o) => o.word === word);
    if (was) {
      el.animate([{ translate: `${was.box.left - box.left}px ${was.box.top + was.box.height / 2 - box.top - box.height / 2}px` }, { translate: '0 0' }], glide);
      el.querySelector('.nav-icon')?.animate([{ opacity: 0, transform: 'scale(.5) rotate(-25deg)' }, {}], { duration: 420, delay: 200, easing: SPRING, fill: 'backwards' });
      if (el.matches('.nav-name')) el.querySelector('img')?.animate([{ transform: 'rotate(-90deg)' }, {}], { duration: 600, easing: SPRING });
      return;
    }
    if (el.matches('.nav-toggle')) { el.animate([{ opacity: 0 }, {}], { duration: 360, delay: 130, easing: 'ease-out', fill: 'backwards' }); return; }
    el.animate([{ translate: `${from + (middle(box) - to) * 0.72 - middle(box)}px 0` }, { translate: '0 0' }], glide);
    const color = `var(${WORD_COLORS[word] || '--orange'})`, start = 110 + ripple.findIndex((f) => f.el === el) * 60;
    el.querySelector('.nav-icon')?.animate([{ opacity: 0, transform: 'translateY(11px) rotate(-20deg)' }, {}], { duration: 460, delay: start - 20, easing: SPRING, fill: 'backwards' });
    const rises = letters(el).filter((piece) => !piece.matches('img')).map((piece, k) => piece.animate([
      { opacity: 0, color, transform: 'translateY(11px)' },
      { opacity: 1, color, transform: 'translateY(-2px)', offset: 0.5 },
      {},
    ], { duration: 460, delay: start + k * 18, easing: 'ease-out', fill: 'backwards' }));
    const tidy = () => el.querySelectorAll('.letters').forEach((box) => box.replaceWith(box.dataset.text));
    Promise.all(rises.map((rise) => rise.finished)).then(tidy, tidy);
  });
}
/* splits an element's text into letters, and gives them back along with its pictures */
function letters(el) {
  if (el.matches('img, button')) return [el];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), texts = [];
  while (walk.nextNode()) if (walk.currentNode.data.trim()) texts.push(walk.currentNode);
  texts.forEach((text) => {
    const box = document.createElement('span');
    box.className = 'letters';
    box.dataset.text = text.data;
    [...text.data.trim()].forEach((letter) => {
      const piece = document.createElement('i');
      piece.textContent = letter;
      box.append(piece);
    });
    text.replaceWith(box);
  });
  return [...el.querySelectorAll('img, .letters i')].filter((piece) => piece.offsetWidth);
}
arrive(window.pageWas);

/* The copy: the menu, page and footer as they look now. Pictures that are off screen
   are left out, and the rest keep their size, so nothing jumps while they load. */
function copyPage() {
  const html = [nav, $('main'), $('.footer')].map((part) => {
    const copy = part.cloneNode(true);
    const copies = copy.querySelectorAll('img');
    part.querySelectorAll('img').forEach((img, i) => {
      const box = img.getBoundingClientRect(), c = copies[i];
      if (!img.offsetWidth) return;
      c.style.width = `${img.offsetWidth}px`;
      c.style.height = `${img.offsetHeight}px`;
      c.removeAttribute('loading');
      c.decoding = 'sync';
      if (box.bottom < 0 || box.top > innerHeight) {
        c.removeAttribute('src');
        c.parentElement.querySelectorAll(':scope > source').forEach((s) => s.remove());
      }
    });
    copy.querySelectorAll('.trail').forEach((s) => s.remove());
    copy.querySelectorAll('[id]:not(pattern, mask)').forEach((el) => el.removeAttribute('id'));
    copy.removeAttribute('id');
    copy.style.removeProperty('--lens');
    return copy.outerHTML;
  }).join('');
  return html.replaceAll('texture-', 'old-texture-').replaceAll('images/old-texture-', 'images/texture-');
}
const describePage = () => {
  closeBig(true);
  const box = nav.getBoundingClientRect(), name = $('.nav-name');
  return {
    path: location.pathname, at: Date.now(), html: moving ? copyPage() : '', scroll: scrollY, width: page.clientWidth,
    mouse: page.classList.contains('has-cursor') ? window.mouseAt : null, big: !!$('.cursor.hover'),
    nav: nav.classList.contains('away') ? null : {
      w: box.width, h: box.height, r: getComputedStyle(nav).borderRadius,
      x: name.offsetWidth ? name.getBoundingClientRect().left : null,
    },
  };
};
window.describePage = describePage; /* for section 14 */
const savePage = () => { try { sessionStorage.setItem('page-was', JSON.stringify(describePage())); } catch (e) {} };
onWindow('pagehide', savePage);
/* also the moment a link is clicked: some browsers open the next page before this one says goodbye */
onWindow('click', (e) => { if (linkToPage(e) && !canSwap) savePage(); });
/* the browser's Back button can wake up the old page as it was: only the menu needs to change size */
onWindow('pageshow', (e) => {
  if (!e.persisted) return;
  let was = null;
  try { was = JSON.parse(sessionStorage.getItem('page-was')); } catch (err) {}
  setMenuClosed();
  arrive(was);
});
/* Once this page is done loading, fetch the first big pictures of the other pages,
   so they are ready the moment you go there */
onceLoaded(() => setTimeout(() => {
  ['me-portrait-3', 'sketchbook/move-in', 'sketchbook/winter-26', 'echo/hero', 'treereq/hero', 'flux/hero', 'card-echo', 'card-treereq'].forEach((name) => { new Image().src = `images/${name}.webp`; });
}, 1500));
const setMenuClosed = () => { if (toggle) setMenu(false); };

/* ---------- 10. Things fading in ---------- */

/* The ways to appear. In the HTML: data-enter (a soft fade), data-enter="word", and
   so on. data-wait="400" waits that many milliseconds after the page opens. */
const LOOKS = {
  '': { from: [{ opacity: 0, translate: '0 24px' }], ms: 800, easing: SOFT },
  word: { from: [{ opacity: 0, translate: '0 22px', rotate: '7deg' }], ms: 700, easing: SPRING },
  pop: { from: [{ opacity: 0, transform: 'scale(.5)' }], ms: 500, easing: SPRING },
  photo: { from: [{ opacity: 0, transform: 'translateY(-26px) rotate(-9deg) scale(1.07)' }], ms: 900, easing: SPRING },
  problem: { from: [{ opacity: 0 }], ms: 300, easing: 'ease' }, /* the words then slide out (styles.css) */
  pile: { from: [{ opacity: 0, translate: '0 36px' }], ms: 900, easing: SOFT }, /* all the visitors' stickers, as one */
  /* pressed on, like the visitors' stickers */
  sticker: { from: [{ opacity: 0, transform: 'scale(1.45) rotate(-16deg)', easing: 'ease-in' }, { offset: 0.55, opacity: 1, transform: 'scale(.92)', easing: 'ease-out' }, { offset: 0.8, transform: 'scale(1.04)' }], ms: 600 },
};
/* on the home page, the first things wait for the loading scribble, if it is showing (loader.js) */
const opening = window.pageWas ? performance.now() + 20 : window.loaderEnds || 60;

const play = (el, look, delay) => el.animate([...LOOKS[look].from, {}], { duration: LOOKS[look].ms, delay, easing: LOOKS[look].easing || 'linear', fill: 'backwards' });
async function appear(el, delay) {
  const look = el.dataset.enter;
  if (look === 'draw') { if (el === $('.doodle')) hero.dispatchEvent(new CustomEvent('draw', { detail: delay })); return; }
  /* don't fade in a photo that hasn't loaded yet (but never wait too long) */
  const loading = [el, ...el.querySelectorAll('img')].filter((i) => i.tagName === 'IMG' && !i.complete);
  if (loading.length) {
    const since = performance.now();
    await Promise.race([Promise.all(loading.map((i) => new Promise((ok) => { i.onload = i.onerror = ok; }))), new Promise((ok) => { setTimeout(ok, 1500); })]);
    delay = Math.max(0, delay - (performance.now() - since));
  }
  el.classList.add('seen');
  play(el, look, delay);
  const marker = el.querySelector('.marker');
  if (marker) setTimeout(() => marker.classList.add('drawn'), delay + 380);
}
if (moving) {
  let first = true; /* the first batch is whatever is on screen when the page opens */
  const watcher = new IntersectionObserver((entries) => {
    const wait = first ? Math.max(0, opening - performance.now()) : 0;
    let turn = 0;
    entries.forEach(({ target: el, isIntersecting, boundingClientRect: box }) => {
      const passed = !isIntersecting && box.width && box.bottom < 0; /* already scrolled past */
      if (!isIntersecting && !passed) return;
      watcher.unobserve(el);
      if (passed) {
        if (el.dataset.enter === 'draw') hero.dispatchEvent(new CustomEvent('draw', { detail: null }));
        el.classList.add('seen');
        el.querySelector('.marker')?.classList.add('drawn');
      } else if (el.dataset.enter === 'draw') appear(el, wait + (first ? 300 : 0));
      else if (first && window.pageWas) appear(el, wait + (el.dataset.wait ? +el.dataset.wait * 0.5 : turn++ * 45)); /* quicker between pages */
      else if (first) appear(el, wait + (el.dataset.wait ? +el.dataset.wait : 480 + turn++ * 90));
      else appear(el, turn++ * 90);
    });
    first = false;
  }, { rootMargin: '0px 0px -50px' });
  $$('[data-enter]').forEach((el) => watcher.observe(el));
}

/* ---------- 11. The list of sections (Sketchbook and case studies) ---------- */
const contents = $('.contents');
if (contents) {
  const links = [...contents.querySelectorAll('a')];
  const sections = links.map((a) => $(a.getAttribute('href')));
  const bar = $('.contents-bar');
  const mark = () => {
    /* the section that has reached the upper part of the window */
    let now = sections.findLastIndex((el) => el.getBoundingClientRect().top < innerHeight * 0.4);
    if (scrollY + innerHeight > page.scrollHeight - 4) now = sections.length - 1;
    now = Math.max(0, now);
    links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    bar.style.translate = `0 ${links[now].offsetTop}px`;
  };
  onWindow('scroll', mark, { passive: true });
  onWindow('resize', mark);
  mark();
}

/* ---------- 12. Sketchbook: carousels, the video, and opening pictures big ---------- */
const icon = (shapes) => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`;
const ICONS = {
  left: icon('<path d="M14 6L8 12L14 18"/>'),
  right: icon('<path d="M10 6L16 12L10 18"/>'),
  close: icon('<path d="M17.25 6.75L6.75 17.25M6.75 6.75L17.25 17.25"/>'),
  play: icon('<path d="M8 5.5L18 12L8 18.5Z"/>'),
  pause: icon('<path d="M8.5 6V18M15.5 6V18" stroke-width="3.5"/>'),
  back: icon('<path d="M11 7L6 12L11 17M18 7L13 12L18 17"/>'),
  forward: icon('<path d="M13 7L18 12L13 17M6 7L11 12L6 17"/>'),
  sound: icon('<path d="M4 10V14H7L12 18V6L7 10ZM15.5 9.5C16.8 11 16.8 13 15.5 14.5M18 7C20.7 9.8 20.7 14.2 18 17"/>'),
  muted: icon('<path d="M4 10V14H7L12 18V6L7 10ZM16 10L20 14M20 10L16 14"/>'),
  replay: icon('<path d="M4.5 5V10H9.5M5 10A7.5 7.5 0 1 1 4.7 14"/>'),
  plus: icon('<path d="M12 6V18M6 12H18"/>'),
  minus: icon('<path d="M6 12H18"/>'),
  grow: icon('<path d="M14 5H19V10M19 5L13.5 10.5M10 19H5V14M5 19L10.5 13.5"/>'),
};
const button = (name, label, look = '') => `<button type="button" class="${look}" aria-label="${label}">${ICONS[name]}</button>`;
/* the small dark buttons on case-study videos and canvases: an icon, and its name in a bubble below when you point at it */
const mini = (name, word, look = '') => `<button type="button" class="mini ${look}"><i>${ICONS[name]}</i><span><b>${word}</b></span></button>`;

/* --- Carousels: arrows, dots, or drag / swipe --- */
$$('.carousel').forEach((box) => {
  const slides = box.querySelector('.slides'), pictures = [...slides.children];
  box.classList.toggle('many', pictures.length > 10);
  const view = document.createElement('div');
  view.className = 'carousel-view';
  slides.replaceWith(view);
  view.append(slides);
  view.insertAdjacentHTML('beforeend', button('left', 'Previous picture', 'round prev') + button('right', 'Next picture', 'round next'));
  /* the dots sit under the picture, so they never cover the artwork */
  box.insertAdjacentHTML('beforeend', `<div class="carousel-bar">
      <div class="dots"><i></i>${pictures.map((_, i) => `<button type="button" aria-label="Picture ${i + 1}"></button>`).join('')}</div>
      <span class="count" aria-live="polite"></span>
    </div>`);
  const prev = box.querySelector('.prev'), next = box.querySelector('.next'), dots = [...box.querySelectorAll('.dots button')];
  const n = pictures.length;
  /* it goes round in a loop: spot keeps counting up or down, at = which picture that is */
  let spot = 0, at = 0, start = null, dragged = false;
  const go = (to) => {
    spot = to;
    at = ((to % n) + n) % n;
    /* every picture sits at its closest place to the one showing, so the first follows the last */
    pictures.forEach((p, i) => {
      p.style.translate = `${Math.ceil((spot - i) / n - 0.5) * n * 100}%`;
      p.draggable = false;
      p.ariaHidden = i !== at;
    });
    slides.style.transform = `translateX(${spot * -100}%)`;
    box.style.setProperty('--at', at);
    box.querySelector('.count').textContent = `${at + 1}/${n}`;
    dots.forEach((d, i) => d.setAttribute('aria-current', i === at));
  };
  /* the dots take the shorter way round */
  const jump = (i) => { const by = (i - at + n) % n; go(spot + (by > n / 2 ? by - n : by)); };
  go(0);
  prev.addEventListener('click', () => go(spot - 1));
  next.addEventListener('click', () => go(spot + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => jump(i)));
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(spot - 1);
    else if (e.key === 'ArrowRight') go(spot + 1);
    else return;
    e.preventDefault();
  });
  slides.addEventListener('pointerdown', (e) => { if (!e.button) { start = e.clientX; dragged = false; } });
  slides.addEventListener('pointermove', (e) => {
    if (start === null) return;
    const dx = e.clientX - start;
    if (!dragged && Math.abs(dx) < 6) return;
    if (!dragged) { dragged = true; slides.classList.add('dragging'); slides.setPointerCapture(e.pointerId); }
    slides.style.transform = `translateX(calc(${spot * -100}% + ${dx}px))`;
  });
  const drop = (e) => {
    if (start === null) return;
    const dx = e.clientX - start;
    start = null;
    slides.classList.remove('dragging');
    if (dragged) go(e.type === 'pointerup' && Math.abs(dx) > box.offsetWidth * 0.12 ? spot - Math.sign(dx) : spot);
  };
  slides.addEventListener('pointerup', drop);
  slides.addEventListener('pointercancel', drop);
  slides.addEventListener('pointerleave', (e) => { if (!dragged) drop(e); });
  slides.addEventListener('click', () => { if (!dragged) openBig(box); });
  /* the other pictures only load once the carousel is nearly on screen */
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    pictures.forEach((p) => { if (p.dataset.src) { p.src = p.dataset.src; p.removeAttribute('data-src'); } });
  }, { rootMargin: '300px' }).observe(box);
});

/* --- Videos --- They start by themselves, from the beginning, when you scroll to them.
   The Sketchbook one has the full set of buttons, hidden until you point at the video.
   Case studies (class "recording") only have replay and pause, always in view, and a click opens them big. --- */
$$('.player').forEach((box) => {
  const video = box.querySelector('video'), small = box.matches('.recording');
  let stopped = calm; /* paused on purpose, so leave it paused */
  video.controls = false;
  video.muted = true; /* browsers only let silent videos start by themselves */
  const start = () => video.play().catch(() => { if (video.paused) box.classList.add('stopped'); });
  const toggle = () => { stopped = !video.paused; if (stopped) video.pause(); else start(); };
  const replay = () => { video.currentTime = 0; stopped = false; start(); };
  let changed;

  if (small) {
    box.insertAdjacentHTML('beforeend', `<div class="minis">${mini('replay', 'replay')}${mini('pause', 'pause')}</div>`);
    const [again, play] = box.querySelectorAll('.mini');
    /* both icons and both words are there, and they trade places */
    play.querySelector('i').innerHTML = ICONS.pause + ICONS.play;
    play.querySelector('b').innerHTML = '<u>pause</u><u>play</u>';
    play.classList.add('swap');
    again.addEventListener('click', () => {
      replay();
      if (!calm) again.querySelector('svg').animate([{ rotate: '0deg' }, { rotate: '-360deg' }], { duration: 600, easing: SOFT });
    });
    play.addEventListener('click', toggle);
    changed = () => play.classList.toggle('paused', video.paused);
    /* a click opens it big, like the pictures. Once it is big, a click pauses it. */
    const press = () => (bigItem === box ? toggle() : openBig(box));
    video.classList.add('opens');
    video.tabIndex = 0;
    video.setAttribute('role', 'button');
    video.addEventListener('click', press);
    video.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
  } else {
    const length = () => video.duration || +box.dataset.length;
    box.insertAdjacentHTML('beforeend', `<div class="player-bar">
        <input class="range" type="range" min="0" max="${length()}" step="any" value="0" aria-label="Place in the video">
        <div class="player-buttons">
          ${button('back', 'Back 5 seconds')}${button('play', 'Play', 'player-play')}${button('forward', 'Forward 5 seconds')}
          <output></output>
          ${button('muted', 'Turn sound on', 'player-sound')}${button('grow', 'Open bigger', 'player-grow')}
        </div>
      </div>`);
    const range = box.querySelector('.range'), play = box.querySelector('.player-play'), sound = box.querySelector('.player-sound'), clock = box.querySelector('output');
    const [back, , forward] = box.querySelectorAll('.player-buttons button');
    const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const draw = () => {
      range.max = length();
      range.value = video.currentTime;
      range.style.setProperty('--fill', `${(video.currentTime / length()) * 100}%`);
      range.setAttribute('aria-valuetext', `${time(video.currentTime)} of ${time(length())}`);
      clock.innerHTML = `<b>${time(video.currentTime)}</b> / ${time(length())}`;
    };
    const tick = () => { draw(); if (!video.paused) requestAnimationFrame(tick); };
    /* the bar shows while the mouse moves over the video, then tucks away again */
    let resting;
    const rest = () => box.classList.remove('awake');
    const wake = () => {
      box.classList.add('awake');
      clearTimeout(resting);
      resting = setTimeout(rest, 2200);
    };
    const seek = (to) => { video.currentTime = Math.min(length() - 0.05, Math.max(0, to)); draw(); wake(); };
    changed = () => {
      play.innerHTML = video.paused ? ICONS.play : ICONS.pause;
      play.setAttribute('aria-label', video.paused ? 'Play' : 'Pause');
      if (!video.paused) tick();
    };
    video.addEventListener('seeked', draw);
    video.addEventListener('loadedmetadata', draw);
    play.addEventListener('click', toggle);
    back.addEventListener('click', () => seek(video.currentTime - 5));
    forward.addEventListener('click', () => seek(video.currentTime + 5));
    range.addEventListener('input', () => seek(+range.value));
    range.addEventListener('keydown', (e) => { /* 1 second at a time */
      const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (by) { e.preventDefault(); e.stopPropagation(); seek(video.currentTime + by); }
    });
    sound.addEventListener('click', () => {
      video.muted = !video.muted;
      sound.innerHTML = video.muted ? ICONS.muted : ICONS.sound;
      sound.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Mute');
    });
    box.querySelector('.player-grow').addEventListener('click', () => (bigItem === box ? closeBig() : openBig(box)));
    /* fingers: the first tap brings the bar back, the next one pauses */
    let byTouch = false, wasAwake = false;
    video.addEventListener('pointerdown', (e) => { byTouch = e.pointerType !== 'mouse'; wasAwake = box.matches('.awake, .stopped'); });
    video.addEventListener('click', () => { if (!byTouch || wasAwake) toggle(); wake(); });
    box.addEventListener('pointermove', wake);
    box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') rest(); });
    draw();
  }

  ['play', 'pause'].forEach((type) => video.addEventListener(type, () => {
    box.classList.toggle('stopped', stopped && video.paused);
    changed();
  }));
  box.classList.toggle('stopped', stopped);
  changed();
  /* from the beginning each time you scroll to it, paused while it is out of sight */
  let away = true;
  new IntersectionObserver((news) => {
    const { isIntersecting, intersectionRatio } = news.at(-1);
    if (bigItem === box) return;
    if (!isIntersecting) { away = true; video.pause(); }
    else if (away && intersectionRatio >= 0.3) { away = false; if (!stopped) replay(); }
  }, { threshold: [0, 0.3] }).observe(box);
});

/* --- Pictures open big when clicked. The video and carousels move into the big view
   themselves (an empty box keeps their place), so they carry on where they were. --- */
var bigItem = null, bigBox = null, bigHolder = null, bigBar = null;
/* where the picture itself is on the page */
function spotOf(item) {
  const { left, top, width, height } = (bigItem === item && bigHolder || item).getBoundingClientRect();
  return { left, top, width, height };
}
function bigSize(item) {
  const box = spotOf(item), W = bigBox.clientWidth, H = bigBox.clientHeight;
  if (item.matches('.pan')) { /* a canvas has no shape of its own: it takes all the room there is */
    const short = H < 500, side = short ? 76 : W < 700 ? 10 : W < 1100 ? 24 : 92, top = short ? 12 : side < 92 ? 80 : 32, end = short ? 12 : Math.min(side, 32);
    return { left: side, top, width: W - 2 * side, height: H - top - end };
  }
  const shape = item.matches('.player') && getComputedStyle(item).getPropertyValue('--shape').split('/');
  const under = item.matches('.carousel') ? 36 : 0; /* the dots below a carousel */
  const ratio = shape ? shape[0] / shape[1] : item.naturalWidth ? item.naturalWidth / item.naturalHeight : box.width / (box.height - under);
  const phone = W < 700, short = H < 500;
  const above = phone || (W < 1100 && H > W); /* narrow screens: the x sits above the picture, not beside it */
  let width = Math.min(W - (above ? 32 : 184), (H - (bigBar && !(above && !phone) || short ? 32 : above ? 168 : 80) - under) * ratio);
  /* small screens: the video's buttons go under the picture, so they always fit and never cover it */
  const bar = bigBar && (phone || short || width < 340);
  bigBar && dockBar(bar);
  if (bar) {
    /* the picture gets all the room that is left */
    const head = 8, gap = 8, below = bigBar.offsetHeight + gap + 8;
    width = Math.min(W - (phone ? 16 : 184), (H - head - below) * ratio);
    const height = width / ratio, top = head + (H - head - below - height) / 2;
    const wide = Math.min(W - 16, Math.max(width, 358));
    Object.assign(bigBar.style, { left: `${(W - wide) / 2}px`, right: 'auto', width: `${wide}px`, top: `${top + height + gap}px` });
    return { left: (W - width) / 2, top, width, height };
  }
  if (item.naturalWidth && !item.dataset.large) width = Math.min(width, item.naturalWidth * 1.3); /* no blurry blow-ups */
  const height = width / ratio + under;
  return { left: (W - width) / 2, top: (H - height) / 2, width, height };
}
/* move the buttons out of the picture, or back onto it */
function dockBar(out) {
  const place = out ? bigBox : bigItem;
  if (bigBar.parentNode === place) return;
  bigBar.removeAttribute('style');
  place.append(bigBar);
}
const px = (box, borderRadius) => ({ left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, borderRadius });
const FRAMES = '.dials, .guide';
function openBig(item) {
  if (bigItem) return;
  const from = spotOf(item), radius = getComputedStyle(item).borderRadius;
  /* most are one picture; FRAMES are a whole white frame of them, copied and scaled up as one */
  const group = item.matches(FRAMES), picture = item.tagName === 'IMG', video = item.querySelector('video');
  bigBox = document.createElement('div');
  bigBox.className = 'lightbox';
  bigBox.setAttribute('role', 'dialog');
  bigBox.setAttribute('aria-modal', 'true');
  bigBox.setAttribute('aria-label', item.alt || item.ariaLabel || (video || item.querySelector('.pan-view'))?.ariaLabel || 'Big picture');
  bigBox.innerHTML = `<div class="lightbox-shade"></div><div class="lightbox-frame"></div>${button('close', 'Close', 'round lightbox-close')}`;
  const frame = bigBox.querySelector('.lightbox-frame');
  document.body.append(bigBox);
  if (group) {
    const copy = item.cloneNode(true);
    ['tabindex', 'role', 'aria-label', 'data-enter'].forEach((name) => copy.removeAttribute(name));
    copy.classList.remove('opens');
    copy.style.width = `${from.width}px`;
    frame.append(copy);
    item.style.visibility = 'hidden';
  } else if (picture) {
    const copy = new Image();
    copy.alt = item.alt;
    copy.className = item.classList.contains('plain') ? 'plain' : '';
    copy.src = item.currentSrc || item.src;
    frame.append(copy);
    if (item.dataset.large) { /* swap in the sharper version once it is ready */
      const sharp = new Image();
      sharp.src = item.dataset.large;
      sharp.decode().then(() => { copy.src = sharp.src; }, () => {});
    }
    item.style.visibility = 'hidden';
  } else {
    const playing = video && !video.paused;
    bigHolder = document.createElement('div');
    bigHolder.style.cssText = `${item.style.cssText}; height: ${item.offsetHeight}px; margin: ${getComputedStyle(item).margin}; aspect-ratio: auto`;
    item.replaceWith(bigHolder);
    frame.append(item);
    if (playing) video.play().catch(() => {}); /* moving it pauses it */
  }
  bigItem = item;
  bigBar = item.querySelector('.player-bar');
  const to = bigSize(item);
  Object.assign(frame.style, px(to, ''));
  if (group) frame.firstChild.style.scale = to.width / from.width;
  [nav, $('main'), $('.footer')].forEach((part) => { part.inert = true; });
  const close = bigBox.querySelector('.lightbox-close');
  close.focus({ preventScroll: true, focusVisible: false });
  close.addEventListener('click', () => closeBig());
  bigBox.querySelector('.lightbox-shade').addEventListener('click', () => closeBig());
  /* the page behind stays still */
  bigBox.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  if (calm) return;
  const slow = { duration: 420, easing: 'cubic-bezier(.3, 1, .4, 1)' };
  frame.animate([px(from, radius), {}], slow);
  if (group) frame.firstChild.animate([{ scale: 1 }, {}], slow);
  bigBox.querySelector('.lightbox-shade').animate([{ opacity: 0 }, {}], 300);
  if (bigBar?.parentNode === bigBox) bigBar.animate([{ opacity: 0 }, {}], { duration: 250, delay: 220, fill: 'backwards' });
  close.animate([{ opacity: 0, transform: 'scale(.5)' }, {}], { duration: 350, delay: 150, easing: SPRING, fill: 'backwards' });
}
function closeBig(now = false) {
  if (!bigItem || (bigBox.closing && !now)) return;
  const item = bigItem, box = bigBox, frame = box.querySelector('.lightbox-frame');
  const finish = () => {
    if (bigItem !== item) return;
    const video = item.querySelector('video'), playing = video && !video.paused;
    if (bigBar) dockBar(false);
    if (bigHolder) bigHolder.replaceWith(item);
    if (playing) video.play().catch(() => {});
    item.style.visibility = '';
    box.remove();
    bigItem = bigBox = bigHolder = bigBar = null;
    (item.tabIndex >= 0 ? item : item.querySelector('.player-grow, .slides, video, .pan-view'))?.focus({ preventScroll: true, focusVisible: box.byKey || false });
  };
  box.closing = true;
  [nav, $('main'), $('.footer')].forEach((part) => { part.inert = false; });
  if (calm || now) return finish();
  const home = spotOf(item);
  const radius = getComputedStyle(item).borderRadius;
  const slow = { duration: 320, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' };
  box.style.pointerEvents = 'none';
  box.querySelector('.lightbox-shade').animate([{}, { opacity: 0 }], slow);
  const fades = [box.querySelector('.lightbox-close'), ...(bigBar?.parentNode === box ? [bigBar] : [])].map((el) => el.animate([{}, { opacity: 0 }], { duration: 150, fill: 'forwards' }));
  if (item.matches(FRAMES)) frame.firstChild.animate([{}, { scale: home.width / parseFloat(frame.firstChild.style.width) }], slow);
  frame.animate([{}, { ...px(home, radius), boxShadow: '0 0 0 #0000' }], slow).finished.then(() => { fades.forEach((f) => f.cancel()); finish(); }, finish);
}
onWindow('resize', () => {
  if (!bigItem) return;
  const frame = bigBox.querySelector('.lightbox-frame'), to = bigSize(bigItem);
  if (bigItem.matches(FRAMES)) { const w = bigItem.offsetWidth; Object.assign(frame.firstChild.style, { width: `${w}px`, scale: to.width / w }); }
  Object.assign(frame.style, px(to, ''));
});
onDocument('keydown', (e) => {
  if (!bigItem) return;
  if (e.key === 'Escape') { bigBox.byKey = true; closeBig(); }
  /* keys that would scroll the page behind */
  if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key) || (e.key === ' ' && !e.target.closest('button'))) e.preventDefault();
});
/* Tab and Enter work on the pictures too */
const pictures = '.case-hero, .plate, .swipe img, .shot img, .before-after img, .guide, .dials';
$$(`.columns > div > img, ${pictures.split(', ').map((p) => `.case ${p}`)}`).forEach((img) => {
  img.classList.add('opens');
  img.draggable = false;
  /* pictures with no description are decoration: the mouse can open them, Tab skips them */
  if (img.alt || img.ariaLabel) { img.tabIndex = 0; img.setAttribute('role', 'button'); }
  img.addEventListener('click', () => openBig(img));
  img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBig(img); } });
});
$$('.carousel .slides').forEach((slides) => {
  slides.tabIndex = 0;
  slides.setAttribute('role', 'button');
  slides.setAttribute('aria-label', 'Open bigger');
  slides.addEventListener('keydown', (e) => { if (e.key === 'Enter') openBig(slides.closest('.carousel')); });
});

/* ---------- 13. Case studies: before/after slideshow, and tabs ---------- */

/* The slideshow goes round in a loop: after the last slide comes the first */
$$('.rounds').forEach((box) => {
  const slides = [...box.querySelectorAll('.round-slide')], n = slides.length;
  const view = box.querySelector('.rounds-view');
  view.insertAdjacentHTML('afterend', `<div class="rounds-bar">
      ${button('left', 'Previous round', 'rounds-prev')}
      <div class="rounds-dots">${slides.map((_, i) => `<button type="button" aria-label="Round ${i + 1} of ${n}"></button>`).join('')}</div>
      ${button('right', 'Next round', 'rounds-next')}
    </div>`);
  const dots = [...box.querySelectorAll('.rounds-dots button')];
  /* fetch every slide's pictures as soon as the page has loaded, and unpack them just before
     you get here, so no slide has to wait for its pictures while it moves */
  const pics = [...box.querySelectorAll('img')];
  const fetchAll = () => pics.forEach((pic) => { pic.loading = 'eager'; });
  onceLoaded(fetchAll);
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    fetchAll();
    pics.forEach((pic) => pic.decode().catch(() => {}));
  }, { rootMargin: '1200px' }).observe(box);
  let at = 0, start = null, dragged = false;
  const go = (to) => {
    at = (to + n) % n;
    slides.forEach((slide, i) => {
      const spot = ((i - at + 1 + n) % n) - 1; /* -1 = just before, 0 = showing, 1 = next... */
      /* one slide always hops from one end to the other, out of sight */
      const hop = Math.abs(spot - (slide.spot ?? spot)) > 1;
      slide.spot = spot;
      if (hop) slide.style.transition = 'none';
      slide.style.setProperty('--spot', spot);
      if (hop) { slide.getBoundingClientRect(); slide.style.transition = ''; }
      slide.inert = spot !== 0;
    });
    dots.forEach((d, i) => d.setAttribute('aria-current', i === at));
  };
  go(0);
  box.querySelector('.rounds-prev').addEventListener('click', () => go(at - 1));
  box.querySelector('.rounds-next').addEventListener('click', () => go(at + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(at + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  /* drag with a mouse, or swipe */
  view.addEventListener('pointerdown', (e) => { if (!e.button) { start = e.clientX; dragged = false; } });
  view.addEventListener('pointermove', (e) => {
    if (start === null) return;
    const dx = e.clientX - start;
    if (!dragged && Math.abs(dx) < 6) return;
    if (!dragged) { dragged = true; view.classList.add('dragging'); view.setPointerCapture(e.pointerId); }
    view.style.setProperty('--drag', `${dx}px`);
  });
  const drop = (e) => {
    if (start === null) return;
    const dx = e.clientX - start;
    start = null;
    view.classList.remove('dragging');
    view.style.removeProperty('--drag');
    if (e.type !== 'pointerup') return;
    if (e.target.closest?.('.round-slide:not([inert]) .opens') && !dragged) return; /* this opens the picture */
    if (dragged) { if (Math.abs(dx) > 50) go(at - Math.sign(dx)); return; }
    /* clicking the slide that peeks in opens it */
    const peek = slides.find((s) => s.spot === 1).getBoundingClientRect();
    if (e.clientX >= peek.left) go(at + 1);
  };
  view.addEventListener('pointerup', drop);
  view.addEventListener('pointercancel', drop);
});

/* Canvases: drag to look around, zoom with the buttons, a pinch, or Ctrl / Cmd + scroll.
   A click (or the expand button) opens one big. x, y = where the picture is, k = how big. */
$$('.pan').forEach((pan) => {
  const view = pan.querySelector('.pan-view'), board = document.createElement('div');
  board.className = 'pan-board';
  board.append(...view.children);
  view.append(board);
  pan.insertAdjacentHTML('beforeend', `<div class="minis">${mini('minus', 'zoom out')}${mini('plus', 'zoom in')}${mini('grow', 'expand', 'pan-grow')}</div>`);
  const [out, into, grow] = pan.querySelectorAll('.mini');
  let x = 0, y = 0, k = 1, w = view.clientWidth, h = view.clientHeight, touched = false, glide = 0;
  const big = () => bigItem === pan;
  const place = () => {
    /* it can float past the edges, but never out of sight */
    const bw = board.offsetWidth * k, bh = board.offsetHeight * k;
    x = Math.min(w * 0.6, Math.max(w * 0.4 - bw, x));
    y = Math.min(h * 0.6, Math.max(h * 0.4 - bh, y));
    board.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    view.style.setProperty('--dots', `${24 * k}px`);
    view.style.backgroundPosition = `${x}px ${y}px`;
  };
  const least = () => Math.min(1, w / board.offsetWidth, h / board.offsetHeight) * 0.8;
  const most = () => Math.max(3, 3 * Math.sqrt(w * h / 3e5));
  /* zoom, keeping whatever is at (cx, cy) in the same spot */
  const zoom = (by, cx = w / 2, cy = h / 2) => {
    const to = Math.min(most(), Math.max(least(), k * by));
    x = cx - (cx - x) * to / k;
    y = cy - (cy - y) * to / k;
    k = to;
    touched = true;
    place();
  };
  const stop = () => { cancelAnimationFrame(glide); glide = 0; };
  /* buttons and keys: the same, eased over a moment */
  const ease = (step) => {
    stop();
    if (calm) return step(1);
    const begun = performance.now(); let done = 0;
    const next = (now) => {
      const t = Math.min(1, Math.max(0, (now - begun) / 260)), at = 1 - (1 - t) ** 3;
      step(at - done); done = at;
      if (t < 1) glide = requestAnimationFrame(next);
    };
    glide = requestAnimationFrame(next);
  };
  const move = (dx, dy) => { x += dx; y += dy; touched = true; place(); };
  out.addEventListener('click', () => ease((part) => zoom(1.5 ** -part)));
  into.addEventListener('click', () => ease((part) => zoom(1.5 ** part)));
  grow.addEventListener('click', () => openBig(pan));

  /* one finger or the mouse drags, two fingers pinch */
  const fingers = new Map();
  let far = 0, speed = [0, 0], last = 0, pinched = false;
  view.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    stop();
    if (e.pointerType === 'mouse') { e.preventDefault(); view.focus({ preventScroll: true, focusVisible: false }); }
    if (!fingers.size) { far = 0; speed = [0, 0]; pinched = false; }
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const dx = e.clientX - was[0], dy = e.clientY - was[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    far += Math.hypot(dx, dy);
    if (fingers.size === 1) {
      if (far < 5) return;
      move(dx, dy);
      const gap = Math.max(1, e.timeStamp - last);
      last = e.timeStamp;
      speed = [dx, dy].map((d, i) => Math.max(-2, Math.min(2, speed[i] * 0.5 + d / gap * 0.5)));
    } else if (fingers.size === 2) {
      pinched = true;
      const other = [...fingers].find(([id]) => id !== e.pointerId)[1], box = view.getBoundingClientRect();
      const before = Math.hypot(was[0] - other[0], was[1] - other[1]), after = Math.hypot(e.clientX - other[0], e.clientY - other[1]);
      x += dx / 2; y += dy / 2;
      zoom(after / Math.max(1, before), (e.clientX + other[0]) / 2 - box.left, (e.clientY + other[1]) / 2 - box.top);
    }
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size || pinched || e.type !== 'pointerup') return;
    if (far < 5) { if (!big()) openBig(pan); return; }
    /* let go while moving and it coasts to a stop */
    if (calm || e.timeStamp - last > 60 || Math.hypot(...speed) < 0.1) return;
    let then = performance.now();
    const coast = (now) => {
      const gap = Math.max(0, Math.min(40, now - then)); then = now;
      move(speed[0] * gap, speed[1] * gap);
      speed = speed.map((s) => s * 0.994 ** gap);
      if (Math.hypot(...speed) > 0.02) glide = requestAnimationFrame(coast);
    };
    glide = requestAnimationFrame(coast);
  };
  ['pointerup', 'pointercancel'].forEach((type) => view.addEventListener(type, lift));

  view.addEventListener('wheel', (e) => {
    const box = view.getBoundingClientRect(), unit = e.deltaMode ? 20 : 1;
    if (e.ctrlKey || e.metaKey) { stop(); zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * unit)) * 0.008), e.clientX - box.left, e.clientY - box.top); }
    /* on the page, scrolling down still scrolls the page; opened big, it moves the canvas */
    else if (big() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { stop(); move(-(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit, e.shiftKey || !big() ? 0 : -e.deltaY * unit); }
    else return;
    e.preventDefault();
  }, { passive: false });
  /* pinching on a Mac trackpad, in Safari */
  let grew = 1;
  view.addEventListener('gesturestart', (e) => { e.preventDefault(); grew = 1; });
  view.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    if (fingers.size) return;
    const box = view.getBoundingClientRect();
    zoom(e.scale / grew, e.clientX - box.left, e.clientY - box.top);
    grew = e.scale;
  });

  view.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (by) ease((part) => move(by[0] * part, by[1] * part));
    else if (e.key === '+' || e.key === '=') into.click();
    else if (e.key === '-') out.click();
    else if (e.key === 'Enter' && !big()) openBig(pan);
    else return;
    e.preventDefault();
  });

  /* opening it big (or closing it) scales what you were looking at along with the window */
  new ResizeObserver(() => {
    const w1 = view.clientWidth, h1 = view.clientHeight;
    if (!w1 || (w1 === w && h1 === h)) return;
    const by = big() ? Math.sqrt(w1 * h1 / (w * h)) : 1;
    if (touched) { x = w1 / 2 - (w / 2 - x) * by; y = h1 / 2 - (h / 2 - y) * by; }
    k *= by;
    w = w1; h = h1;
    if (!big() && !touched) k = 1;
    place();
  }).observe(view);
  place();
});

/* The user-testing bars fill in once most of the chart can be seen */
$$('.chart').forEach((chart) => {
  chart.querySelectorAll('.chart-row').forEach((row, i) => row.style.setProperty('--turn', i));
  const fill = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && entry.boundingClientRect.bottom > 0) return;
    fill.disconnect();
    chart.classList.add('filled');
  }, { threshold: 0.5 });
  fill.observe(chart.querySelector('.chart-rows'));
});

/* Tabs: the gray pill slides to the one you pick */
$$('.tabs').forEach((box) => {
  const list = box.querySelector('[role="tablist"]'), options = [...list.children], panels = [...box.querySelectorAll('[role="tabpanel"]')];
  const pick = (i, focus) => {
    options.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; });
    list.style.setProperty('--x', `${options[i].offsetLeft}px`);
    list.style.setProperty('--w', `${options[i].offsetWidth}px`);
    if (focus) options[i].focus();
  };
  options.forEach((t, i) => {
    t.addEventListener('click', () => {
      pick(i);
      if (!calm) panels[i].animate([{ opacity: 0, translate: '0 10px' }, {}], { duration: 350, easing: SOFT });
    });
    t.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (by) { e.preventDefault(); pick((i + by + options.length) % options.length, true); }
    });
  });
  const again = () => pick(options.findIndex((t) => t.getAttribute('aria-selected') === 'true'));
  again();
  new ResizeObserver(again).observe(list);
  setTimeout(() => list.classList.add('glide'), 100);
});

/* ---------- The next case study, peeking into the footer ----------
   The top of the next page (its menu and intro), made smaller. When you click it, it grows
   until it is the page (growInto, in section 14). */
const nextUp = $('.next');
if (nextUp) {
  const frame = nextUp.querySelector('.next-page'), sheet = frame.querySelector('.next-sheet');
  const fit = () => {
    sheet.style.width = `${page.clientWidth}px`;
    sheet.style.height = `${Math.max(innerHeight, 900)}px`;
    sheet.style.setProperty('--fit', frame.offsetWidth / page.clientWidth);
  };
  fit();
  onWindow('resize', fit);
  const fill = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    fill.disconnect();
    try {
      if (!canSwap) throw new Error('opened as a file');
      const next = new DOMParser().parseFromString(await getPage(nextUp.href), 'text/html');
      const main = next.querySelector('main'), intro = main.querySelector('.case-intro');
      main.replaceChildren(intro);
      [main, ...main.querySelectorAll('*')].forEach((el) => ['id', 'data-enter', 'data-wait'].forEach((name) => el.removeAttribute(name)));
      sheet.replaceChildren(document.adoptNode(next.querySelector('.nav')), document.adoptNode(main));
    } catch (e) { /* no connection, or opened as a plain file: its cover instead */
      const cover = new Image();
      cover.className = 'next-cover';
      cover.alt = '';
      cover.src = frame.dataset.cover;
      sheet.replaceChildren(cover);
    }
  }, { rootMargin: '1500px' });
  fill.observe(nextUp);
}

/* ---------- Case study covers that move ----------
   Each cover on the homepage has a short looping film on top of its picture. It is fetched
   once the page is done loading, plays only while you can see it, and never plays for
   visitors who asked their device for less motion or to save data: they keep the picture. */
if (!calm && !navigator.connection?.saveData) onceLoaded(() => $$('.card-cover[data-film]').forEach((cover) => {
  let film = null, seen = false;
  /* the films are all 10.2 seconds long, so the ones that start together stay together */
  const go = () => { if (seen && !document.hidden) film?.play().catch(() => {}); else film?.pause(); };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !film) {
      film = document.createElement('video');
      Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'auto', src: cover.dataset.film });
      film.setAttribute('playsinline', '');
      film.setAttribute('muted', '');
      film.setAttribute('aria-hidden', 'true');
      film.addEventListener('playing', () => film.classList.add('playing'), { once: true });
      cover.append(film);
    }
    seen = entry.intersectionRatio >= 0.4;
    go();
  }, { threshold: [0, 0.4] }).observe(cover);
  onDocument('visibilitychange', go);
}));
}

/* ---------- 14. Going from page to page without reloading ---------- */

/* When a browser opens a new page it shows its own arrow for a moment, whatever the page
   says, so the star cursor would flicker. On the website, a click on a link to another page
   therefore fetches that page and swaps it in. If that can't work (opened as a plain file,
   or no connection), the link simply opens the normal way. */
const canSwap = /^http/.test(location.protocol) && !window.claude;

/* a plain click on a link to one of the site's own pages? */
function linkToPage(e) {
  const link = e.target.closest?.('a[href]');
  if (!link || e.defaultPrevented || e.button || link.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  return isPage(link) ? link : null;
}
const isPage = (link) => link.protocol === location.protocol && link.host === location.host && link.pathname !== location.pathname && /\/([\w-]*|[\w-]+\.html)$/.test(link.pathname);

/* addresses without .html: /sketchbook, and just / for the homepage (vercel.json does the rest) */
function tidyLinks() {
  if (!canSwap) return;
  document.querySelectorAll('a[href*=".html"]').forEach((link) => {
    if (link.host === location.host) link.href = link.pathname.replace(/(index)?\.html$/, '') + link.hash;
  });
}

/* fetch a page as soon as the mouse is on its link, so the click feels instant */
const fetched = new Map();
function getPage(url) {
  const key = url.split('#')[0];
  if (!fetched.has(key)) {
    const page = fetch(key).then((answer) => { if (!answer.ok) throw new Error(answer.status); return answer.text(); });
    page.catch(() => fetched.delete(key));
    fetched.set(key, page);
  }
  return fetched.get(key);
}

let trip = 0, shownPath = location.pathname;
async function goTo(url, scroll = 0, back = false, grown = false) {
  const mine = ++trip;
  let next;
  try {
    next = new DOMParser().parseFromString(await getPage(url), 'text/html');
    if (!next.querySelector('main')) throw new Error('not a page');
  } catch (e) {
    if (mine === trip) location.href = url;
    return;
  }
  if (mine !== trip) return; /* something else was clicked in the meantime */
  const was = window.describePage();
  was.grown = grown; /* the next page is already on screen, so nothing needs to fade */
  window.leavePage();
  if (!back) {
    history.scrollRestoration = 'manual';
    history.replaceState({ y: scrollY }, '');
    history.pushState({ y: 0 }, '', url);
  }
  shownPath = location.pathname;
  document.title = next.title;
  /* the new page's description, official address and link preview (phones share the official address) */
  const about = 'meta[name="description"], link[rel="canonical"], meta[property^="og:"]';
  document.head.querySelectorAll(about).forEach((old) => old.remove());
  document.head.append(...[...next.head.querySelectorAll(about)].map((tag) => document.adoptNode(tag)));
  window.pageWas = was;
  window.loaderEnds = 0;
  document.documentElement.classList.add('skip-loader');
  document.querySelectorAll('.ghost').forEach((old) => old.remove());
  if (grown) next.querySelectorAll('.case-intro [data-enter]').forEach((el) => el.removeAttribute('data-enter'));
  else window.showLastPage(was);
  document.body.replaceWith(document.adoptNode(next.body));
  const target = location.hash && document.getElementById(location.hash.slice(1));
  scrollTo({ top: target && !back ? target.getBoundingClientRect().top - 90 : scroll, behavior: 'instant' });
  /* keyboards and screen readers start at the top of the new page */
  document.body.tabIndex = -1;
  document.body.style.outline = 'none';
  document.body.focus({ preventScroll: true });
  document.body.removeAttribute('tabindex');
  startPage();
  tidyLinks();
}

/* the next case study in the footer grows until it fills the screen, then the real page takes its place */
let growing = false;
async function growInto(link) {
  if (growing) return;
  growing = true;
  const sheet = link.querySelector('.next-sheet'), from = sheet.getBoundingClientRect(), wide = sheet.offsetWidth;
  const cover = document.createElement('div');
  cover.className = 'next-grow';
  cover.inert = true;
  cover.append(sheet.cloneNode(true));
  const copy = cover.firstElementChild;
  document.documentElement.append(cover);
  const small = from.width / wide, round = `${24 / small}px`;
  const grow = copy.animate([
    { transformOrigin: '0 0', transform: `translate(${from.left}px, ${from.top}px) scale(${small})`, borderRadius: `${round} ${round} 0 0` },
    { transformOrigin: '0 0', transform: 'none', borderRadius: '0' },
  ], { duration: 750, easing: 'cubic-bezier(.6, 0, .15, 1)' });
  try {
    await grow.finished;
    await goTo(link.href, 0, false, true);
    /* wait for the big picture, so nothing blinks */
    const picture = document.querySelector('.case-hero');
    await Promise.race([picture?.decode().catch(() => {}), new Promise((ok) => { setTimeout(ok, 1200); })]);
    await new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); });
  } finally {
    cover.remove();
    growing = false;
  }
}

startPage();
tidyLinks();
if (canSwap) {
  addEventListener('click', (e) => {
    const link = linkToPage(e);
    if (!link) return;
    e.preventDefault();
    if (link.matches('.next') && link.querySelector('.next-sheet main') && document.documentElement.classList.contains('anim')) growInto(link);
    else goTo(link.href);
  });
  const early = (e) => { const link = e.target.closest?.('a[href]'); if (link && isPage(link)) getPage(link.href); };
  document.addEventListener('pointerover', early, { passive: true });
  document.addEventListener('focusin', early);
  /* the browser's Back and Forward buttons */
  addEventListener('popstate', (e) => {
    if (location.pathname !== shownPath) goTo(location.href, e.state?.y || 0, true);
    else trip++;
  });
  /* remember how far down you were on each page */
  let resting;
  addEventListener('scroll', () => {
    clearTimeout(resting);
    resting = setTimeout(() => { if (location.pathname === shownPath) history.replaceState({ y: scrollY }, ''); }, 200);
  }, { passive: true });
  addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; });
}
