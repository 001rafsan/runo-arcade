// Shared pieces for every game: a canvas with a fixed logical size (letterboxed to any screen), a frame loop,
// pointer and keys in that logical space, little sounds, a result card and best scores.
export const bn = x => String(x).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };

let ac = null, vol = +(localStorage.getItem('arcade-vol') ?? .6);
function tone(f, d = .08, type = 'square', v = .15, slide = 0) {
  if (!vol) return; try {
    ac ??= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch { /* no audio */ }
}
export const sfx = {
  tap: () => tone(660, .05, 'triangle', .12), move: () => tone(420, .06, 'triangle', .1), hit: () => tone(180, .12, 'square', .18, -90),
  score: () => { tone(660, .08, 'triangle'); setTimeout(() => tone(990, .12, 'triangle'), 80); }, bad: () => tone(160, .25, 'sawtooth', .12, -60),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .16, 'triangle', .16), i * 110)), lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, .2, 'sawtooth', .1), i * 150)),
  drum: (lo) => tone(lo ? 90 : 220, .16, 'sine', .4, lo ? -40 : -120), boom: () => tone(80, .35, 'sawtooth', .25, -50),
  set volume(v) { vol = v; try { localStorage.setItem('arcade-vol', v); } catch {} }, get volume() { return vol; },
};
export const best = (id, v, low = false) => {
  const k = 'arcade-best-' + id, old = localStorage.getItem(k); if (v === undefined) return old === null ? null : +old;
  if (old === null || (low ? v < +old : v > +old)) { try { localStorage.setItem(k, v); } catch {} return true; } return false;
};

// A canvas of logical size W x H, scaled to fit root. Returns { c, g, W, H, P, keys, stop }.
// P: pointer state in logical units { x, y, down, pressed (this frame), released (this frame) }.
export function stage(root, W, H, { bg = '#0b0a10' } = {}) {
  const c = el('canvas', 'stage'); root.append(c); const g = c.getContext('2d');
  const P = { x: 0, y: 0, down: false, pressed: false, released: false, touches: [] }, keys = new Set(), hit = new Set();
  let scale = 1, ox = 0, oy = 0;
  const fit = () => {
    const r = root.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); scale = Math.min(r.width / W, r.height / H);
    c.style.width = W * scale + 'px'; c.style.height = H * scale + 'px'; ox = (r.width - W * scale) / 2; oy = (r.height - H * scale) / 2;
    c.style.left = ox + 'px'; c.style.top = oy + 'px'; c.width = Math.round(W * scale * d); c.height = Math.round(H * scale * d); g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
  };
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const down = e => { e.preventDefault(); [P.x, P.y] = at(e); P.down = true; P.pressed = true; P.id = e.pointerId; c.setPointerCapture?.(e.pointerId); };
  const move = e => { [P.x, P.y] = at(e); P.moved = true; };
  const up = e => { [P.x, P.y] = at(e); P.down = false; P.released = true; };
  c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  const kd = e => { if (e.target.closest?.('input,textarea')) return; if (!keys.has(e.code)) hit.add(e.code); keys.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }, ku = e => keys.delete(e.code);
  addEventListener('keydown', kd); addEventListener('keyup', ku); const ro = new ResizeObserver(fit); ro.observe(root); fit();
  let raf = 0, last = 0, fn = null;
  const frame = t => { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; if (document.hidden) return;
    g.fillStyle = bg; g.fillRect(0, 0, W, H); fn?.(dt, t / 1000); P.pressed = P.released = false; P.moved = false; hit.clear(); };
  return {
    c, g, W, H, P, keys, pressedKey: k => hit.has(k),
    loop(f) { fn = f; if (!raf) raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); c.remove(); },
  };
}

// drawing helpers
export function text(g, s, x, y, { size = 28, color = '#fff', align = 'center', base = 'middle', weight = 700, font = '"Anek Bangla Variable","Anek Bangla",sans-serif', stroke } = {}) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = base;
  if (stroke) { g.lineWidth = size / 6; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y);
}
export function rrect(g, x, y, w, h, r, fill, line, lw = 3) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = lw; g.strokeStyle = line; g.stroke(); } }
export function circle(g, x, y, r, fill, line, lw = 3) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = lw; g.strokeStyle = line; g.stroke(); } }
// a button drawn on canvas; returns true when tapped this frame
export function button(S, label, x, y, w, h, { color = '#ffd21a', ink = '#111', size = 26, off = false } = {}) {
  const { g, P } = S, over = P.x > x && P.x < x + w && P.y > y && P.y < y + h;
  rrect(g, x, y + 5, w, h, h / 3, 'rgba(0,0,0,.45)'); rrect(g, x, y + (over && P.down ? 3 : 0), w, h, h / 3, off ? '#444' : color, '#000', 3);
  text(g, label, x + w / 2, y + h / 2 + (over && P.down ? 3 : 0), { size, color: off ? '#999' : ink });
  return !off && P.released && over;
}
export const inside = (P, x, y, w, h) => P.x > x && P.x < x + w && P.y > y && P.y < y + h;
