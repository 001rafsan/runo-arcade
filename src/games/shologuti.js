// ষোলো গুটি (Sixteen soldiers): a 5x5 board with a triangle at each end, 16 pieces each, capture by jumping.
import { stage, text, circle, button, bn, sfx, pick } from '../kit.js';
import { network, alquerque, key } from './net.js';
export const rules = [
  ['বোর্ড', '৫×৫ ঘরের বোর্ড, দুই মাথায় দুটো ত্রিভুজ। প্রত্যেকের ১৬টা গুটি: নিজের ত্রিভুজের ৬টা আর কাছের দুই সারির ১০টা। মাঝের সারি খালি।'],
  ['চাল', 'পালা করে একটা গুটি দাগ ধরে পাশের খালি বিন্দুতে সরাও (সামনে, পেছনে, পাশে, দাগ থাকলে কোনাকুনি)।'],
  ['কাটা', 'পাশে প্রতিপক্ষের গুটি আর ঠিক তার পরের বিন্দু খালি থাকলে লাফিয়ে পার হও, গুটিটা কাটা যায়। তারপরও কাটা গেলে একই গুটি দিয়ে লাফাতে থাকো, না চাইলে "থামো" চাপো।'],
  ['জয়', 'প্রতিপক্ষের সব গুটি কাটলে বা তার আর চাল না থাকলে জেতা।'],
  ['খেলোয়াড়', 'তুমি নিচের হলুদ গুটি, বট ওপরের লাল। "দুজনে" বাছলে একই ফোনে খেলো।'],
];
const LINES = [...alquerque(0),
  [[2, -2], [2, -1], [2, 0]], [[2, 4], [2, 5], [2, 6]],
  [[0, -2], [1, -1], [2, 0]], [[4, -2], [3, -1], [2, 0]], [[2, 4], [1, 5], [0, 6]], [[2, 4], [3, 5], [4, 6]],
  [[1, -1], [2, -1], [3, -1]], [[0, -2], [2, -2], [4, -2]], [[1, 5], [2, 5], [3, 5]], [[0, 6], [2, 6], [4, 6]],
  // the long diagonals run on into the triangles
  [[0, -2], [1, -1], [2, 0], [3, 1], [4, 2]], [[4, -2], [3, -1], [2, 0], [1, 1], [0, 2]], [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]], [[4, 2], [3, 3], [2, 4], [1, 5], [0, 6]], [[2, -2], [2, -1], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6]]];
