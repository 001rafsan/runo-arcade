// Baagdum (RUNO's own rules): a dhol rhythm game. Notes fall in two lanes: deep "dum" on the left, sharp "tak" on the right.
import { stage, text, rrect, circle, button, bn, sfx, pick, best } from '../kit.js';
export const rules = [
  ['খেলা', 'ঢোলের তাল নিচে নেমে আসে। বাঁ দিকের "ডুম" (গম্ভীর) আর ডান দিকের "তাক" (চড়া)। গোল দাগে পৌঁছানোর সময় ঠিক সেই পাশে চাপো। এই খেলার নিয়ম RUNO-র নিজের বানানো।'],
  ['চাবি', 'ফোনে স্ক্রিনের বাঁ বা ডান অর্ধেকে চাপো। কিবোর্ডে F / ← = ডুম, J / → = তাক।'],
  ['স্কোর', 'একদম ঠিক = ৩০০, ভালো = ১০০। পরপর ঠিক মারলে কম্বো বাড়ে, স্কোর গুণ হয়। বেশি মিস করলে ঢোলি থেমে যায়।'],
  ['তাল', 'তিনটা তাল: ধীর "গাঁয়ের মেলা", মাঝারি "নৌকা বাইচ", দ্রুত "বিজয় মিছিল"।'],
];
const SONGS = [['গাঁয়ের মেলা', 92, 40], ['নৌকা বাইচ', 116, 48], ['বিজয় মিছিল', 140, 56]];
// patterns per bar of 8 eighth-notes: 1 = dum, 2 = tak, 3 = both, 0 = rest
const BARS = [[1, 0, 2, 0, 1, 0, 2, 0], [1, 0, 2, 2, 1, 0, 2, 0], [1, 1, 2, 0, 1, 0, 2, 2], [1, 0, 2, 1, 0, 1, 2, 0], [3, 0, 2, 0, 1, 2, 1, 2], [1, 2, 1, 2, 1, 0, 3, 0], [1, 0, 0, 2, 1, 0, 2, 2], [2, 2, 1, 0, 2, 2, 1, 0]];
const W = 720, H = 1100, HIT = 920, LX = [220, 500], TRAVEL = 1.4;
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#1a0b10' }), { g, P } = S;
  let song = null, notes, t, score, combo, maxc, miss, hits, fx, done, pulse = [0, 0];
  function start(i) { const [, bpm, bars] = SONGS[i], step = 60 / bpm / 2; notes = []; song = i;
    for (let b = 0; b < bars; b++) { const pat = b < 4 ? BARS[b % 2] : pick(BARS.slice(b < 16 ? 0 : 2)); pat.forEach((v, k) => { const at = 2 + (b * 8 + k) * step; if (v & 1) notes.push({ at, lane: 0 }); if (v & 2) notes.push({ at, lane: 1 }); }); }
    t = 0; score = 0; combo = 0; maxc = 0; miss = 0; hits = 0; fx = []; done = false; }
  function reset() { song = null; }
  function hitLane(l) {
    pulse[l] = .15; sfx.drum(l === 0);
    const n = notes.find(n => n.lane === l && !n.done && Math.abs(n.at - t) < .16); if (!n) { combo = 0; return; }
    n.done = true; const d = Math.abs(n.at - t), good = d < .06; combo++; maxc = Math.max(maxc, combo); hits++;
    score += (good ? 300 : 100) * (1 + Math.floor(combo / 10)); fx.push({ x: LX[l], t: .5, s: good ? 'একদম!' : 'ভালো', c: good ? '#ffd21a' : '#9fd3ff' });
  }
  function end(failed) { done = true; const total = notes.length, acc = Math.round(hits / total * 100), isBest = !failed && best('baagdum-' + song, score);
    setTimeout(() => api.over({ title: failed ? 'তাল কেটে গেল!' : acc > 85 ? 'ঢোলের রাজা! 🥁' : 'তাল শেষ', text: `স্কোর ${bn(score)} · নির্ভুল ${bn(acc)}% · সেরা কম্বো ${bn(maxc)}${isBest ? '\nএই তালে নতুন সেরা!' : ''}`, win: !failed && acc > 60, again: () => start(song) }), 600); }
  S.loop((dt, now) => {
    // stage: two drum lanes
    for (let l = 0; l < 2; l++) { const x = LX[l]; g.fillStyle = l ? 'rgba(229,57,79,.12)' : 'rgba(255,210,26,.1)'; g.fillRect(x - 100, 0, 200, H);
      pulse[l] = Math.max(0, pulse[l] - dt); circle(g, x, HIT, 74 + pulse[l] * 80, null, l ? '#e5394f' : '#ffd21a', 6); circle(g, x, HIT, 60, l ? '#3b0d16' : '#3b2d0b');
      text(g, l ? 'তাক' : 'ডুম', x, HIT, { size: 34, color: l ? '#ff8a8a' : '#ffd21a' }); }
    if (song === null) { // song picker
      text(g, 'বাগডুম', W / 2, 180, { size: 80, stroke: '#000', color: '#ffd21a' }); text(g, 'একটা তাল বাছো', W / 2, 260, { size: 30, color: '#ccc' });
      SONGS.forEach(([n, bpm], i) => { const b = best('baagdum-' + i); if (button(S, `${n} · ${bn(bpm)} BPM`, 140, 330 + i * 120, 440, 90, { color: ['#ffd21a', '#ff9a3c', '#e5394f'][i], size: 28 })) { sfx.tap(); start(i); }
        if (b) text(g, `সেরা ${bn(b)}`, W / 2, 432 + i * 120, { size: 18, color: '#aaa' }); });
      return;
    }
    if (!done) {
      t += dt;
      if (S.pressedKey('KeyF') || S.pressedKey('ArrowLeft')) hitLane(0); if (S.pressedKey('KeyJ') || S.pressedKey('ArrowRight')) hitLane(1);
      if (P.pressed && P.y > 100) hitLane(P.x < W / 2 ? 0 : 1);
      for (const n of notes) if (!n.done && t - n.at > .16) { n.done = n.missed = true; combo = 0; miss++; fx.push({ x: LX[n.lane], t: .5, s: 'মিস', c: '#888' }); }
      if (miss > 25 && miss > hits) end(true); else if (t > notes[notes.length - 1].at + 1) end(false);
    }
    // notes
    for (const n of notes) { if (n.done && !n.missed) continue; const y = HIT - (n.at - t) / TRAVEL * HIT; if (y < -60 || y > H + 60) continue;
      circle(g, LX[n.lane], y, 46, n.missed ? '#444' : n.lane ? '#e5394f' : '#ffd21a', '#111', 4); circle(g, LX[n.lane], y, 22, 'rgba(255,255,255,.35)'); }
    fx = fx.filter(f => (f.t -= dt) > 0); fx.forEach(f => text(g, f.s, f.x, HIT - 120 - (.5 - f.t) * 120, { size: 32, color: f.c, stroke: '#000' }));
    // dhol player bobbing to the beat
    const beat = Math.sin(now * Math.PI * SONGS[song][1] / 60) * 6; circle(g, W / 2, 1040 + beat, 30, '#f2c98a', '#111', 3);
    text(g, bn(score), 30, 50, { size: 44, align: 'left', stroke: '#000' }); text(g, `কম্বো ${bn(combo)}`, 690, 50, { size: 30, align: 'right', color: combo >= 10 ? '#ffd21a' : '#fff' });
    text(g, SONGS[song][0], W / 2, 100, { size: 24, color: '#aaa' });
    if (t < 2) text(g, bn(Math.ceil(2 - t)), W / 2, 500, { size: 110, stroke: '#000', color: '#ffd21a' });
  });
  return () => S.stop();
}
