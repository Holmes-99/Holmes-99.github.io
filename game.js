// Shatha's portfolio. Everything that moves lives in here.
{
// With "reduce motion" on, nothing moves by itself, but what the visitor pushes,
// clicks or steers still answers them.
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// sprite sheet: one row of 16x24 pixel frames, facing right (drawn by tools/hero_sprite.py)
const SHEET = new Image();
SHEET.src = 'assets/hero.png';
const F = {idle: 0, blink: 1, walk1: 2, walk2: 3, walk3: 4, walk4: 5, jump: 6, fall: 7, cheer: 8, sit: 9, sleep: 10};
const NF = 12;
const cell = (el, name, w) => {
  el.style.backgroundSize = `${w * NF}px ${w * 1.5}px`;
  el.style.backgroundPosition = `${-F[name] * w}px 0`;
};

/* ---------- save file ---------- */
const KEY = 'shatha-save-v1';
let save = {ach: [], coins: [], seen: [], sound: false};
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

/* ---------- sound (off until you turn it on) ---------- */
let actx = null;
function tone(freq, dur, opts = {}) {
  if (!save.sound || !actx) return;
  const t = actx.currentTime + (opts.delay || 0);
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = opts.type || 'square';
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(opts.vol || 0.06, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
const sfx = {
  coin: () => { tone(988, 0.07); tone(1319, 0.25, {delay: 0.07}); },
  jump: () => tone(280, 0.18, {to: 640, vol: 0.05}),
  bump: () => tone(130, 0.12, {type: 'triangle', vol: 0.12}),
  ach: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, {delay: i * 0.08})),
  click: () => tone(660, 0.05, {vol: 0.04}),
  step: () => tone(90, 0.04, {type: 'triangle', vol: 0.05})
};
const soundBtn = $('#soundBtn');
function paintSound() {
  soundBtn.setAttribute('aria-pressed', save.sound);
  soundBtn.setAttribute('aria-label', save.sound ? 'Sound is on, turn it off' : 'Sound is off, turn it on');
  soundBtn.querySelector('use').setAttribute('href', save.sound ? '#i-snd' : '#i-mute');
}
soundBtn.addEventListener('click', () => {
  save.sound = !save.sound;
  if (save.sound && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { save.sound = false; } }
  if (actx && actx.state === 'suspended') actx.resume();
  persist(); paintSound(); sfx.click();
});
save.sound = false; // browsers block audio until a click, so every visit starts quiet
paintSound();

/* ---------- achievements ---------- */
const ACH = [
  {id: 'walk', name: 'First steps', hint: 'Walk around on the title screen'},
  {id: 'jump', name: 'Liftoff', hint: 'Jump on the title screen'},
  {id: 'block', name: 'Who\'s there?', hint: 'Hit the ? block from below'},
  {id: 'world', name: 'Pocket money', hint: 'Grab all five coins on the title screen'},
  {id: 'levels', name: 'Completionist', hint: 'Visit all six levels on the map'},
  {id: 'hidden', name: 'Treasure hunter', hint: 'Three coins are hidden further down the page'},
  {id: 'side', name: 'Side quester', hint: 'Check out the side quests'},
  {id: 'end', name: 'The end?', hint: 'Make it to the continue screen'},
  {id: 'konami', name: 'Old school', hint: 'A very famous code. Up, up...', secret: true}
];
const toasts = $('#toasts');
function toast(small, big) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = '<span class="ico"><svg width="28" height="28"><use href="#i-cup"/></svg></span><div><small></small><b></b></div>';
  t.querySelector('small').textContent = small;
  t.querySelector('b').textContent = big;
  toasts.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3200);
}
function unlock(id) {
  if (save.ach.includes(id)) return;
  save.ach.push(id); persist();
  const a = ACH.find(x => x.id === id);
  toast('Achievement unlocked', a.name);
  sfx.ach(); paintHud(); bumpEl($('#trophyBtn'));
  if (save.ach.length === ACH.length) setTimeout(() => { toast('100% complete', 'Thanks for playing all of it'); confetti(innerWidth / 2, innerHeight / 3); }, 900);
}
function bumpEl(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function paintHud() {
  $('#achCount').textContent = `${save.ach.length}/${ACH.length}`;
  $('#coinCount').textContent = save.coins.length;
}
function renderAch() {
  $('#achList').innerHTML = ACH.map(a => {
    const got = save.ach.includes(a.id);
    const name = got || !a.secret ? a.name : '???';
    return `<div class="ach${got ? ' got' : ''}"><span class="ico"><svg width="26" height="26"><use href="${got ? '#i-cup' : '#i-lock'}"/></svg></span><div><b>${name}</b><span>${a.hint}</span></div></div>`;
  }).join('');
  $('#achSum').textContent = `${save.ach.length} of ${ACH.length} unlocked · ${save.coins.length} of 8 coins`;
}
function addCoin(id) {
  if (save.coins.includes(id)) return false;
  save.coins.push(id); persist(); paintHud(); bumpEl($('#coinBtn')); sfx.coin();
  if (['w0', 'w1', 'w2', 'w3', 'w4'].every(c => save.coins.includes(c))) unlock('world');
  if (['h1', 'h2', 'h3'].every(c => save.coins.includes(c))) unlock('hidden');
  return true;
}
paintHud();

/* ---------- overlays ---------- */
let lastFocus = null;
function openOv(el) { lastFocus = document.activeElement; el.hidden = false; el.querySelector('.x').focus(); }
function closeOv(el) { el.hidden = true; if (lastFocus) lastFocus.focus(); }
$$('.overlay').forEach(ov => {
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) closeOv(ov); });
});
addEventListener('keydown', e => { if (e.key === 'Escape') $$('.overlay').forEach(o => { if (!o.hidden) closeOv(o); }); });
$('#menuBtn').addEventListener('click', () => openOv($('#menu')));
const openAch = () => { renderAch(); openOv($('#achPanel')); };
$('#trophyBtn').addEventListener('click', openAch);
$('#coinBtn').addEventListener('click', openAch);
$('#resetBtn').addEventListener('click', () => {
  save.ach = []; save.coins = []; save.seen = []; persist();
  paintHud(); renderAch(); world.reset(); map.refresh();
  $$('.hcoin').forEach(c => c.classList.remove('got'));
});

/* ---------- XP bar, zone name, nav highlight ---------- */
const zones = $$('[data-zone]');
const navLinks = $$('.hud-nav a');
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const p = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
  $('#xpbar').style.width = (p * 100).toFixed(1) + '%';
  let cur = zones[0];
  for (const z of zones) if (z.getBoundingClientRect().top <= innerHeight * 0.4) cur = z;
  $('#zone').textContent = cur.dataset.zone;
  $('#lv').textContent = 'Lv ' + (zones.indexOf(cur) + 1);
  navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
}
addEventListener('scroll', onScroll, {passive: true});
onScroll();

