// হালুম: four tigers against twenty goats on the 5x5 alquerque board (the traditional tiger-and-goats game of Bengal and Nepal).
import { stage, text, circle, button, bn, sfx, pick } from '../kit.js';
import { network, alquerque, key } from './net.js';
export const rules = [
  ['শুরু', 'চার কোনায় ৪টা বাঘ। ছাগলের দলের হাতে ২০টা ছাগল, প্রথমে একটা একটা করে খালি বিন্দুতে বসাতে হয়।'],
  ['বাঘ', 'বাঘ দাগ ধরে পাশের খালি বিন্দুতে যায়, অথবা পাশের ছাগলের ওপর দিয়ে লাফিয়ে পরের খালি বিন্দুতে নামে: ছাগলটা খাওয়া হয়ে যায়।'],
  ['ছাগল', 'সব ছাগল বসানো হয়ে গেলে ছাগলও দাগ ধরে পাশের খালি বিন্দুতে সরে। ছাগল লাফাতে পারে না।'],
  ['জয়', 'বাঘ ৫টা ছাগল খেলে বাঘ জেতে। সব বাঘকে ঘিরে ফেললে (কোনো বাঘের চাল নেই) ছাগল জেতে।'],
  ['দল বাছা', 'শুরুতে বাঘ না ছাগল খেলবে বাছো; অন্য দল বট খেলে। ছাগল দিয়ে জেতা কঠিন, ধৈর্য লাগে!'],
];
const LINES = alquerque(0), N = network(LINES), px = ([x, y]) => [120 + x * 120, 230 + y * 120];
const TIGER = 't', GOAT = 'g';
export default function (root, api) {
  const S = stage(root, 720, 1000), { g, P } = S;
  let b, turn, toPlace, eaten, me = null, sel = null, botAt = 0, done = false, stillTurns = 0;
  function reset() { b = new Map(); for (const k of ['0,0', '4,0', '0,4', '4,4']) b.set(k, TIGER); turn = GOAT; toPlace = 20; eaten = 0; sel = null; done = false; stillTurns = 0; }
  reset();
  const tigerMoves = () => { const out = []; for (const [k, s] of b) if (s === TIGER) { for (const t of N.step.get(k)) if (!b.has(t)) out.push({ from: k, to: t }); for (const j of N.jump.get(k) || []) if (b.get(j.over) === GOAT && !b.has(j.to)) out.push({ from: k, to: j.to, cap: j.over }); } return out; };
  const goatMoves = () => { const out = []; if (toPlace) { for (const k of N.pts.keys()) if (!b.has(k)) out.push({ to: k }); return out; } for (const [k, s] of b) if (s === GOAT) for (const t of N.step.get(k)) if (!b.has(t)) out.push({ from: k, to: t }); return out; };
  const legal = () => turn === TIGER ? tigerMoves() : goatMoves();
  function apply(m) {
    if (m.from) { b.set(m.to, b.get(m.from)); b.delete(m.from); } else { b.set(m.to, GOAT); toPlace--; }
    if (m.cap) { b.delete(m.cap); eaten++; sfx.hit(); api.toast('হালুম! একটা ছাগল খাওয়া হলো'); } else sfx.move();
    sel = null; turn = turn === TIGER ? GOAT : TIGER; stillTurns++;
    const tw = eaten >= 5, gw = turn === TIGER && !tigerMoves().length, stuck = turn === GOAT && !goatMoves().length;
    if (tw || gw || stuck || stillTurns > 400) { done = true; const tigerWon = tw || stuck; setTimeout(() => api.over({ title: tigerWon ? 'বাঘ জিতেছে!' : stillTurns > 400 ? 'ড্র' : 'ছাগল জিতেছে!', text: `খাওয়া ছাগল: ${bn(eaten)}টা`, win: stillTurns > 400 ? undefined : (me === TIGER) === tigerWon, again: reset }), 600); }
  }
  // a goat move is safe if no tiger could eat anything afterwards
  const danger = () => tigerMoves().filter(m => m.cap).length;
  function bot() {
    const all = legal(); if (!all.length) return;
    if (turn === TIGER) { const caps = all.filter(m => m.cap); if (caps.length) return apply(pick(caps));
      const score = m => { const was = b.get(m.from); b.set(m.to, was); b.delete(m.from); const s = tigerMoves().filter(x => x.cap).length + Math.random() * .5; b.set(m.from, was); b.delete(m.to); return s; };
      return apply(all.map(m => [m, score(m)]).sort((a, c) => c[1] - a[1])[0][0]); }
    const score = m => { if (m.from) { b.set(m.to, GOAT); b.delete(m.from); } else b.set(m.to, GOAT); const d = danger(); const free = tigerMoves().length;
      if (m.from) { b.set(m.from, GOAT); } b.delete(m.to); const [x, y] = N.pts.get(m.to), edge = (x === 0 || x === 4 || y === 0 || y === 4) ? .4 : 0;
      return -d * 10 - free * .6 + edge + Math.random() * .3; };
    apply(all.map(m => [m, score(m)]).sort((a, c) => c[1] - a[1])[0][0]);
  }
  S.loop((dt, t) => {
    if (!me) { text(g, 'হালুম 🐯', 360, 260, { size: 64 }); text(g, 'কোন দলে খেলবে?', 360, 360, { size: 32, color: '#cfc9d8' });
      if (button(S, '🐯 বাঘ', 160, 440, 400, 90, { color: '#ff9a3c' })) me = TIGER; if (button(S, '🐐 ছাগল', 160, 560, 400, 90, { color: '#e5e7eb' })) me = GOAT; return; }
    g.strokeStyle = '#3f6b3a'; g.lineWidth = 6; g.lineCap = 'round';
    for (const L of LINES) { g.beginPath(); L.forEach((p, i) => { const [x, y] = px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
    const mine = !done && turn === me, ok = mine ? legal() : [];
    for (const [k, p] of N.pts) {
      const [x, y] = px(p), s = b.get(k); circle(g, x, y, 10, '#2c4a29');
      if (mine && ok.some(m => (turn === GOAT && toPlace ? !m.from : m.from === sel) && m.to === k)) circle(g, x, y, 22, 'rgba(255,255,255,.22)', '#fff', 2);
      if (s === TIGER) { circle(g, x, y, 42, '#ff8a1f', '#111', 4); text(g, '🐯', x, y + 2, { size: 52, font: 'sans-serif' }); }
      if (s === GOAT) { circle(g, x, y, 38, '#f3f4f6', '#111', 4); text(g, '🐐', x, y + 2, { size: 44, font: 'sans-serif' }); }
      if (k === sel) circle(g, x, y, 48, null, '#ffd21a', 5);
    }
    text(g, done ? '' : mine ? (turn === GOAT ? (toPlace ? 'একটা ছাগল বসাও' : 'একটা ছাগল সরাও') : 'বাঘ সরাও বা লাফিয়ে খাও') : 'বট ভাবছে…', 360, 60, { size: 34, color: '#ffd21a' });
    text(g, `হাতে ছাগল ${bn(toPlace)} · খাওয়া হয়েছে ${bn(eaten)}/৫`, 360, 130, { size: 28, color: '#cfc9d8' });
    if (!done && turn !== me) { if (!botAt) botAt = t + .6; else if (t > botAt) { botAt = 0; bot(); } return; }
    if (P.released && mine) {
      let hk = null; for (const [k, p] of N.pts) { const [x, y] = px(p); if (Math.hypot(P.x - x, P.y - y) < 54) hk = k; } if (!hk) return;
      const m = ok.find(m => m.to === hk && (turn === GOAT && toPlace ? true : m.from === sel));
      if (m) apply(m); else if (b.get(hk) === turn) { sel = hk; sfx.tap(); }
    }
  });
  return () => S.stop();
}
export { key };
