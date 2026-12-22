// Danob Bondhu: walk the forest, catch little monsters in tall grass, train them and beat the three gurus.
import { stage, text, rrect, circle, button, bn, sfx, rnd, pick, clamp } from '../kit.js';
export const rules = [
  ['গল্প', 'সবুজপুরের বনে ছোট ছোট দানব থাকে। একটা বন্ধু দানব নিয়ে শুরু করো, লম্বা ঘাসে নতুন দানব খোঁজো, আর বনের তিন গুরুকে হারাও।'],
  ['চলা', 'যেদিকে যেতে চাও সেদিকে আঙুল চেপে ধরো, বা তীর চিহ্ন / W A S D। লম্বা ঘাসে (গাঢ় সবুজ) হাঁটলে বুনো দানব আসে। 🏠 ঘরে গেলে সব দানব সুস্থ হয়।'],
  ['লড়াই', 'নিজের পালায় একটা আক্রমণ বাছো। শক্তি: আগুন > পাতা > পানি > আগুন, বিদ্যুৎ > পানি, মাটি > বিদ্যুৎ আর আগুন, পাতা > মাটি। ঠিক শক্তি দিলে দ্বিগুণ ক্ষতি।'],
  ['ধরা', 'বুনো দানবের প্রাণ কম থাকলে "জাল" ছোড়ো। দলে সর্বোচ্চ ৪টা দানব রাখা যায়। জিতলে অভিজ্ঞতা বাড়ে, লেভেল ওঠে।'],
];
const TYPES = { fire: ['আগুন', '#ff6a2a'], water: ['পানি', '#2b8ff0'], leaf: ['পাতা', '#3fbf4a'], spark: ['বিদ্যুৎ', '#ffd21a'], earth: ['মাটি', '#a0703c'] };
const BEATS = { fire: ['leaf'], leaf: ['water', 'earth'], water: ['fire'], spark: ['water'], earth: ['spark', 'fire'] };
const MOVE = { fire: 'আগুনের গোলা', water: 'জলকামান', leaf: 'পাতার ঝড়', spark: 'বজ্রাঘাত', earth: 'পাথর বৃষ্টি' };
const SPECIES = [['ফুলকি', 'fire', 0], ['জ্বালামুখ', 'fire', 1], ['ঝিনুকছানা', 'water', 2], ['ঢেউবাজ', 'water', 3], ['পাতাকুঁড়ি', 'leaf', 4], ['বাঁশবাঘ', 'leaf', 5], ['চমকপাখি', 'spark', 6], ['পাথুরে', 'earth', 7], ['কাদাবিড়াল', 'earth', 8]];
const mon = (sp, lv) => { const [name, type, look] = SPECIES[sp]; const m = { sp, name, type, look, lv, xp: 0 }; m.max = 18 + lv * 5; m.hp = m.max; return m; };
const TS = 80, MW = 30, MH = 30;
function makeMap() {
  const m = [...Array(MH)].map((_, y) => [...Array(MW)].map((_, x) => x === 0 || y === 0 || x === MW - 1 || y === MH - 1 ? 'T' : '.'));
  const blob = (cx, cy, r, ch) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (m[y]?.[x] === '.' && Math.hypot(x - cx, y - cy) < r + Math.random() * .8) m[y][x] = ch; };
  [[6, 8, 3], [20, 6, 3], [9, 20, 4], [22, 19, 3], [15, 13, 2], [25, 26, 2], [5, 26, 2]].forEach(([x, y, r]) => blob(x, y, r, ','));
  [[14, 24, 2], [26, 11, 2]].forEach(([x, y, r]) => blob(x, y, r, '~')); [[3, 14], [12, 4], [18, 16], [27, 15], [11, 27], [19, 27]].forEach(([x, y]) => blob(x, y, 1, 'T'));
  m[3][3] = 'H'; return m;
}
const GURUS = [{ x: 15, y: 3, name: 'গুরু অগ্নি', team: [[1, 5], [4, 6]], c: '#ff6a2a' }, { x: 27, y: 22, name: 'গুরু সাগর', team: [[3, 8], [6, 9], [2, 9]], c: '#2b8ff0' }, { x: 4, y: 27, name: 'মহাগুরু ধরা', team: [[7, 11], [5, 12], [8, 13]], c: '#a0703c' }];
export default function (root, api) {
  const S = stage(root, 720, 1100, { bg: '#0d2a14' }), { g, P } = S;
  let map, me, team, mode, foe, foeTeam, guru, beaten, log, wait, mvT, chooseOpen, anim;
  function reset() { map = makeMap(); me = { x: 3, y: 4, px: 3, py: 4 }; team = []; beaten = [false, false, false]; mode = 'start'; log = ''; wait = 0; mvT = 0; anim = 0; }
  const eff = (a, d) => BEATS[a]?.includes(d) ? 2 : BEATS[d]?.includes(a) ? .5 : 1;
  const lead = () => team.find(m => m.hp > 0);
  function draw(m, x, y, s, flip) { // a little monster from simple shapes
    const c = TYPES[m.type][1]; g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
    if (m.look % 3 === 0) { g.fillStyle = c; g.beginPath(); g.moveTo(-40, -30); g.lineTo(-30, -70); g.lineTo(-10, -40); g.moveTo(40, -30); g.lineTo(30, -70); g.lineTo(10, -40); g.fill(); }
    if (m.look % 3 === 1) { g.fillStyle = c; g.beginPath(); g.moveTo(45, 10); g.quadraticCurveTo(90, 0, 80, -40); g.lineTo(60, 10); g.fill(); }
    if (m.look % 3 === 2) { circle(g, -34, -40, 16, c, '#111', 3); circle(g, 34, -40, 16, c, '#111', 3); }
    g.beginPath(); g.ellipse(0, 0, 52, 46, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = '#111'; g.stroke();
    g.beginPath(); g.ellipse(0, 14, 30, 22, 0, 0, 7); g.fillStyle = '#fff6'; g.fill();
    circle(g, -16, -10, 10, '#fff', '#111', 2); circle(g, 16, -10, 10, '#fff', '#111', 2); circle(g, -13, -9, 5, '#111'); circle(g, 19, -9, 5, '#111');
    if (m.look > 4) { g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath(); g.arc(0, 8, 10, .2, Math.PI - .2); g.stroke(); } else { g.fillStyle = '#111'; g.fillRect(-6, 8, 12, 4); }
    g.restore();
  }
  function startBattle(list, gu) { foeTeam = list.map(([sp, lv]) => mon(sp, lv)); foe = foeTeam[0]; guru = gu; mode = 'battle'; log = gu !== undefined ? `${GURUS[gu].name} লড়াইয়ে ডাকলেন!` : `বুনো ${foe.name} বেরিয়ে এল!`; wait = 0; chooseOpen = false; sfx.hit(); }
  function hit(a, d, special) { const pw = special ? 13 : 8, e = special ? eff(a.type, d.type) : 1, dmg = Math.max(1, Math.round(pw * (1 + a.lv * .22) * e * rnd(.85, 1.1)));
    d.hp = Math.max(0, d.hp - dmg); anim = .3; sfx.hit(); return `${a.name}: ${special ? MOVE[a.type] : 'ধাক্কা'}! ${bn(dmg)} ক্ষতি${e > 1 ? ' (দারুণ!)' : e < 1 ? ' (কম কাজ হলো)' : ''}`; }
  function foeTurn() { const my = lead(); if (!my || foe.hp <= 0) return; log = hit(foe, my, Math.random() < .6);
    if (my.hp <= 0) { log += `\n${my.name} অজ্ঞান!`; if (!lead()) { wait = 1.6; mode = 'lost'; } } }
  function act(kind) {
    const my = lead(); if (wait > 0 || !my) return;
    if (kind === 'run') { if (guru !== undefined) { log = 'গুরুর লড়াই থেকে পালানো যায় না!'; return; } mode = 'walk'; sfx.tap(); return; }
    if (kind === 'net') { if (guru !== undefined) { log = 'গুরুর দানব ধরা যায় না!'; return; } if (team.length >= 4) { log = 'দল ভর্তি (৪টা)'; return; }
      const chance = 1 - foe.hp / foe.max * .85; if (Math.random() < chance) { foe.xp = 0; team.push(foe); sfx.win(); log = `${foe.name} ধরা পড়েছে! দলে যোগ দিল।`; mode = 'msg'; wait = 1.5; return; }
      log = 'জাল ছিঁড়ে পালাল!'; sfx.bad(); wait = .9; setTimeout(() => { foeTurn(); }, 700); return; }
    log = hit(my, foe, kind === 'special'); wait = 1;
    if (foe.hp <= 0) { const gain = foe.lv * 6; team.filter(m => m.hp > 0).forEach(m => { m.xp += m === my ? gain : gain / 2; while (m.xp >= m.lv * 10) { m.xp -= m.lv * 10; m.lv++; m.max += 5; m.hp += 5; log += `\n${m.name} লেভেল ${bn(m.lv)}!`; } });
      const nextF = foeTeam.find(f => f.hp > 0); if (nextF) { foe = nextF; log += `\nএবার আসছে ${foe.name}`; sfx.score(); return; }
      sfx.score(); log += guru !== undefined ? `\n${GURUS[guru].name}কে হারিয়েছ!` : '\nজিতেছ!'; if (guru !== undefined) beaten[guru] = true; mode = 'msg'; wait = 1.6; return; }
    setTimeout(foeTurn, 650);
  }
  function step(dx, dy) { const nx = me.x + dx, ny = me.y + dy, t = map[ny]?.[nx]; if (!t || t === 'T' || t === '~') return;
    const gi = GURUS.findIndex(gu => gu.x === nx && gu.y === ny); if (gi >= 0) { if (beaten[gi]) { log = `${GURUS[gi].name}: আবার দেখা হবে!`; return; } if (gi > 0 && !beaten[gi - 1]) { log = `${GURUS[gi].name}: আগে ${GURUS[gi - 1].name}কে হারাও!`; return; } return startBattle(GURUS[gi].team, gi); }
    me.px = me.x; me.py = me.y; me.x = nx; me.y = ny; mvT = .16; log = '';
    if (t === 'H') { team.forEach(m => m.hp = m.max); log = 'সব দানব সুস্থ হয়েছে! 💚'; sfx.score(); }
    if (t === ',' && Math.random() < .14) { const zone = Math.max(...beaten.map((b, i) => b ? i + 1 : 0)); startBattle([[Math.floor(Math.random() * SPECIES.length), clamp(Math.round(rnd(2, 5) + zone * 3), 2, 14)]]); }
  }
  reset();
  S.loop((dt) => {
    if (mode === 'start') { text(g, 'দানব বন্ধু', 360, 170, { size: 72, stroke: '#000', color: '#ffd21a' }); text(g, 'প্রথম বন্ধু বাছো', 360, 250, { size: 30 });
      [0, 2, 4].forEach((sp, i) => { const m = mon(sp, 5); draw(m, 140 + i * 220, 440, 1.1); text(g, m.name, 140 + i * 220, 530, { size: 26 }); text(g, TYPES[m.type][0], 140 + i * 220, 566, { size: 22, color: TYPES[m.type][1] });
        if (button(S, 'বাছো', 70 + i * 220, 600, 140, 60, { size: 24 })) { team = [m]; mode = 'walk'; log = 'লম্বা ঘাসে ঘুরে দানব খোঁজো। গুরু অগ্নি ওপরে অপেক্ষা করছেন।'; sfx.win(); } });
      return; }
    if (mode === 'walk') {
      mvT -= dt; if (mvT <= 0) { let dx = 0, dy = 0; if (S.keys.has('ArrowLeft') || S.keys.has('KeyA')) dx = -1; else if (S.keys.has('ArrowRight') || S.keys.has('KeyD')) dx = 1; else if (S.keys.has('ArrowUp') || S.keys.has('KeyW')) dy = -1; else if (S.keys.has('ArrowDown') || S.keys.has('KeyS')) dy = 1;
        if (P.down && P.y < 900) { const ax = P.x - 360, ay = P.y - 440; if (Math.max(Math.abs(ax), Math.abs(ay)) > 40) { if (Math.abs(ax) > Math.abs(ay)) dx = Math.sign(ax); else dy = Math.sign(ay); } }
        if (dx || dy) step(dx, dy); }
      const k = clamp(mvT / .16, 0, 1), cx = (me.x + (me.px - me.x) * k) * TS + TS / 2, cy = (me.y + (me.py - me.y) * k) * TS + TS / 2;
      g.save(); g.translate(360 - cx, 440 - cy);
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = map[y][x], X = x * TS, Y = y * TS; if (Math.abs(X - cx) > 460 || Math.abs(Y - cy) > 560) continue;
        g.fillStyle = (x + y) % 2 ? '#5fae4a' : '#58a444'; g.fillRect(X, Y, TS, TS);
        if (t === ',') { g.fillStyle = '#2f7a2a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(X + 10 + i * 18, Y + 70); g.lineTo(X + 18 + i * 18, Y + 20); g.lineTo(X + 26 + i * 18, Y + 70); g.fill(); } }
        if (t === 'T') { rrect(g, X + 32, Y + 44, 16, 30, 4, '#6b4423'); circle(g, X + 40, Y + 34, 30, '#1f5a24', '#0d2a12', 3); }
        if (t === '~') { g.fillStyle = '#3a8fe0'; g.fillRect(X, Y, TS, TS); g.strokeStyle = '#9fd3ff'; g.lineWidth = 3; g.beginPath(); g.arc(X + 30, Y + 40, 12, Math.PI, 0); g.stroke(); }
        if (t === 'H') { rrect(g, X + 8, Y + 30, 64, 46, 6, '#f5e6c8', '#111', 3); g.fillStyle = '#e5394f'; g.beginPath(); g.moveTo(X + 2, Y + 32); g.lineTo(X + 40, Y + 4); g.lineTo(X + 78, Y + 32); g.fill(); } }
      GURUS.forEach((gu, i) => { const X = gu.x * TS + 40, Y = gu.y * TS + 40; circle(g, X, Y - 18, 16, '#f2c98a', '#111', 3); rrect(g, X - 18, Y - 4, 36, 36, 10, gu.c, '#111', 3); if (beaten[i]) text(g, '✔', X, Y - 50, { size: 26, color: '#ffd21a', stroke: '#000' }); else text(g, '!', X, Y - 50, { size: 30, color: '#fff', stroke: '#000' }); });
      circle(g, cx, cy - 16, 16, '#f2c98a', '#111', 3); rrect(g, cx - 16, cy - 2, 32, 34, 10, '#ffd21a', '#111', 3); g.fillStyle = '#c81e1e'; g.fillRect(cx - 16, cy - 32, 32, 8);
      g.restore();
      rrect(g, 0, 900, 720, 200, 0, '#0d2a14'); team.forEach((m, i) => { const x = 20 + i * 176; rrect(g, x, 914, 166, 80, 14, '#1c3a22'); text(g, `${m.name} Lv${bn(m.lv)}`, x + 83, 936, { size: 18 });
        rrect(g, x + 12, 958, 142, 14, 7, '#333'); rrect(g, x + 12, 958, 142 * m.hp / m.max, 14, 7, m.hp / m.max > .3 ? '#3fbf4a' : '#e5394f'); });
      text(g, log || `গুরু জয়: ${bn(beaten.filter(Boolean).length)}/৩`, 360, 1040, { size: 22, color: '#dfe' });
      return; }
    // battle screens
    g.fillStyle = '#9ad48a'; g.fillRect(0, 0, 720, 620); g.fillStyle = '#7ab86a'; g.beginPath(); g.ellipse(520, 300, 160, 40, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(200, 560, 180, 44, 0, 0, 7); g.fill();
    anim = Math.max(0, anim - dt); const my = lead() || team[0];
    if (foe.hp > 0 || mode !== 'msg') draw(foe, 520 + (anim ? rnd(-6, 6) : 0), 240, 1.2, true); draw(my, 200, 490, 1.4);
    const bar = (m, x, y) => { rrect(g, x, y, 300, 86, 16, 'rgba(0,0,0,.7)'); text(g, `${m.name}  Lv${bn(m.lv)}`, x + 16, y + 26, { size: 22, align: 'left' }); text(g, TYPES[m.type][0], x + 284, y + 26, { size: 18, align: 'right', color: TYPES[m.type][1] });
      rrect(g, x + 16, y + 48, 268, 16, 8, '#333'); rrect(g, x + 16, y + 48, 268 * m.hp / m.max, 16, 8, m.hp / m.max > .3 ? '#3fbf4a' : '#e5394f'); text(g, `${bn(m.hp)}/${bn(m.max)}`, x + 284, y + 74, { size: 14, align: 'right' }); };
    bar(foe, 30, 40); bar(my, 390, 400);
    rrect(g, 0, 620, 720, 480, 0, '#141018'); log.split('\n').forEach((l, i) => text(g, l, 360, 660 + i * 34, { size: 24 }));
    if (wait > 0) { wait -= dt; return; }
    if (mode === 'lost') { team.forEach(m => m.hp = m.max); me.x = me.px = 3; me.y = me.py = 4; mode = 'walk'; log = 'সব দানব অজ্ঞান! ঘরে ফিরে সুস্থ হলো।'; return; }
    if (mode === 'msg') { if (beaten.every(Boolean)) { mode = 'end'; sfx.win(); api.over({ title: 'বনের সেরা দানব-বন্ধু! 🐲', text: `তিন গুরুকে হারিয়েছ। দলে ${bn(team.length)}টা দানব।`, win: true, again: reset }); return; }
      if (button(S, 'চালিয়ে যাও ▶', 210, 900, 300, 76)) { mode = 'walk'; log = ''; } return; }
    if (mode !== 'battle') return;
    if (chooseOpen) { team.forEach((m, i) => { if (button(S, `${m.name} ${bn(m.hp)}/${bn(m.max)}`, 60, 770 + i * 74, 600, 62, { size: 22, off: m.hp <= 0 || m === my })) { team.splice(i, 1); team.unshift(m); chooseOpen = false; log = `যাও ${m.name}!`; wait = .8; setTimeout(foeTurn, 600); } });
      if (button(S, 'ফিরে যাও', 260, 1070 - 50, 200, 46, { size: 20, color: '#aaa' })) chooseOpen = false; return; }
    if (button(S, 'ধাক্কা', 40, 790, 310, 76, { color: '#e8e2d0' })) act('normal');
    if (button(S, MOVE[my.type], 370, 790, 310, 76, { color: TYPES[my.type][1] })) act('special');
    if (button(S, 'জাল 🕸️', 40, 890, 200, 70, { color: '#9fd3ff', off: guru !== undefined })) act('net');
    if (button(S, 'বদলাও', 260, 890, 200, 70, { color: '#c9a7ff', off: team.filter(m => m.hp > 0).length < 2 })) chooseOpen = true;
    if (button(S, 'পালাও', 480, 890, 200, 70, { color: '#ffb3b3', off: guru !== undefined })) act('run');
  });
  return () => S.stop();
}
