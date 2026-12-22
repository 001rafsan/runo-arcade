// Uno Cricket (RUNO's own rules: the real game's rules weren't available): match colour or value like UNO;
// run cards score for you, OUT takes a wicket from the other side, Wide and No-ball are bonuses.
import { stage, text, rrect, button, bn, sfx, shuffle, inside } from '../kit.js';
export const rules = [
  ['তাস', '৪ রঙের (লাল, নীল, সবুজ, হলুদ) তাস: রান ০, ১, ২, ৩, ৪, ৬; আর বিশেষ তাস আউট, ওয়াইড, নো-বল। প্রত্যেকে ৭টা তাস পায়।'],
  ['চাল', 'উনোর মতো: টেবিলের ওপরের তাসের রং বা মান মিললে তাস দাও। না পারলে ডেক থেকে একটা টানো (টানা তাস মিললে দিতে পারো)।'],
  ['রান', 'রানের তাস দিলে তোমার দলের ঘরে সেই রান যোগ হয়।'],
  ['আউট', 'আউট তাস দিলে প্রতিপক্ষের একটা উইকেট পড়ে। ৫ উইকেট গেলে সে অল আউট: আর রান তুলতে পারে না।'],
  ['ওয়াইড / নো-বল', 'ওয়াইড: তোমার +১ রান আর আবার তোমার চাল। নো-বল: +১ রান, আর তোমার পরের রানের তাস দ্বিগুণ (ফ্রি হিট)।'],
  ['শেষ', 'কেউ হাত খালি করলে (+১০ বোনাস) বা দুজনেই অল আউট হলে, বা ডেক দুবার শেষ হলে খেলা শেষ। যার রান বেশি সে জেতে। এই নিয়মগুলো RUNO-র নিজের বানানো।'],
];
const COL = { r: '#e5394f', b: '#2b6fe0', g: '#22a95b', y: '#f6c218' }, VAL = ['0', '1', '2', '3', '4', '6', '1', '2', '4', '6', 'OUT', 'OUT', 'WD', 'NB'];
const label = v => v === 'OUT' ? 'আউট' : v === 'WD' ? 'ওয়াইড' : v === 'NB' ? 'নো-বল' : bn(v);
export default function (root, api) {
  const S = stage(root, 720, 1200, { bg: '#0f3d24' }), { g, P } = S;
  let deck, pile, hands, runs, wk, turn, free, shuffles, done, botAt = 0, log = '', drew = false;
  const fresh = () => { const d = []; for (const c of 'rbgy') for (const v of VAL) d.push({ c, v }); return shuffle(d); };
  function reset() { deck = fresh(); hands = [deck.splice(0, 7), deck.splice(0, 7)]; pile = [deck.pop()]; runs = [0, 0]; wk = [0, 0]; turn = 0; free = [false, false]; shuffles = 0; done = false; log = 'তোমার চাল'; drew = false; }
  reset();
  const top = () => pile.at(-1), ok = c => c.c === top().c || c.v === top().v;
  const who = p => p ? 'বট' : 'তুমি';
  function draw(p) { if (!deck.length) { if (++shuffles > 1) return end(); deck = shuffle(pile.splice(0, pile.length - 1)); } const c = deck.pop(); hands[p].push(c); return c; }
  function play(p, i) {
    const c = hands[p].splice(i, 1)[0]; pile.push(c); sfx.tap(); let again = false;
    if (c.v === 'OUT') { if (wk[1 - p] < 5) { wk[1 - p]++; sfx.hit(); log = `${who(p)}: আউট! ${who(1 - p)}-এর ${bn(wk[1 - p])} উইকেট`; } }
    else if (c.v === 'WD') { if (wk[p] < 5) runs[p]++; again = true; log = `${who(p)}: ওয়াইড, +১ আর আবার চাল`; }
    else if (c.v === 'NB') { if (wk[p] < 5) runs[p]++; free[p] = true; log = `${who(p)}: নো-বল, +১, পরের রান দ্বিগুণ`; }
    else { const r = +c.v * (free[p] ? 2 : 1); free[p] = false; if (wk[p] < 5) { runs[p] += r; log = `${who(p)}: ${bn(r)} রান${r >= 4 ? '!' : ''}`; if (r >= 4) sfx.score(); } else log = `${who(p)} অল আউট, রান হলো না`; }
    if (!hands[p].length) { runs[p] += 10; log = `${who(p)} হাত খালি করেছে! +১০`; return end(); }
    if (wk[0] >= 5 && wk[1] >= 5) return end();
    drew = false; if (!again) turn = 1 - p;
  }
  function end() { if (done) return; done = true; const w = runs[0] > runs[1] ? 0 : runs[1] > runs[0] ? 1 : -1;
    setTimeout(() => api.over({ title: w < 0 ? 'টাই!' : w === 0 ? 'তুমি জিতেছ! 🏏' : 'বট জিতেছে', text: `তুমি ${bn(runs[0])}/${bn(wk[0])} · বট ${bn(runs[1])}/${bn(wk[1])}`, win: w < 0 ? undefined : w === 0, again: reset }), 700); }
  function bot() {
    const h = hands[1], ix = h.map((c, i) => ok(c) ? i : -1).filter(i => i >= 0);
    if (!ix.length) { if (drew) { drew = false; turn = 0; log = 'বট পাস'; return; } const c = draw(1); drew = true; log = 'বট একটা তাস টানল'; if (!ok(c)) { drew = false; turn = 0; } return; }
    const val = c => c.v === 'OUT' ? (wk[0] < 5 ? 7 : -1) : c.v === 'WD' ? 3 : c.v === 'NB' ? 2.5 : wk[1] < 5 ? +c.v : 0;
    play(1, ix.sort((a, b) => val(h[b]) - val(h[a]))[0]);
  }
  const card = (c, x, y, w = 92, h = 136, lit = false) => {
    rrect(g, x, y + 4, w, h, 14, 'rgba(0,0,0,.4)'); rrect(g, x, y, w, h, 14, '#fff', lit ? '#ffd21a' : '#111', lit ? 6 : 3); rrect(g, x + 7, y + 7, w - 14, h - 14, 10, COL[c.c]);
    text(g, label(c.v), x + w / 2, y + h / 2, { size: c.v.length > 1 ? 22 : 52, stroke: '#000' }); text(g, '🏏', x + 18, y + 22, { size: 16, font: 'sans-serif' });
  };
  S.loop((dt, t) => {
    text(g, `বট  ${bn(runs[1])}/${bn(wk[1])}`, 360, 50, { size: 40, stroke: '#000' }); text(g, `হাতে ${bn(hands[1].length)}টা তাস`, 360, 95, { size: 24, color: '#cde' });
    for (let i = 0; i < hands[1].length; i++) rrect(g, 200 + i * Math.min(40, 320 / hands[1].length), 120, 70, 100, 10, '#7a1b28', '#111', 3);
    card(top(), 380, 420, 130, 190); rrect(g, 210, 430, 120, 175, 16, '#123', '#fff', 3); text(g, `ডেক ${bn(deck.length)}`, 270, 518, { size: 24 });
    text(g, log, 360, 680, { size: 30, color: '#ffd21a', stroke: '#000' });
    text(g, `তুমি  ${bn(runs[0])}/${bn(wk[0])}${free[0] ? ' · ফ্রি হিট!' : ''}`, 360, 760, { size: 40, stroke: '#000' });
    const h = hands[0], n = h.length, w = 92, step = Math.min(w + 8, (690 - w) / Math.max(1, n - 1)), x0 = 360 - (step * (n - 1) + w) / 2;
    let hover = -1; for (let i = 0; i < n; i++) if (inside(P, x0 + i * step, 860, i === n - 1 ? w : step, 160)) hover = i;
    h.forEach((c, i) => card(c, x0 + i * step, 880 - (i === hover ? 24 : 0) - (turn === 0 && ok(c) && !done ? 14 : 0), w, 136, turn === 0 && ok(c) && !done));
    if (done) return;
    if (turn === 1) { if (!botAt) botAt = t + .8; else if (t > botAt) { botAt = 0; bot(); } return; }
    const can = h.some(ok);
    if (!can && button(S, drew ? 'পাস' : 'তাস টানো', 470, 470, 200, 80, { size: 28 })) { if (drew) { drew = false; turn = 1; log = 'তুমি পাস'; } else { draw(0); drew = true; sfx.move(); } }
    if (P.released && hover >= 0) { if (ok(h[hover])) play(0, hover); else { sfx.bad(); api.toast('রং বা মান মিলতে হবে'); } }
  });
  return () => S.stop();
}