const N = network(LINES);
const px = ([x, y]) => [120 + x * 120, 150 + (y + 2) * 95];
function moves(b, side, only) { // all moves: { from, to, cap }
  const out = []; for (const [k, s] of b) { if (s !== side || (only && k !== only)) continue;
    for (const j of N.jump.get(k) || []) if (b.get(j.over) === 1 - side && !b.has(j.to)) out.push({ from: k, to: j.to, cap: j.over });
    if (!only) for (const t of N.step.get(k) || []) if (!b.has(t)) out.push({ from: k, to: t }); }
  return out;
}
export default function (root, api) {
  const S = stage(root, 720, 1100), { g, P } = S;
  let b, turn, sel, chain, mode = null, lost, botAt = 0, last = null;
  function reset() { b = new Map(); for (const [k, [x, y]] of N.pts) { if (y < 2) b.set(k, 1); else if (y > 2) b.set(k, 0); } turn = 0; sel = null; chain = null; lost = [0, 0]; last = null; }
  reset();
  const legal = () => moves(b, turn, chain);
  function apply(m) {
    b.set(m.to, b.get(m.from)); b.delete(m.from); last = m;
    if (m.cap) { b.delete(m.cap); lost[1 - turn]++; sfx.hit(); if (moves(b, turn, m.to).some(x => x.cap)) { chain = m.to; sel = m.to; return check(); } } else sfx.move();
    endTurn();
  }
  function endTurn() { chain = null; sel = null; turn = 1 - turn; check(); }
  function check() {
    const left = [0, 1].map(s => [...b.values()].filter(v => v === s).length);
    const stuck = !chain && !moves(b, turn).length;
    if (left[0] && left[1] && !stuck) return;
    const w = !left[0] ? 1 : !left[1] ? 0 : 1 - turn; turn = -1;
    setTimeout(() => api.over({ title: mode === 'two' ? `${w ? 'লাল' : 'হলুদ'} জিতেছে!` : w === 0 ? 'তুমি জিতেছ!' : 'বট জিতেছে', text: `কাটা গেছে: হলুদ ${bn(lost[0])}, লাল ${bn(lost[1])}`, win: mode === 'two' ? undefined : w === 0, again: reset }), 600);
  }
  function bot() {
    const all = legal(); if (!all.length) { if (chain) endTurn(); return; }
    const caps = all.filter(m => m.cap); if (caps.length) return apply(pick(caps));
    const safe = all.filter(m => { const nb = new Map(b); nb.set(m.to, 1); nb.delete(m.from); return !moves(nb, 0).some(x => x.cap === m.to); });
    const fwd = (safe.length ? safe : all).sort((p, q) => N.pts.get(q.to)[1] - N.pts.get(p.to)[1]);
    apply(Math.random() < .6 ? fwd[0] : pick(safe.length ? safe : all));
  }
  S.loop((dt, t) => {
    if (!mode) { text(g, 'ষোলো গুটি', 360, 300, { size: 60 }); if (button(S, 'বটের সঙ্গে', 160, 440, 400, 90)) mode = 'bot'; if (button(S, 'দুজনে (একই ফোন)', 160, 560, 400, 90, { color: '#7dd3fc' })) mode = 'two'; return; }
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 5; g.lineCap = 'round';
    for (const L of LINES) { g.beginPath(); L.forEach((p, i) => { const [x, y] = px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
    const ok = turn >= 0 && (mode === 'two' || turn === 0) ? legal() : [];
    for (const [k, p] of N.pts) {
      const [x, y] = px(p), s = b.get(k); circle(g, x, y, 9, '#5a4526');
      if (sel && ok.some(m => m.from === sel && m.to === k)) circle(g, x, y, 22, 'rgba(255,255,255,.25)', '#fff', 3);
      if (s !== undefined) { circle(g, x, y + 4, 30, 'rgba(0,0,0,.4)'); circle(g, x, y, 30, s ? '#e5394f' : '#ffd21a', '#111', 4); circle(g, x - 8, y - 9, 8, 'rgba(255,255,255,.45)'); }
      if (k === sel) circle(g, x, y, 37, null, '#fff', 4);
      if (last && (k === last.to)) circle(g, x, y, 40, null, 'rgba(125,211,252,.6)', 3);
    }
    const who = turn < 0 ? '' : mode === 'two' ? (turn ? 'লালের পালা' : 'হলুদের পালা') : turn ? 'বট ভাবছে…' : 'তোমার পালা';
    text(g, who + (chain ? ' · আবার কাটো!' : ''), 360, 50, { size: 34, color: '#ffd21a' });
    text(g, `হলুদ ${bn(16 - lost[0])}  ·  লাল ${bn(16 - lost[1])}`, 360, 1060, { size: 28, color: '#cfc9d8' });
    if (chain && (mode === 'two' || turn === 0) && button(S, 'থামো', 560, 20, 140, 60, { size: 24 })) endTurn();
    if (turn === 1 && mode === 'bot') { if (!botAt) botAt = t + .55; else if (t > botAt) { botAt = 0; bot(); } return; }
    if (P.released && turn >= 0) {
      let hitK = null; for (const [k, p] of N.pts) { const [x, y] = px(p); if (Math.hypot(P.x - x, P.y - y) < 46) hitK = k; }
      if (!hitK) return;
      const m = ok.find(m => m.from === sel && m.to === hitK);
      if (m) apply(m); else if (!chain && b.get(hitK) === turn && ok.some(m => m.from === hitK)) { sel = hitK; sfx.tap(); }
    }
  });
  return () => S.stop();
}
export { key };