/* ---------- little effects ---------- */
const HEART = '<svg viewBox="0 0 5 4" width="15" height="12"><use href="#i-heart"/></svg>';
function hearts(x, y) {
  for (let i = 0; i < 3; i++) {
    const h = document.createElement('div');
    h.className = 'fly'; h.innerHTML = HEART; document.body.appendChild(h);
    const dx = (i - 1) * 18 + (Math.random() - 0.5) * 8;
    h.animate([
      {transform: `translate(${x - 7}px, ${y}px) scale(.6)`, opacity: 0},
      {transform: `translate(${x - 7 + dx * 0.5}px, ${y - 24}px) scale(1)`, opacity: 1, offset: 0.25},
      {transform: `translate(${x - 7 + dx}px, ${y - 64}px) scale(1)`, opacity: 0}
    ], {duration: 900 + i * 120, easing: 'steps(12)'}).onfinish = () => h.remove();
  }
}
function confetti(x, y) {
  if (REDUCED) return;
  const cols = ['#ff6f59', '#ffc94d', '#8db04f', '#4f8fa8', '#fff3dc'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.background = cols[i % cols.length];
    document.body.appendChild(c);
    const a = Math.random() * Math.PI * 2;
    const v = 120 + Math.random() * 260;
    const ex = x + Math.cos(a) * v;
    const ey = y + Math.sin(a) * v + 300;
    c.animate([
      {transform: `translate(${x}px, ${y}px)`},
      {transform: `translate(${(x + ex) / 2}px, ${y + Math.sin(a) * v * 0.6 - 120}px) rotate(180deg)`, offset: 0.4},
      {transform: `translate(${ex}px, ${ey}px) rotate(360deg)`, opacity: 0}
    ], {duration: 1400 + Math.random() * 600, easing: 'steps(24)'}).onfinish = () => c.remove();
  }
}
function flyCoin(fromRect) {
  const to = $('#coinBtn').getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'fly';
  f.innerHTML = '<svg width="26" height="26"><use href="#i-coin"/></svg>';
  document.body.appendChild(f);
  f.animate([
    {transform: `translate(${fromRect.left}px, ${fromRect.top}px) scale(1.2)`},
    {transform: `translate(${(fromRect.left + to.left) / 2}px, ${Math.min(fromRect.top, to.top) - 60}px) scale(1.4)`, offset: 0.5},
    {transform: `translate(${to.left + 6}px, ${to.top + 8}px) scale(.6)`}
  ], {duration: 700, easing: 'steps(14)'}).onfinish = () => f.remove();
}

