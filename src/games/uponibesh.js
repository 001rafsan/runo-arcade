// Uponibesh (RUNO's own rules): three powers share a land of 24 regions. Reinforce, roll dice to attack, take it all.
import { stage, text, rrect, circle, button, bn, sfx, shuffle, pick } from '../kit.js';
export const landscape = true;
export const rules = [
  ['লক্ষ্য', 'সব এলাকা দখল করো, অথবা ২০ দফা শেষে সবচেয়ে বেশি এলাকা যার, সে জেতে। এই খেলার নিয়ম RUNO-র নিজের বানানো।'],
  ['সৈন্য', 'পালার শুরুতে সৈন্য পাও: তোমার এলাকার সংখ্যা ÷ ৩ (কমপক্ষে ৩)। একটা পুরো সারি তোমার হলে +২। নিজের এলাকায় চেপে চেপে বসাও।'],
  ['আক্রমণ', 'তারপর নিজের যে এলাকায় ২+ সৈন্য, সেটা বাছো, তারপর পাশের শত্রু এলাকায় চাপো। তুমি সর্বোচ্চ ৩টা পাশা, শত্রু ২টা। বড় পাশা মিলিয়ে দেখা হয়, যে কম সে একজন সৈন্য হারায় (সমান হলে আক্রমণকারী হারে)।'],
  ['দখল', 'শত্রুর সৈন্য শেষ হলে এলাকা তোমার, একজন রেখে বাকি সৈন্য সেখানে চলে যায়। শেষ হলে "পালা শেষ" চাপো।'],
];
const C = 6, R = 4, CW = 180, CH = 130, OX = 100, OY = 110;
const COL = ['#ffd21a', '#e5394f', '#2b8ff0'], NAME = ['তুমি', 'লাল বট', 'নীল বট'];
const LAND = ['সোনাপুর', 'নদীকূল', 'বনগাঁ', 'পাহাড়তলি', 'চরপাড়া', 'বালুচর', 'হাটখোলা', 'দীঘিরপাড়', 'কাশবন', 'মেঘনাতীর', 'শালবাগান', 'লালমাটি', 'ধানক্ষেত', 'চা বাগান', 'বাঁশঝাড়', 'তালতলা', 'পদ্মপুকুর', 'ঝাউবন', 'নীলগিরি', 'বকুলতলা', 'কদমতলা', 'সাগরঘাট', 'মধুপুর', 'রাজবাড়ি'];
export default function (root, api) {
  const S = stage(root, 1280, 720, { bg: '#123040' }), { g, P } = S;
  let cells, turn, phase, left, sel, dice, round, done, botQ, botT, msg;
  const nb = i => { const x = i % C, y = Math.floor(i / C), o = []; if (x) o.push(i - 1); if (x < C - 1) o.push(i + 1); if (y) o.push(i - C); if (y < R - 1) o.push(i + C); return o; };
  function reset() { const owners = shuffle([...Array(24)].map((_, i) => i % 3)); cells = owners.map((o, i) => ({ o, n: 2 + (Math.random() < .3 ? 1 : 0), name: LAND[i] })); round = 1; done = false; dice = null; startTurn(0); }
  function income(p) { const mine = cells.filter(c => c.o === p).length; let n = Math.max(3, Math.floor(mine / 3)); for (let y = 0; y < R; y++) if (cells.slice(y * C, y * C + C).every(c => c.o === p)) n += 2; return n; }
  function startTurn(p) { turn = p; if (!cells.some(c => c.o === p)) return nextTurn(); phase = 'place'; left = income(p); sel = -1; msg = `${NAME[p]} পেল ${bn(left)} সৈন্য`; if (p) { botQ = botPlan(); botT = .5; } }
  function nextTurn() {
    const alive = [0, 1, 2].filter(p => cells.some(c => c.o === p));
    if (!alive.includes(0)) return finish(false); if (alive.length === 1) return finish(true);
    let p = turn; do { p = (p + 1) % 3; if (p === 0) round++; } while (!alive.includes(p));
    if (round > 20) { const cnt = [0, 1, 2].map(q => cells.filter(c => c.o === q).length); return finish(cnt[0] >= Math.max(cnt[1], cnt[2])); }
    startTurn(p);
  }
  function finish(won) { if (done) return; done = true; const cnt = [0, 1, 2].map(q => cells.filter(c => c.o === q).length);
    setTimeout(() => api.over({ title: won ? 'সাম্রাজ্য তোমার! 🏰' : 'তোমার রাজ্য হারাল', text: NAME.map((n, i) => `${n}: ${bn(cnt[i])} এলাকা`).join('\n'), win: won, again: reset }), 700); }
  function attack(a, d) {
    const A = cells[a], D = cells[d], ra = [...Array(Math.min(3, A.n - 1))].map(() => 1 + Math.floor(Math.random() * 6)).sort((x, y) => y - x), rd = [...Array(Math.min(2, D.n))].map(() => 1 + Math.floor(Math.random() * 6)).sort((x, y) => y - x);
    for (let i = 0; i < Math.min(ra.length, rd.length); i++) { if (ra[i] > rd[i]) D.n--; else A.n--; }
    dice = { ra, rd, t: 1.4, x: d }; sfx.hit();
    if (D.n <= 0) { const was = D.o; D.o = A.o; D.n = A.n - 1; A.n = 1; sfx.score(); msg = `${NAME[A.o]} দখল করল ${D.name}`; if (!cells.some(c => c.o === was) && was === 0) finish(false);
      if (cells.every(c => c.o === A.o)) finish(A.o === 0); return true; }
    return false;
  }
  // bot: a list of steps, done one by one so you can watch
  function botPlan() { return [{ t: 'place' }]; }
  function botStep() {
    const p = turn, step = botQ.shift(); if (!step) return nextTurn();
    if (step.t === 'place') { // reinforce the border region facing the weakest neighbour
      const border = cells.map((c, i) => i).filter(i => cells[i].o === p && nb(i).some(j => cells[j].o !== p));
      const score = i => Math.max(...nb(i).filter(j => cells[j].o !== p).map(j => cells[i].n - cells[j].n + (cells[j].o === 0 ? 1 : 0)));
      const best = border.sort((a, b) => score(b) - score(a))[0]; if (best === undefined) { botQ.push({ t: 'end' }); return; }
      cells[best].n += left; left = 0; sfx.move(); phase = 'attack'; botQ.push(...Array(12).fill({ t: 'atk' }), { t: 'end' }); return; }
    if (step.t === 'atk') {
      let pairs = []; cells.forEach((c, i) => { if (c.o === p && c.n >= 3) nb(i).forEach(j => { if (cells[j].o !== p && c.n >= cells[j].n + 2) pairs.push([i, j, c.n - cells[j].n]); }); });
      if (!pairs.length) { botQ = [{ t: 'end' }]; return; } pairs.sort((a, b) => b[2] - a[2]); const [a, d] = pairs[0]; attack(a, d); return; }
    nextTurn();
  }
  const cellAt = (x, y) => { const cx = Math.floor((x - OX) / CW), cy = Math.floor((y - OY) / CH); return cx >= 0 && cx < C && cy >= 0 && cy < R ? cy * C + cx : -1; };
  reset();
  S.loop((dt) => {
    // sea and land
    g.fillStyle = '#0f2a3a'; for (let i = 0; i < 30; i++) { g.fillRect((i * 97) % 1280, (i * 53) % 720, 40, 3); }
    cells.forEach((c, i) => { const x = OX + (i % C) * CW, y = OY + Math.floor(i / C) * CH, hl = i === sel, tgt = sel >= 0 && nb(sel).includes(i) && c.o !== turn && phase === 'attack' && turn === 0;
      rrect(g, x + 4, y + 4, CW - 8, CH - 8, 18, c.o === 0 ? '#5a4a10' : c.o === 1 ? '#4a1620' : '#123a5c', hl ? '#fff' : tgt ? '#ff6a6a' : COL[c.o], hl || tgt ? 6 : 3);
      text(g, c.name, x + CW / 2, y + 30, { size: 20, color: '#e9e4f0' }); circle(g, x + CW / 2, y + 80, 30, COL[c.o], '#111', 3); text(g, bn(c.n), x + CW / 2, y + 82, { size: 30, color: '#111' }); });
    // side panel
    rrect(g, 20, 14, 1240, 80, 18, 'rgba(0,0,0,.45)');
    text(g, `দফা ${bn(round)}/২০`, 40, 54, { size: 26, align: 'left' });
    [0, 1, 2].forEach(p => { const cnt = cells.filter(c => c.o === p).length; circle(g, 250 + p * 190, 54, 14, COL[p], turn === p ? '#fff' : null, 4); text(g, `${NAME[p]} ${bn(cnt)}`, 272 + p * 190, 55, { size: 24, align: 'left' }); });
    text(g, msg || '', 1220, 54, { size: 22, align: 'right', color: '#cfe' });
    if (dice && (dice.t -= dt) > 0) { const x = OX + (dice.x % C) * CW + CW / 2, y = OY + Math.floor(dice.x / C) * CH + 20;
      rrect(g, x - 120, y - 70, 240, 60, 14, 'rgba(0,0,0,.8)'); dice.ra.forEach((v, k) => { rrect(g, x - 110 + k * 38, y - 62, 32, 32, 6, '#e5394f'); text(g, bn(v), x - 94 + k * 38, y - 45, { size: 22 }); });
      dice.rd.forEach((v, k) => { rrect(g, x + 30 + k * 38, y - 62, 32, 32, 6, '#fff'); text(g, bn(v), x + 46 + k * 38, y - 45, { size: 22, color: '#111' }); }); }
    if (done) return;
    if (turn !== 0) { botT -= dt; if (botT <= 0 && !(dice?.t > .6)) { botStep(); botT = .45; } text(g, `${NAME[turn]} খেলছে…`, 640, 690, { size: 26, color: '#ccc' }); return; }
    // you
    if (phase === 'place') { text(g, `${bn(left)}টা সৈন্য বাকি: নিজের এলাকায় চাপো`, 640, 690, { size: 26, color: '#ffd21a' });
      if (P.released) { const i = cellAt(P.x, P.y); if (i >= 0 && cells[i].o === 0) { cells[i].n++; left--; sfx.move(); if (!left) { phase = 'attack'; msg = 'আক্রমণ করো, বা পালা শেষ'; } } } }
    else { text(g, sel < 0 ? 'নিজের ২+ সৈন্যের এলাকা বাছো' : 'পাশের শত্রু এলাকায় চাপো', 520, 690, { size: 26, color: '#ffd21a' });
      if (button(S, 'পালা শেষ ▶', 1040, 650, 200, 58, { size: 24 })) { sel = -1; sfx.tap(); nextTurn(); return; }
      if (P.released && P.y < 640) { const i = cellAt(P.x, P.y); if (i < 0) sel = -1;
        else if (cells[i].o === 0) sel = cells[i].n >= 2 ? i : -1;
        else if (sel >= 0 && nb(sel).includes(i)) { if (attack(sel, i)) sel = cells[i].n >= 2 ? i : -1; else if (cells[sel].n < 2) sel = -1; } } }
  });
  return () => S.stop();
}
