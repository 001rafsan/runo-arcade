import { stage, text, rrect, button, bn, sfx, inside } from '../kit.js';
export const rules = [
  ['খেলা', '৩×৩ ঘরে পালা করে ✕ আর ◯ বসাও। পাশাপাশি, ওপর-নিচে বা কোনাকুনি তিনটা এক লাইনে হলে জেতা।'],
  ['বট', 'সহজ বট মাঝে মাঝে ভুল করে, কঠিন বট কখনো হারে না।'],
  ['দুজনে', '"দুজনে" বাছলে একই ফোনে পালা করে খেলো।'],
];
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = b => { for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return l; return null; };
function minimax(b, me, turn) {
  const w = winner(b); if (w) return { s: b[w[0]] === me ? 10 : -10 }; if (b.every(Boolean)) return { s: 0 };
  let best = { s: turn === me ? -99 : 99 };
  b.forEach((x, i) => { if (x) return; b[i] = turn; const r = minimax(b, me, turn === 'X' ? 'O' : 'X'); b[i] = null; const s = r.s - Math.sign(r.s) * .1;
    if (turn === me ? s > best.s : s < best.s) best = { s, i }; });
  return best;
}
export default function (root, api) {
  const S = stage(root, 720, 1000), { g, P } = S;
  let mode = null, b, turn, over, score = { X: 0, O: 0, D: 0 }, line = null, flash = 0;
  const reset = () => { b = Array(9).fill(null); turn = 'X'; over = false; line = null; };
  reset();
  const cell = i => [120 + (i % 3) * 160, 300 + Math.floor(i / 3) * 160];
  function place(i) {
    if (b[i] || over) return; b[i] = turn; sfx.tap(); line = winner(b);
    if (line || b.every(Boolean)) { over = true; flash = 0; const w = line ? turn : null; score[w || 'D']++;
      setTimeout(() => api.over({ title: !w ? 'ড্র!' : mode === 'two' ? `${w === 'X' ? '✕' : '◯'} জিতেছে!` : w === 'X' ? 'তুমি জিতেছ!' : 'বট জিতেছে', text: `✕ ${bn(score.X)} · ◯ ${bn(score.O)} · ড্র ${bn(score.D)}`, win: mode === 'two' ? undefined : w ? w === 'X' : undefined, again: reset }), 700); return; }
    turn = turn === 'X' ? 'O' : 'X';
  }
  let botAt = 0;
  S.loop((dt, t) => {
    flash += dt;
    text(g, 'টিক ট্যাক টো', 360, 70, { size: 48 });
    if (!mode) {
      text(g, 'কার সঙ্গে খেলবে?', 360, 260, { size: 32, color: '#cfc9d8' });
      if (button(S, 'সহজ বট', 160, 340, 400, 90)) { mode = 'easy'; reset(); }
      if (button(S, 'কঠিন বট', 160, 460, 400, 90, { color: '#ff7a59' })) { mode = 'hard'; reset(); }
      if (button(S, 'দুজনে (একই ফোন)', 160, 580, 400, 90, { color: '#7dd3fc' })) { mode = 'two'; reset(); }
      return;
    }
    text(g, over ? '' : mode === 'two' ? `${turn === 'X' ? '✕' : '◯'}-এর পালা` : turn === 'X' ? 'তোমার পালা (✕)' : 'বট ভাবছে…', 360, 180, { size: 32, color: '#ffd21a' });
    for (let i = 0; i < 9; i++) {
      const [x, y] = cell(i); rrect(g, x + 6, y + 6, 148, 148, 22, '#1b1926', '#2e2a3d', 3);
      if (!b[i] && !over && inside(P, x, y, 160, 160)) rrect(g, x + 6, y + 6, 148, 148, 22, '#26233a');
      if (b[i] === 'X') { g.strokeStyle = '#ff5c7a'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 40, y + 40); g.lineTo(x + 120, y + 120); g.moveTo(x + 120, y + 40); g.lineTo(x + 40, y + 120); g.stroke(); }
      if (b[i] === 'O') { g.strokeStyle = '#5cc8ff'; g.lineWidth = 16; g.beginPath(); g.arc(x + 80, y + 80, 44, 0, 7); g.stroke(); }
      const human = mode === 'two' || turn === 'X';
      if (P.released && human && inside(P, x, y, 160, 160)) place(i);
    }
    if (line) { const [a, , c] = line, [x1, y1] = cell(a), [x2, y2] = cell(c); g.strokeStyle = `rgba(255,210,26,${.6 + .4 * Math.sin(flash * 8)})`; g.lineWidth = 14; g.beginPath(); g.moveTo(x1 + 80, y1 + 80); g.lineTo(x2 + 80, y2 + 80); g.stroke(); }
    text(g, `✕ ${bn(score.X)}   ·   ◯ ${bn(score.O)}   ·   ড্র ${bn(score.D)}`, 360, 820, { size: 30, color: '#cfc9d8' });
    if (button(S, 'বট বদলাও', 230, 880, 260, 70, { color: '#3a3550', ink: '#fff', size: 24 })) { mode = null; score = { X: 0, O: 0, D: 0 }; }
    if (mode !== 'two' && turn === 'O' && !over) {
      if (!botAt) botAt = t + .5; else if (t > botAt) { botAt = 0; const free = b.map((x, i) => x ? -1 : i).filter(i => i >= 0);
        place(mode === 'easy' && Math.random() < .35 ? free[Math.floor(Math.random() * free.length)] : minimax(b.slice(), 'O', 'O').i ?? free[0]); }
    }
  });
  return () => S.stop();
}