/* ---------- my name, in pixels you can push around ---------- */
{
  const cv = $('#name');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, GAP = 6, dots = [], running = true, raf = 0;
  const mouse = {x: -1e4, y: -1e4};
  function build() {
    W = cv.parentElement.clientWidth;
    const fs = Math.min(128, W / 4.4);
    GAP = Math.max(4, Math.round(fs / 19));
    H = Math.round(fs * 1.95);
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d');
    o.fillStyle = '#fff';
    o.font = `600 ${fs}px "Pixelify Sans", ui-monospace, monospace`;
    o.fillText('Shatha', 4, fs * 0.84);
    o.fillText('Abualrob', 4, fs * 1.8);
    const data = o.getImageData(0, 0, W, H).data;
    const old = dots;
    dots = [];
    for (let y = 0; y < H; y += GAP) for (let x = 0; x < W; x += GAP) {
      if (data[((y + (GAP >> 1)) * W + x + (GAP >> 1)) * 4 + 3] > 120) {
        const p = old[dots.length];
        dots.push(p && !REDUCED ? {...p, hx: x, hy: y}
          : REDUCED ? {x, y, vx: 0, vy: 0, hx: x, hy: y}
          : {x: x + (Math.random() - 0.5) * 300, y: y + (Math.random() - 0.5) * 200, vx: 0, vy: 0, hx: x, hy: y});
      }
    }
  }
  function frame() {
    const R = GAP * 16;
    ctx.clearRect(0, 0, W, H);
    for (const p of dots) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < R && d > 0) { const f = (1 - d / R) * GAP; p.vx += dx / d * f; p.vy += dy / d * f; }
      p.vx += (p.hx - p.x) * 0.06; p.vy += (p.hy - p.y) * 0.06;
      p.vx *= 0.84; p.vy *= 0.84;
      p.x += p.vx; p.y += p.vy;
    }
    const s = GAP - 1;
    // dots that are home sit exactly on the grid, so the letters stay crisp
    const at = p => Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy) < 1 ? [p.hx, p.hy] : [Math.round(p.x), Math.round(p.y)];
    const sh = Math.max(3, Math.round(GAP * 0.7));
    ctx.fillStyle = '#140e0c';
    for (const p of dots) { const [x, y] = at(p); ctx.fillRect(x + sh, y + sh, s, s); }
    for (const p of dots) {
      const off = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy);
      const [x, y] = at(p);
      ctx.fillStyle = off < GAP ? '#fff3dc' : off < GAP * 5 ? '#ffc94d' : '#ff6f59';
      ctx.fillRect(x, y, s, s);
    }
    // Reduced motion: keep going only while the cursor is over the name or dots are still settling.
    const busy = !REDUCED || (mouse.x > -R && mouse.x < W + R && mouse.y > -R && mouse.y < H + R)
      || dots.some(p => Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy) > 0.3 || Math.abs(p.vx) + Math.abs(p.vy) > 0.05);
    raf = running && busy ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (REDUCED && running && !raf) raf = requestAnimationFrame(frame); };
  const setMouse = (x, y) => { const r = cv.getBoundingClientRect(); mouse.x = x - r.left; mouse.y = y - r.top; };
  addEventListener('pointermove', e => { setMouse(e.clientX, e.clientY); kick(); }, {passive: true});
  addEventListener('touchmove', e => { const t = e.touches[0]; setMouse(t.clientX, t.clientY); kick(); }, {passive: true});
  addEventListener('touchend', () => { mouse.x = mouse.y = -1e4; });
  cv.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (REDUCED && !raf) frame(); }, 150); });
  new IntersectionObserver(([e]) => {
    running = e.isIntersecting;
    if (running && !REDUCED) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
    if (!running && REDUCED) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(cv);
  build(); frame();
  if (document.fonts) document.fonts.ready.then(() => { build(); if (REDUCED && !raf) frame(); });
}

/* ---------- the title screen: a tiny platformer ---------- */
const world = (() => {
  const sec = $('#top');
  const cv = $('#world');
  const ctx = cv.getContext('2d');
  const bubble = $('#bubble');
  const bg = document.createElement('canvas');
  const bctx = bg.getContext('2d');
  let W = 0, H = 0, DPR = 1, P = 4, ph = 96, G = 0, B = 40, narrow = false;
  let plats = [], qb = null, coins = [], clouds = [], parts = [], twinkles = [];
  const me = {x: 0, y: 0, vx: 0, vy: 0, onGround: true, face: 1, squash: 0, anim: 0, mood: null, moodT: 0, target: null};
  const keys = {left: false, right: false, jump: false};
  let armed = false, visible = true, lastInput = performance.now(), jumpHeld = false, raf = 0, t0 = performance.now();
  let g = 2800, v0 = 900, speed = 300;
  let qbHits = 0, qbBump = 0, qbCoin = null;
  const LINES = ['Hi, I\'m Shatha!', 'The levels are down below', 'I also build robots', 'Five coins up here. Three more hidden', 'You found the block. Nice', 'Okay, press start already'];

  // seeded random so the hills look the same every visit
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function layout() {
    const r = sec.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    DPR = Math.min(2, devicePixelRatio || 1);
    cv.width = W * DPR; cv.height = H * DPR;
    bg.width = cv.width; bg.height = cv.height;
    narrow = W < 720;
    ph = narrow ? clamp(W * 0.17, 58, 76) : clamp(H * 0.13, 74, 108);
    P = Math.max(3, Math.round(ph / 22));
    G = H - Math.max(52, P * 14);
    G = Math.round(G / P) * P;
    B = Math.round(ph * 0.44 / P) * P;
    const J = narrow ? 2.6 : 2.9;
    g = ph * 30; v0 = Math.sqrt(2 * g * J * ph); speed = ph * 2.7;
    const h1 = narrow ? 1.25 : 1.5, h2 = narrow ? 2.15 : 2.45;
    const p1x = narrow ? W * 0.30 : W * 0.56, p2x = narrow ? W * 0.62 : W * 0.76;
    plats = [
      {x: Math.round(p1x), w: B * 3, top: Math.round((G - h1 * ph) / P) * P},
      {x: Math.round(p2x), w: B * 3, top: Math.round((G - h2 * ph) / P) * P}
    ];
    const p1 = plats[0], p2 = plats[1];
    qb = {x: p1.x + B, y: p1.top - Math.round(1.5 * ph / P) * P - B, w: B, h: B};
    const ids = ['w0', 'w1', 'w2', 'w3'];
    const spots = [
      [p1.x + B * 0.5, p1.top - ph * 0.55],
      [p2.x + B * 1.5, p2.top - ph * 0.55],
      [narrow ? W * 0.9 : W * 0.93, G - ph * 0.5],
      [(p1.x + p1.w + p2.x) / 2 + B * 0.4, p2.top - ph * 0.9]
    ];
    coins = ids.map((id, i) => ({id, x: spots[i][0], y: spots[i][1], got: save.coins.includes(id), ph: i * 1.3}));
    clouds = [0, 1, 2].map(i => ({x: W * (0.2 + i * 0.33), y: H * (0.1 + (i % 2) * 0.12), s: 0.6 + i * 0.25}));
    if (!me.x || me.x > W) { me.x = narrow ? W * 0.18 : Math.max(W * 0.58, 700); me.y = G; me.vy = 0; me.onGround = true; }
    if (me.y > G) me.y = G;
    paintBg();
    draw(performance.now());
  }

  function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.max(P, Math.round(w / P) * P), Math.max(P, Math.round(h / P) * P)); }
  const lerpCol = (a, b, t) => {
    const pa = a.match(/\w\w/g).map(h => parseInt(h, 16)), pb = b.match(/\w\w/g).map(h => parseInt(h, 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const SKY = [[0, '16324a'], [0.32, '2c5a72'], [0.55, '8f6e6e'], [0.74, 'e08b5a'], [1, 'ffcf86']];
  function skyAt(t) {
    for (let i = 1; i < SKY.length; i++) if (t <= SKY[i][0]) return lerpCol(SKY[i - 1][1], SKY[i][1], (t - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]));
    return '#' + SKY[SKY.length - 1][1];
  }

  function paintBg() {
    const c = bctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.imageSmoothingEnabled = false;
    seed = 7;
    // sky in bands, with a dither row where two bands meet
    const band = P * 4;
    const n = Math.ceil(G / band);
    for (let i = 0; i < n; i++) {
      const col = skyAt(i / (n - 1 || 1));
      c.fillStyle = col; c.fillRect(0, i * band, W, band);
      if (i > 0) {
        c.fillStyle = skyAt((i - 1) / (n - 1 || 1));
        for (let x = (i % 2) * P; x < W; x += P * 2) c.fillRect(x, i * band, P, P);
      }
    }
    // stars in the dark part
    twinkles = [];
    for (let i = 0; i < W * H / 7000; i++) {
      const x = Math.floor(rnd() * W / P) * P, y = Math.floor(rnd() * G * 0.4 / P) * P;
      c.fillStyle = `rgba(255,243,220,${0.35 + rnd() * 0.5})`; c.fillRect(x, y, P, P);
      if (i % 9 === 0) twinkles.push({x, y, p: rnd() * 6});
    }
    // the sun going down behind the hills, with retro stripes
    const sx = narrow ? W * 0.86 : W * 0.93, sy = G - H * (narrow ? 0.34 : 0.33), sr = ph * (narrow ? 0.6 : 0.8);
    for (let y = -sr; y <= sr; y += P) {
      const half = Math.sqrt(Math.max(0, sr * sr - y * y));
      const k = (y + sr) / (2 * sr);
      if (k > 0.55 && Math.floor((y + sr) / P) % (k > 0.8 ? 2 : 3) === 0) continue;
      px(c, sx - half, sy + y, half * 2, P, lerpCol('fff0b0', 'ff8f5a', k));
    }
    // far hills
    const far = x => G - H * 0.2 - (Math.sin(x * 0.0042) * 0.5 + Math.sin(x * 0.011 + 1) * 0.3 + 0.9) * H * 0.07;
    for (let x = 0; x < W; x += P) px(c, x, far(x), P, G - far(x), '#a8625c');
    // middle hills, terraced like the ones around Ramallah
    const mid = x => G - H * 0.1 - (Math.sin(x * 0.006 + 2) * 0.6 + Math.sin(x * 0.017) * 0.25 + 0.8) * H * 0.06;
    for (let x = 0; x < W; x += P) {
      const top = mid(x);
      px(c, x, top, P, G - top, '#6f6a45');
      for (let y = Math.ceil(top / (P * 5)) * P * 5 + P * 2; y < G; y += P * 5) px(c, x, y, P, P, '#5d5838');
    }
    // houses with water tanks on the roofs
    const towns = narrow ? [[0.5, 0.98]] : [[0.5, 0.72], [0.86, 1.0]];
    for (const [a, b] of towns) {
      let x = W * a;
      while (x < W * b) {
        const w = P * (6 + Math.floor(rnd() * 5)), h = P * (5 + Math.floor(rnd() * 4));
        const base = mid(x + w / 2) + P * 3;
        px(c, x, base - h, w, h, '#f1dcb6');
        px(c, x + w - P * 2, base - h, P * 2, h, '#d6bb8f');
        for (let wx = x + P * 1; wx < x + w - P * 3; wx += P * 3) for (let wy = base - h + P * 2; wy < base - P; wy += P * 3) px(c, wx, wy, P, P, rnd() < 0.45 ? '#ffcf6e' : '#7a6150');
        if (rnd() < 0.6) { px(c, x + P, base - h - P * 2, P * 2, P * 2, '#2a2420'); }
        if (rnd() < 0.3) { px(c, x + w - P * 3, base - h - P * 3, P, P * 3, '#4a3a2c'); }
        x += w + P * (1 + Math.floor(rnd() * 4));
      }
    }
    // near ridge
    const near = x => G - H * 0.035 - (Math.sin(x * 0.009 + 4) * 0.5 + 0.6) * H * 0.03;
    for (let x = 0; x < W; x += P) px(c, x, near(x), P, G - near(x), '#4f6a34');
    // olive trees
    const trees = narrow ? [0.06, 0.48, 0.92] : [0.04, 0.24, 0.42, 0.68, 0.96];
    for (const tx of trees) olive(c, W * tx, G, P);
    // ground: grass on top, soil underneath
    px(c, 0, G, W, H - G, '#8a5a3b');
    for (let y = G + P * 4; y < H; y += P * 3) for (let x = ((y / P) % 2) * P * 3; x < W; x += P * 7) if (rnd() < 0.5) px(c, x, y, P * (rnd() < 0.3 ? 2 : 1), P, rnd() < 0.2 ? '#a7795a' : '#734a30');
    px(c, 0, G, W, P * 2, '#7fb24f');
    px(c, 0, G, W, P, '#a6d65e');
    for (let x = 0; x < W; x += P * 3) if (rnd() < 0.4) px(c, x, G - P, P, P, '#a6d65e');
    for (let x = P * 5; x < W; x += P * 23) { px(c, x, G - P, P, P, rnd() < 0.5 ? '#ff6f59' : '#fff3dc'); }
  }
  function olive(c, x, base, P) {
    px(c, x - P, base - P * 7, P * 2, P * 7, '#5a4030');
    px(c, x + P, base - P * 5, P, P * 2, '#5a4030');
    const blobs = [[-5, -13, 6, 4], [0, -15, 6, 4], [-3, -11, 9, 4], [-6, -10, 4, 3], [3, -11, 4, 3]];
    for (const [bx, by, bw, bh] of blobs) px(c, x + bx * P, base + by * P, bw * P, bh * P, '#5f7c3c');
    for (const [bx, by] of [[-4, -13], [1, -14], [3, -11], [-2, -10], [-5, -11]]) px(c, x + bx * P, base + by * P, P, P, '#a9b98a');
  }

  const COIN = ['..####..', '.#gggg#.', '#gwgggo#', '#gwggoo#', '#gwggoo#', '#gggggo#', '.#gooo#.', '..####..'];
  const QMARK = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'];
  const CC = {'#': '#140e0c', g: '#ffc94d', w: '#fff1b8', o: '#e09a1f'};
  function drawCoin(cx, cy, size, spin) {
    const u = size / 8;
    const sx = Math.max(0.25, Math.abs(Math.cos(spin)));
    for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) {
      const ch = COIN[r][q]; if (ch === '.') continue;
      ctx.fillStyle = CC[ch];
      ctx.fillRect(Math.round(cx + (q - 4) * u * sx), Math.round(cy + (r - 4) * u), Math.ceil(u * sx), Math.ceil(u));
    }
  }
  function drawBlock(b, dy, gold) {
    const x = b.x, y = b.y + dy;
    ctx.fillStyle = '#140e0c'; ctx.fillRect(x, y, b.w, b.h);
    ctx.fillStyle = gold ? '#ffc94d' : '#e8d2a6'; ctx.fillRect(x + P, y + P, b.w - P * 2, b.h - P * 2);
    ctx.fillStyle = gold ? '#e09a1f' : '#c4a676'; ctx.fillRect(x + P, y + b.h - P * 2, b.w - P * 2, P); ctx.fillRect(x + b.w - P * 2, y + P, P, b.h - P * 2);
    if (gold) {
      const u = Math.max(1, Math.floor((b.w - P * 4) / 7));
      const ox = x + (b.w - u * 5) / 2, oy = y + (b.h - u * 7) / 2;
      ctx.fillStyle = '#140e0c';
      for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (QMARK[r][q] === '#') ctx.fillRect(Math.round(ox + q * u), Math.round(oy + r * u), u, u);
    } else {
      ctx.fillStyle = '#b89a6c';
      ctx.fillRect(x + P, y + b.h / 2, b.w - P * 2, P / 2 > 1 ? P / 2 : 1);
    }
  }
  function drawCloud(cl) {
    const u = P * cl.s * 1.4;
    const parts = [[0, 1, 9, 2], [2, 0, 4, 1], [6, 0.5, 3, 1], [-1, 2, 11, 1]];
    for (const [a, b, w, h] of parts) { ctx.fillStyle = b === 2 && a === -1 ? '#f3b98f' : '#ffe1c2'; ctx.fillRect(Math.round(cl.x + a * u), Math.round(cl.y + b * u), Math.round(w * u), Math.round(h * u)); }
  }

  function frameName(now) {
    if (me.mood && now < me.moodT) return me.mood;
    me.mood = null;
    if (!me.onGround) return me.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(me.vx) > 10) return 'walk' + (Math.floor(me.anim * 9) % 4 + 1);
    const idle = now - lastInput;
    if (idle > 26000) return 'sleep';
    if (idle > 15000) return 'sit';
    return (now % 3600) < 160 ? 'blink' : 'idle';
  }

  function draw(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, 0, 0, W, H);
    const t = (now - t0) / 1000;
    if (!REDUCED) for (const s of twinkles) if (Math.sin(t * 2 + s.p) > 0.6) { ctx.fillStyle = '#fff3dc'; ctx.fillRect(s.x - P, s.y, P * 3, P); ctx.fillRect(s.x, s.y - P, P, P * 3); }
    for (const cl of clouds) drawCloud(cl);
    for (const p of plats) for (let i = 0; i < 3; i++) drawBlock({x: p.x + i * B, y: p.top, w: B, h: B}, 0, false);
    drawBlock(qb, -qbBump, true);
    const cs = Math.round(ph * 0.3 / 8) * 8 || 16;
    for (const c of coins) if (!c.got) drawCoin(c.x, c.y + (REDUCED ? 0 : Math.sin(t * 3 + c.ph) * P), cs, REDUCED ? 0 : t * 3 + c.ph);
    if (qbCoin) drawCoin(qbCoin.x, qbCoin.y, cs, t * 12);
    for (const p of parts) { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), P, P); }
    // her
    if (SHEET.complete && SHEET.naturalWidth) {
      const name = frameName(now);
      const i = F[name];
      const dh = 24 * P, dw = 16 * P;
      const sqx = 1 + me.squash * 0.12, sqy = 1 - me.squash * 0.12;
      ctx.save();
      ctx.translate(Math.round(me.x), Math.round(me.y));
      ctx.scale((me.face < 0 ? -1 : 1) * sqx, sqy);
      ctx.drawImage(SHEET, i * 16, 0, 16, 24, -dw / 2, -dh + P, dw, dh);
      ctx.restore();
      if (name === 'sleep' && !REDUCED) { ctx.fillStyle = '#fff3dc'; const z = Math.floor(t * 2) % 3; for (let k = 0; k <= z; k++) ctx.fillRect(me.x + ph * 0.3 + k * P * 3, me.y - ph * 0.7 - k * P * 3, P * 2, P); }
    }
    // the bubble follows her
    if (bubble.classList.contains('on')) {
      const bx = clamp(me.x, 90, W - 90);
      bubble.style.left = bx + 'px'; bubble.style.top = (me.y - ph * 1.1) + 'px';
    }
  }

  let bubbleT = 0;
  function say(text, ms = 2400) {
    bubble.textContent = text;
    bubble.classList.add('on');
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => bubble.classList.remove('on'), ms);
  }
  function burst(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) parts.push({x, y, vx: (Math.random() - 0.5) * ph * 6, vy: -Math.random() * ph * 7, life: 0.6, c: col});
  }
  function mood(name, ms) { me.mood = name; me.moodT = performance.now() + ms; }

  function step(dt, now) {
    // who is driving: the player, or her own little brain
    let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) { me.target = null; lastInput = now; }
    else if (me.target !== null) {
      const d = me.target - me.x;
      if (Math.abs(d) < ph * 0.15) me.target = null; else dir = Math.sign(d);
    } else if (!REDUCED && now - lastInput > 7000 && now - lastInput < 14000 && Math.random() < dt * 0.4 && me.onGround) {
      me.target = clamp(me.x + (Math.random() - 0.5) * W * 0.5, W * 0.06, W * 0.94);
    }
    const want = dir * speed;
    me.vx += (want - me.vx) * Math.min(1, dt * (me.onGround ? 14 : 6));
    if (dir) me.face = dir;
    if (keys.jump && !jumpHeld && me.onGround) {
      me.vy = -v0; me.onGround = false; jumpHeld = true; sfx.jump(); unlock('jump');
    }
    if (!keys.jump) jumpHeld = false;
    // a short hop if you let go early
    const grav = me.vy < 0 && !keys.jump && armed ? g * 2.2 : g;
    me.vy += grav * dt;
    const oldY = me.y;
    me.x = clamp(me.x + me.vx * dt, ph * 0.25, W - ph * 0.25);
    me.y += me.vy * dt;
    me.anim += dt * (Math.abs(me.vx) / speed);
    const half = ph * 0.2;
    const head = ph * 0.92;
    // ? block from below
    if (me.vy < 0 && me.x + half > qb.x && me.x - half < qb.x + qb.w) {
      const bottom = qb.y + qb.h;
      if (oldY - head >= bottom - 2 && me.y - head < bottom) {
        me.y = bottom + head; me.vy = 60;
        hitBlock();
      }
    }
    // landing on things
    me.onGround = false;
    const surfaces = plats.map(p => ({l: p.x, r: p.x + p.w, top: p.top})).concat([{l: qb.x, r: qb.x + qb.w, top: qb.y}]);
    if (me.vy >= 0) {
      for (const s of surfaces) {
        if (me.x + half > s.l && me.x - half < s.r && oldY <= s.top + 1 && me.y >= s.top) { land(s.top); break; }
      }
    }
    if (me.y >= G) land(G);
    // coins
    for (const c of coins) {
      if (c.got) continue;
      if (Math.abs(c.x - me.x) < ph * 0.42 && Math.abs(c.y - (me.y - ph * 0.5)) < ph * 0.6) {
        c.got = true; burst(c.x, c.y, '#ffc94d', 12); addCoin(c.id);
        const r = cv.getBoundingClientRect();
        flyCoin({left: r.left + c.x - 13, top: r.top + c.y - 13});
      }
    }
    if (qbCoin) {
      qbCoin.vy += g * dt; qbCoin.y += qbCoin.vy * dt;
      if (qbCoin.vy > 0 && qbCoin.y > qb.y - ph * 0.3) {
        burst(qbCoin.x, qbCoin.y, '#ffc94d', 10);
        const r = cv.getBoundingClientRect();
        flyCoin({left: r.left + qbCoin.x - 13, top: r.top + qbCoin.y - 13});
        addCoin('w4'); qbCoin = null;
      }
    }
    if (qbBump > 0) qbBump = Math.max(0, qbBump - dt * ph * 2);
    me.squash = Math.max(0, me.squash - dt * 4);
    for (const p of parts) { p.vy += g * 0.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    parts = parts.filter(p => p.life > 0);
    if (!REDUCED) for (const cl of clouds) { cl.x += dt * 6 * cl.s; if (cl.x > W + 60) cl.x = -P * 20; }
  }
  function land(y) {
    if (!me.onGround && me.vy > ph * 4) { me.squash = 1; if (me.vy > ph * 8) burst(me.x, y, '#a6d65e', 6); }
    me.y = y; me.vy = 0; me.onGround = true;
  }
  function hitBlock() {
    qbBump = P * 3; sfx.bump(); unlock('block');
    if (!save.coins.includes('w4') && !qbCoin) qbCoin = {x: qb.x + qb.w / 2, y: qb.y - P, vy: -v0 * 0.7};
    say(LINES[qbHits % LINES.length]);
    qbHits++;
    mood('cheer', 700);
  }

  function loop(now) {
    const dt = Math.min(0.033, (now - (loop.t || now)) / 1000);
    loop.t = now;
    step(dt, now); draw(now);
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  function start() { if (!raf) { loop.t = 0; raf = requestAnimationFrame(loop); } }

  // input
  const heroOnScreen = () => { const r = sec.getBoundingClientRect(); return r.bottom > innerHeight * 0.35 && r.top < innerHeight * 0.5; };
  const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
  addEventListener('keydown', e => {
    if (typing(e) || e.metaKey || e.ctrlKey || e.altKey || !heroOnScreen() || !$('#menu').hidden || !$('#achPanel').hidden) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; armed = true; unlock('walk'); lastInput = performance.now(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; armed = true; unlock('walk'); lastInput = performance.now(); }
    else if ((k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') && armed) { keys.jump = true; lastInput = performance.now(); e.preventDefault(); }
  });
  addEventListener('keyup', e => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') keys.jump = false;
  });
  addEventListener('blur', () => { keys.left = keys.right = keys.jump = false; });
  $$('.pad button').forEach(b => {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); keys[k] = true; b.classList.add('on'); armed = true; lastInput = performance.now(); if (k !== 'jump') unlock('walk'); };
    const off = () => { keys[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
  // click her to say hi, click the ground to send her there
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    lastInput = performance.now();
    if (Math.abs(x - me.x) < ph * 0.4 && y < me.y && y > me.y - ph) {
      hearts(e.clientX, e.clientY - 10);
      mood(['cheer', 'jump', 'blink'][Math.floor(Math.random() * 3)], 1200);
      if (Math.random() < 0.5) say(['Hi!', 'Hehe', 'That tickles', 'Hello there'][Math.floor(Math.random() * 4)], 1400);
      return;
    }
    me.target = clamp(x, ph * 0.3, W - ph * 0.3);
    armed = true; unlock('walk');
  });

  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }, {threshold: 0}).observe(sec);
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  SHEET.addEventListener('load', () => draw(performance.now()));
  if (document.fonts) document.fonts.ready.then(layout);
  layout();
  start();
  setTimeout(() => { if (performance.now() - lastInput > 1500 && heroOnScreen()) say('Hi! Want to play?', 2600); }, 1800);

  return {
    reset() { for (const c of coins) c.got = false; qbHits = 0; },
    cheer() { mood('cheer', 1600); say('You remembered the code!', 2400); }
  };
})();

/* ---------- level select ---------- */
const LEVELS = [
  {
    id: 'brainrot', name: 'Grow a Brainrot', badge: 'Live on Roblox', img: 'assets/world.jpg',
    alt: 'Grow a Brainrot world seen from above, with potion plots, shops and the Colosseum', pos: [12, 70], mark: 'arena',
    pitch: 'Brew wild potions, build silly creatures from mixed-up body parts, and battle them in the Colosseum.',
    loop: ['Brew', 'Grow', 'Battle', 'Trade'],
    notes: ['Potions grow creatures, and every creature is put together from mixed-up body parts', 'Battles happen in the Colosseum, with betting and trading between players'],
    tags: 'Roblox Studio · Luau',
    links: [['Play on Roblox', 'https://www.roblox.com/games/109448329924596'], ['Source', 'https://github.com/Holmes-99/GrowABrainrot']]
  },
  {
    id: 'astro', name: 'Junior Astronaut', badge: 'Play in browser', img: 'assets/junior-astronaut.jpg',
    alt: 'Junior Astronaut title screen', pos: [30, 36], mark: 'rocket',
    pitch: 'A 3D game that trains kids aged 7 to 12 to think like astronauts, using real NASA data.',
    notes: ['Made for kids aged 7 to 12', 'Built on real NASA data', 'Plays in English and Arabic', 'Made with my team SHEclipse for NASA Space Apps 2026'],
    tags: 'Three.js · Team project',
    links: [['Play', 'https://junior-astronaut-sheclipse.netlify.app/junior-astronaut/'], ['Source', 'https://github.com/Holmes-99/lunar-night-shift']]
  },
  {
    id: 'frog', name: 'Frog Hop: Fly Hunt', badge: 'On itch.io', img: 'assets/frog-hop.gif',
    alt: 'Frog Hop: Fly Hunt gameplay in a swamp level', pos: [47, 68], mark: 'pond',
    pitch: 'A 2D pixel art platformer about a frog hunting flies in a swamp. I made it on my own, start to finish.',
    loop: ['Hop', 'Dodge the water', 'Catch flies'],
    notes: ['Solo project, from importing the sprites to the WebGL build', 'A full game feel pass: camera shake, particle bursts, music and sound'],
    tags: 'Unity 6 · C# · Solo',
    links: [['Play on itch.io', 'https://holmes-99.itch.io/frog-hop-fly-hunt'], ['Source', 'https://github.com/Holmes-99/FrogHopFlyHunt']]
  },
  {
    id: 'kaff', name: 'Kaff', badge: 'Free, in browser', img: 'assets/kaff-signer.jpg',
    alt: 'Kaff\'s 3D signer in a pink shirt waving hello', pos: [63, 30], mark: 'heart',
    pitch: 'A free site for learning American Sign Language one sign at a time, with a 3D signer you control.',
    loop: ['Watch a sign', 'Turn it, slow it down', 'Sign along'],
    notes: ['You can turn the signer around and slow a sign down to see every hand shape', 'There\'s a mode where you sign along to songs'],
    tags: 'TypeScript · 3D',
    links: [['Try it', 'https://kaff-asl.netlify.app'], ['Source', 'https://github.com/Holmes-99/kaff']]
  },
  {
    id: 'quiz', name: 'Multiplayer quiz', badge: 'Source on GitHub', illus: 'quiz',
    alt: 'Pixel illustration of a quiz round with four answers and four players', pos: [79, 64], mark: 'tiles',
    pitch: 'A quiz game for 2 to 4 players. I wrote the networking myself, on raw TCP and UDP sockets.',
    loop: ['Join', 'Answer', 'Score'],
    notes: ['2 to 4 players in the same game', 'Networking written on raw TCP and UDP sockets in Python'],
    tags: 'Python · Networking',
    links: [['Source', 'https://github.com/Holmes-99/multiplayer-quiz-game-python']]
  },
  {
    id: 'flappy', name: 'Flappy Bird remake', badge: 'Source on GitHub', illus: 'flappy',
    alt: 'Pixel illustration of a little bird flying between green pipes', pos: [89, 28], mark: 'pipes',
    pitch: 'My first finished game, a Flappy Bird remake in Unity 2D. Everyone has to start somewhere.',
    loop: ['Flap', 'Dodge pipes', 'Score'],
    notes: ['The first game I took all the way to done'],
    tags: 'Unity 2D · C#',
    links: [['Source', 'https://github.com/Holmes-99/flappy-bird-unity']]
  }
];

const map = (() => {
  const box = $('#map');
  const cv = $('#mapCanvas');
  const c = cv.getContext('2d');
  const card = $('#lvl');
  const girl = $('#mapGirl');
  let cur = 0, gx = LEVELS[0].pos[0], gy = LEVELS[0].pos[1], walking = null, loopTimer = 0, illusRaf = 0;

  // nodes
  LEVELS.forEach((L, i) => {
    const b = document.createElement('button');
    b.className = 'node';
    b.style.left = L.pos[0] + '%'; b.style.top = L.pos[1] + '%';
    b.innerHTML = `1-${i + 1}<span class="nm"></span>`;
    b.querySelector('.nm').textContent = L.name;
    b.setAttribute('aria-label', `Level 1-${i + 1}, ${L.name}`);
    b.addEventListener('click', () => {
      go(i);
      if (innerWidth < 960) setTimeout(() => card.scrollIntoView({behavior: REDUCED ? 'auto' : 'smooth', block: 'start'}), 650);
    });
    box.appendChild(b);
  });
  const nodes = $$('.node');

  function drawMap() {
    const w = 96;
    const h = Math.round(w * box.clientHeight / box.clientWidth) || 66;
    cv.width = w; cv.height = h;
    let s = 3;
    const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const dot = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };
    c.fillStyle = '#7fb24f'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < w * h / 6; i++) dot(r() * w, r() * h, r() < 0.5 ? '#74a646' : '#8cc05a');
    // a lake and the sea edge
    const lake = (cx, cy, rx, ry) => {
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (d <= 1) dot(cx + x, cy + y, d > 0.7 ? '#9fd0e0' : '#4f9fc0');
      }
    };
    lake(w * 0.1, h * 0.17, 8, 5);
    lake(w * 0.55, h * 0.95, 14, 5);
    // the path between levels
    const pts = LEVELS.map(L => [L.pos[0] / 100 * w, L.pos[1] / 100 * h]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1));
      for (let k = 0; k <= n; k++) {
        const x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n;
        c.fillStyle = '#c9a46b'; c.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        c.fillStyle = '#e6c48a'; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      }
    }
    // olive trees, kept off the path
    const nearPath = (x, y) => pts.some(([px, py], i) => {
      if (Math.hypot(px - x, py - y) < 7) return true;
      const nx = pts[i + 1]; if (!nx) return false;
      const dx = nx[0] - px, dy = nx[1] - py, len = dx * dx + dy * dy;
      const t = clamp(((x - px) * dx + (y - py) * dy) / len, 0, 1);
      return Math.hypot(px + dx * t - x, py + dy * t - y) < 4;
    });
    for (let i = 0; i < 70; i++) {
      const x = Math.round(r() * (w - 4)) + 2, y = Math.round(r() * (h - 6)) + 4;
      if (nearPath(x, y)) continue;
      const pix = c.getImageData(x, y, 1, 1).data;
      if (pix[2] > 150) continue;
      c.fillStyle = '#5a4030'; c.fillRect(x, y, 1, 2);
      c.fillStyle = '#4f6a34'; c.fillRect(x - 1, y - 2, 3, 2);
      dot(x, y - 3, '#5f7c3c'); dot(x - 1, y - 2, '#a9b98a');
    }
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; if (!nearPath(x, y)) dot(x, y, r() < 0.5 ? '#ff6f59' : '#fff3dc'); }
    // a little landmark beside each level
    LEVELS.forEach(L => {
      const x = Math.round(L.pos[0] / 100 * w) + 5, y = Math.round(L.pos[1] / 100 * h) - 9;
      const R = (dx, dy, ww, hh, col) => { c.fillStyle = col; c.fillRect(x + dx, y + dy, ww, hh); };
      if (L.mark === 'arena') { R(0, 0, 8, 5, '#140e0c'); R(1, 1, 6, 3, '#e8d2a6'); R(2, 2, 4, 1, '#c9a46b'); R(9, 1, 2, 3, '#ff6f59'); R(9, 0, 2, 1, '#8db04f'); }
      if (L.mark === 'rocket') { R(2, -2, 2, 1, '#ff6f59'); R(1, -1, 4, 6, '#fff3dc'); R(2, 1, 2, 1, '#4f8fa8'); R(0, 4, 1, 2, '#ff6f59'); R(5, 4, 1, 2, '#ff6f59'); R(2, 5, 2, 2, '#ffc94d'); }
      if (L.mark === 'pond') { R(0, 1, 9, 4, '#4f9fc0'); R(1, 0, 7, 1, '#4f9fc0'); R(2, 2, 3, 1, '#5f7c3c'); R(6, 2, 1, 1, '#140e0c'); }
      if (L.mark === 'heart') { R(0, 0, 9, 6, '#140e0c'); R(1, 1, 7, 4, '#f7a8c4'); R(2, 2, 2, 1, '#ff6f59'); R(5, 2, 2, 1, '#ff6f59'); R(3, 3, 3, 1, '#ff6f59'); R(4, 6, 1, 3, '#5a4030'); }
      if (L.mark === 'tiles') { R(0, 0, 3, 2, '#ff6f59'); R(4, 0, 3, 2, '#ffc94d'); R(0, 3, 3, 2, '#8db04f'); R(4, 3, 3, 2, '#4f8fa8'); }
      if (L.mark === 'pipes') { R(0, -2, 4, 9, '#2e6b25'); R(1, -2, 2, 9, '#5bbf4a'); R(-1, 2, 6, 1, '#2e6b25'); R(7, 1, 2, 2, '#ffd23f'); }
    });
  }

  function placeGirl(name) {
    girl.style.left = gx + '%'; girl.style.top = gy + '%';
    cell(girl, name, 32);
  }

  function go(i, instant) {
    if (i === cur && card.innerHTML && !instant) { renderCard(i); return; }
    const from = cur;
    cur = (i + LEVELS.length) % LEVELS.length;
    nodes.forEach((n, k) => n.classList.toggle('sel', k === cur));
    renderCard(cur);
    sfx.click();
    if (instant) { [gx, gy] = LEVELS[cur].pos; placeGirl('idle'); return; }
    // walk along the path, one stop at a time
    const stops = [];
    const dir = cur > from ? 1 : -1;
    for (let k = from + dir; dir > 0 ? k <= cur : k >= cur; k += dir) stops.push(LEVELS[k].pos);
    if (!stops.length) stops.push(LEVELS[cur].pos);
    cancelAnimationFrame(walking);
    let last = 0, an = 0;
    const tick = now => {
      const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0; last = now; an += dt;
      const [tx, ty] = stops[0];
      const dx = tx - gx, dy = ty - gy, d = Math.hypot(dx, dy);
      const sp = 55 * dt;
      if (d <= sp) { gx = tx; gy = ty; stops.shift(); } else { gx += dx / d * sp; gy += dy / d * sp; }
      girl.classList.toggle('flip', dx < -0.01);
      placeGirl('walk' + (Math.floor(an * 10) % 4 + 1));
      if (stops.length) walking = requestAnimationFrame(tick);
      else { girl.classList.remove('flip'); placeGirl('cheer'); setTimeout(() => placeGirl('idle'), 700); }
    };
    walking = requestAnimationFrame(tick);
  }

  function esc(s) { return s.replace(/[&<>"']/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;'}[ch])); }
  function renderCard(i) {
    const L = LEVELS[i];
    if (!save.seen.includes(L.id)) { save.seen.push(L.id); persist(); }
    refresh();
    const shot = L.img
      ? `<img src="${L.img}" alt="${esc(L.alt)}">`
      : `<canvas width="160" height="100" role="img" aria-label="${esc(L.alt)}"></canvas><span class="illus">Illustration</span>`;
    const loop = L.loop ? `<h4>Core loop</h4><div class="loop">${L.loop.map((s, k) => `<span>${esc(s)}</span>${k < L.loop.length - 1 ? '<i>›</i>' : '<i>↺</i>'}`).join('')}</div>` : '';
    card.innerHTML = `
      <div class="lvl-top"><span>World 1-${i + 1}</span><span class="lvl-nav"><button data-d="-1" aria-label="Previous level">◀</button><button data-d="1" aria-label="Next level">▶</button></span></div>
      <div class="shot">${shot}</div>
      <div class="lvl-body">
        <div style="margin-bottom:10px"><span class="badge">${esc(L.badge)}</span></div>
        <h3>${esc(L.name)}</h3>
        <p class="pitch">${esc(L.pitch)}</p>
        ${loop}
        <h4>What's in it</h4>
        <ul class="notes">${L.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
        <p class="tags">${esc(L.tags)}</p>
        <div class="lvl-actions">${L.links.map(([t, u], k) => `<a class="pbtn sm${k ? ' alt' : ''}" href="${u}" target="_blank" rel="noopener">${k ? '' : '<svg><use href="#i-play"/></svg>'}${esc(t)}</a>`).join('')}</div>
      </div>`;
    card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    card.querySelectorAll('.lvl-nav button').forEach(b => b.addEventListener('click', () => go(cur + Number(b.dataset.d))));
    // light up the loop one step at a time
    clearInterval(loopTimer);
    const chips = card.querySelectorAll('.loop span');
    if (chips.length && !REDUCED) { let k = 0; chips[0].classList.add('on'); loopTimer = setInterval(() => { chips.forEach(ch => ch.classList.remove('on')); k = (k + 1) % chips.length; chips[k].classList.add('on'); }, 900); }
    cancelAnimationFrame(illusRaf);
    if (L.illus) illus(card.querySelector('canvas'), L.illus);
  }

  function refresh() {
    nodes.forEach((n, k) => n.classList.toggle('seen', save.seen.includes(LEVELS[k].id)));
    $('#seenCount').textContent = `${save.seen.length} of 6 visited`;
    if (save.seen.length >= LEVELS.length) unlock('levels');
  }

  // pixel illustrations for the two games without screenshots
  function illus(cvs, kind) {
    const x = cvs.getContext('2d');
    const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); };
    const BIRD = ['..####..', '.#wwg#w#', '#gggg#w#', '#gggggoo', '#wwwgggo', '.#wwgg#.', '..####..'];
    const BC = {'#': '#140e0c', g: '#ffd23f', w: '#fff3dc', o: '#ff6f59'};
    const t0 = performance.now();
    const paint = now => {
      const t = (now - t0) / 1000;
      if (kind === 'flappy') {
        R(0, 0, 160, 100, '#7ccbe8');
        R(20, 18, 24, 6, '#e9f7fb'); R(24, 14, 12, 4, '#e9f7fb'); R(110, 26, 30, 6, '#e9f7fb'); R(116, 22, 14, 4, '#e9f7fb');
        R(0, 70, 160, 10, '#8fcf6a');
        for (let k = 0; k < 3; k++) {
          const px = ((k * 62 - t * 30) % 186 + 186) % 186 - 26;
          const gap = 30 + ((k * 23) % 3) * 8;
          R(px, 0, 18, gap, '#2e6b25'); R(px + 2, 0, 14, gap - 2, '#5bbf4a'); R(px - 2, gap - 6, 22, 6, '#2e6b25'); R(px, gap - 5, 18, 4, '#7dd86a');
          R(px, gap + 34, 18, 70, '#2e6b25'); R(px + 2, gap + 36, 14, 70, '#5bbf4a'); R(px - 2, gap + 34, 22, 6, '#2e6b25'); R(px, gap + 35, 18, 4, '#7dd86a');
        }
        R(0, 80, 160, 20, '#d9c07a'); R(0, 80, 160, 3, '#8db04f');
        for (let k = 0; k < 160; k += 8) R((k - t * 30 % 8 + 160) % 160, 86, 4, 2, '#c4a660');
        const by = 44 + Math.sin(t * 4) * 8, flap = Math.floor(t * 8) % 2;
        BIRD.forEach((row, r) => [...row].forEach((ch, q) => { if (ch !== '.') R(46 + q * 2, by + r * 2, 2, 2, BC[ch]); }));
        if (flap) R(46, by + 6, 6, 2, '#e0a91f');
      } else {
        R(0, 0, 160, 100, '#1f4f5c');
        for (let k = 0; k < 160; k += 10) R(k, 0, 5, 100, '#235866');
        R(12, 8, 136, 20, '#140e0c'); R(14, 10, 132, 16, '#fff3dc');
        R(20, 14, 70, 3, '#6b5246'); R(20, 19, 48, 3, '#6b5246'); R(122, 13, 18, 10, '#ffc94d');
        const pick = Math.floor(t / 1.2) % 4;
        const cols = ['#ff6f59', '#ffc94d', '#8db04f', '#4f8fa8'];
        [[12, 34], [84, 34], [12, 56], [84, 56]].forEach(([a, b], k) => {
          R(a, b, 64, 18, '#140e0c');
          R(a + 2, b + 2, 60, 14, k === pick && Math.floor(t * 6) % 2 ? '#fff3dc' : cols[k]);
          R(a + 8, b + 7, 30, 3, 'rgba(20,14,12,.45)');
        });
        const left = 1 - (t % 4) / 4;
        R(12, 78, 136, 4, '#140e0c'); R(12, 78, 136 * left, 4, '#ffc94d');
        [0, 1, 2, 3].forEach(k => {
          const a = 30 + k * 30, up = (Math.floor(t * 3) + k) % 4 === 0 ? 2 : 0;
          R(a, 86 - up, 12, 12, '#140e0c'); R(a + 1, 87 - up, 10, 10, cols[k]); R(a + 3, 90 - up, 2, 2, '#140e0c'); R(a + 7, 90 - up, 2, 2, '#140e0c');
        });
      }
      if (!REDUCED && document.contains(cvs)) illusRaf = requestAnimationFrame(paint);
    };
    illusRaf = requestAnimationFrame(paint);
  }

  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(cur + 1); nodes[cur].focus(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(cur - 1); nodes[cur].focus(); }
  });
  card.addEventListener('keydown', e => {
    if (e.target.closest('a')) return;
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  });

  new ResizeObserver(drawMap).observe(box);
  drawMap();
  go(0, true);
  return {refresh};
})();

/* ---------- character sheet: poke her ---------- */
{
  const g = $('#bigGirl');
  const moods = ['cheer', 'jump', 'walk1', 'fall', 'sit', 'sleep', 'blink'];
  const lines = ['Hi!', 'Wheee', 'Off I go', 'Whoa', 'Taking a break', 'Zzz', 'Okay, okay'];
  let k = 0, back = 0;
  cell(g, 'idle', 128);
  g.addEventListener('click', e => {
    const m = moods[k % moods.length];
    cell(g, m, 128);
    g.setAttribute('aria-label', `She says: ${lines[k % lines.length]}. Poke her again.`);
    k++;
    g.classList.remove('hop'); void g.offsetWidth; g.classList.add('hop');
    hearts(e.clientX || g.getBoundingClientRect().left + 64, (e.clientY || g.getBoundingClientRect().top) - 10);
    sfx.click();
    clearTimeout(back);
    back = setTimeout(() => cell(g, 'idle', 128), 1800);
  });
  if (!REDUCED) setInterval(() => { if (!back || g.style.backgroundPosition === '0px 0px') { cell(g, 'blink', 128); setTimeout(() => cell(g, 'idle', 128), 160); } }, 3400);
  const face = $('.slot .face div');
  if (face) cell(face, 'cheer', 40);
}

/* ---------- hidden coins ---------- */
$$('.hcoin').forEach(b => {
  const id = 'h' + b.dataset.hc;
  if (save.coins.includes(id)) b.classList.add('got');
  b.addEventListener('click', () => {
    if (b.classList.contains('got')) return;
    flyCoin(b.getBoundingClientRect());
    b.classList.add('got');
    addCoin(id);
    const found = ['h1', 'h2', 'h3'].filter(c => save.coins.includes(c)).length;
    if (found < 3) toast('Hidden coin', `${found} of 3 found`);
  });
});

/* ---------- side quests and the continue screen ---------- */
new IntersectionObserver(es => { if (es[0].isIntersecting) unlock('side'); }, {threshold: 0.35}).observe($('#side'));
{
  const el = $('#count');
  let n = 9, timer = 0;
  const tick = () => {
    n--;
    if (n < 0) { el.textContent = '♥'; n = 10; return; }
    el.textContent = n;
  };
  new IntersectionObserver(es => {
    if (es[0].isIntersecting) {
      unlock('end');
      if (!timer && !REDUCED) timer = setInterval(tick, 1000);
    } else { clearInterval(timer); timer = 0; }
  }, {threshold: 0.4}).observe($('#continue'));
}

// the girl on the continue screen gets excited when you go for the email button
{
  const cg = $('#contGirl');
  if (cg) {
    cell(cg, 'sit', 80);
    const cta = $('#continue .actions .pbtn');
    cta.addEventListener('pointerenter', () => cell(cg, 'cheer', 80));
    cta.addEventListener('focus', () => cell(cg, 'cheer', 80));
    cta.addEventListener('pointerleave', () => cell(cg, 'sit', 80));
    cta.addEventListener('blur', () => cell(cg, 'sit', 80));
    cta.addEventListener('click', () => { hearts(innerWidth / 2, cta.getBoundingClientRect().top); sfx.coin(); });
  }
}

/* ---------- the code ---------- */
{
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let at = 0;
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    at = k === code[at] ? at + 1 : (k === code[0] ? 1 : 0);
    if (at === code.length) {
      at = 0;
      unlock('konami');
      confetti(innerWidth / 2, innerHeight / 3);
      world.cheer();
    }
  });
}
}
