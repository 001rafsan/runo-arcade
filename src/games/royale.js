// Last Stand: 20 drop onto an island, loot crates, the safe zone shrinks, the last one standing wins. Top-down.
import { stage, text, rrect, circle, button, bn, sfx, rnd, pick, clamp, best } from '../kit.js';
export const landscape = true;
export const rules = [
  ['লক্ষ্য', '২০ জন দ্বীপে নামে। বাক্স ভেঙে অস্ত্র আর ওষুধ নাও, অন্যদের হারাও। সবার শেষে যে বেঁচে থাকে, সে জেতে।'],
  ['জোন', 'নিরাপদ বৃত্তটা সময়ের সাথে ছোট হয়। বৃত্তের বাইরে থাকলে প্রাণ কমতে থাকে, তাই ভেতরে থাকো।'],
  ['চালানো (ফোন)', 'বাঁ দিকে আঙুল টেনে হাঁটো। কাছে শত্রু এলে নিজে থেকেই তাক করে গুলি চলে।'],
  ['চালানো (কম্পিউটার)', 'W A S D দিয়ে হাঁটো, মাউস দিয়ে তাক, ক্লিক করে গুলি। E বা ক্লিক দিয়ে বাক্স খোলে কাছে গেলে নিজেই।'],
  ['অস্ত্র', 'পিস্তল (শুরুতে), শটগান (কাছে জোরালো), রাইফেল (দূরে, দ্রুত)। 💊 প্রাণ ফেরায়, 🛡️ বর্ম দেয়।'],
];
const W = 1280, H = 720, MAP = 3000, FINE = matchMedia('(pointer: fine)').matches;
const GUNS = { pistol: { name: 'পিস্তল', dmg: 14, rate: .38, spd: 900, spread: .05, n: 1, range: 520 }, shotgun: { name: 'শটগান', dmg: 11, rate: .85, spd: 800, spread: .28, n: 6, range: 330 }, rifle: { name: 'রাইফেল', dmg: 13, rate: .13, spd: 1300, spread: .04, n: 1, range: 760 } };
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#1d4f6b' }), { g, P } = S;
  let ppl, me, bullets, crates, items, rocks, zone, time, done, cam, kills, joy, fx, place;
  const unit = (x, y, bot) => ({ x, y, hp: 100, armor: 0, gun: 'pistol', cd: 0, bot, ang: 0, tx: x, ty: y, think: 0, alive: true, kills: 0 });
  function reset() {
    rocks = [...Array(55)].map(() => ({ x: rnd(150, MAP - 150), y: rnd(150, MAP - 150), r: rnd(30, 70), tree: Math.random() < .6 }));
    crates = [...Array(45)].map(() => ({ x: rnd(120, MAP - 120), y: rnd(120, MAP - 120), open: false }));
    items = []; bullets = []; fx = []; ppl = [];
    me = unit(rnd(600, 2400), rnd(600, 2400), false); ppl.push(me);
    for (let i = 0; i < 19; i++) ppl.push(unit(rnd(150, MAP - 150), rnd(150, MAP - 150), true));
    zone = { x: MAP / 2, y: MAP / 2, r: MAP * .75, tx: rnd(900, 2100), ty: rnd(900, 2100), tr: MAP * .75, phase: 0, wait: 25 };
    for (const u of ppl) while (blocked(u.x, u.y, 22)) { u.x = rnd(150, MAP - 150); u.y = rnd(150, MAP - 150); }
    time = 0; done = false; kills = 0; cam = { x: me.x, y: me.y }; joy = null; place = 20;
  }
  const blocked = (x, y, r) => x < r || y < r || x > MAP - r || y > MAP - r || rocks.some(o => Math.hypot(o.x - x, o.y - y) < o.r + r);
  function shoot(u, ang) { const gun = GUNS[u.gun]; if (u.cd > 0) return; u.cd = gun.rate; for (let i = 0; i < gun.n; i++) { const a = ang + rnd(-gun.spread, gun.spread); bullets.push({ x: u.x + Math.cos(ang) * 24, y: u.y + Math.sin(ang) * 24, vx: Math.cos(a) * gun.spd, vy: Math.sin(a) * gun.spd, owner: u, dmg: gun.dmg, life: gun.range / gun.spd }); }
    if (Math.hypot(u.x - me.x, u.y - me.y) < 700) sfx.tap(); }
  function damage(u, d, from) { if (!u.alive) return; const a = Math.min(u.armor, d * .6); u.armor -= a; u.hp -= d - a; if (u === me) sfx.hit();
    if (u.hp <= 0) { u.alive = false; place = ppl.filter(p => p.alive).length + 1; if (from) { from.kills++; if (from === me) { kills++; sfx.score(); } }
      fx.push({ x: u.x, y: u.y, t: 1.2, s: from === me ? 'হারালে!' : '' }); if (u.gun !== 'pistol') items.push({ x: u.x, y: u.y, k: u.gun }); items.push({ x: u.x + 20, y: u.y + 10, k: 'med' }); } }
  function finish(won) { if (done) return; done = true; const pl = won ? 1 : place; best('royale', kills);
    setTimeout(() => api.over({ title: won ? 'শেষ পর্যন্ত টিকে গেলে! 🏆' : `তুমি ${bn(pl)} নম্বরে`, text: `হারিয়েছ ${bn(kills)} জনকে · টিকেছিলে ${bn(Math.floor(time))} সেকেন্ড`, win: won, again: reset }), 900); }
  function moveUnit(u, dx, dy, sp, dt) { const l = Math.hypot(dx, dy); if (!l) return; dx /= l; dy /= l; const nx = u.x + dx * sp * dt, ny = u.y + dy * sp * dt; if (!blocked(nx, u.y, 18)) u.x = nx; if (!blocked(u.x, ny, 18)) u.y = ny; }
  function botAI(b, dt) {
    b.think -= dt; const alive = ppl.filter(p => p.alive && p !== b); let foe = null, fd = 1e9; for (const p of alive) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < fd) { fd = d; foe = p; } }
    const gun = GUNS[b.gun], outside = Math.hypot(b.x - zone.x, b.y - zone.y) > zone.r - 60;
    if (b.think <= 0) { b.think = rnd(.6, 1.4);
      if (outside) { b.tx = zone.x + rnd(-150, 150); b.ty = zone.y + rnd(-150, 150); }
      else if (foe && fd < gun.range * 1.1) { const a = Math.atan2(b.y - foe.y, b.x - foe.x) + pick([-1.2, 1.2]); b.tx = b.x + Math.cos(a) * 160; b.ty = b.y + Math.sin(a) * 160; }
      else { const c = crates.filter(c => !c.open).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (c && Math.random() < .7) { b.tx = c.x; b.ty = c.y; } else { b.tx = b.x + rnd(-400, 400); b.ty = b.y + rnd(-400, 400); } } }
    if (Math.hypot(b.tx - b.x, b.ty - b.y) > 20) moveUnit(b, b.tx - b.x, b.ty - b.y, 175, dt);
    if (foe && fd < gun.range * .95) { b.ang = Math.atan2(foe.y - b.y, foe.x - b.x) + rnd(-.12, .12); if (Math.random() < .5) shoot(b, b.ang); }
  }
  reset();
  S.loop((dt) => {
    if (!done) {
      time += dt;
      // zone: wait, then shrink toward the next circle
      zone.wait -= dt; if (zone.wait <= 0) { const k = Math.min(1, dt * .12); zone.x += (zone.tx - zone.x) * k; zone.y += (zone.ty - zone.y) * k; zone.r += (zone.tr - zone.r) * k;
        if (Math.abs(zone.r - zone.tr) < 4) { zone.phase++; zone.tr = Math.max(60, zone.tr * .55); const a = rnd(7), d = rnd(0, zone.r - zone.tr); zone.tx = zone.x + Math.cos(a) * d; zone.ty = zone.y + Math.sin(a) * d; zone.wait = Math.max(8, 22 - zone.phase * 3); } }
      if (zone.phase === 0 && zone.wait > 0 && zone.tr === zone.r) { zone.tr = MAP * .42; }
      // you
      let dx = (S.keys.has('KeyD') || S.keys.has('ArrowRight') ? 1 : 0) - (S.keys.has('KeyA') || S.keys.has('ArrowLeft') ? 1 : 0), dy = (S.keys.has('KeyS') || S.keys.has('ArrowDown') ? 1 : 0) - (S.keys.has('KeyW') || S.keys.has('ArrowUp') ? 1 : 0);
      if (!FINE && P.pressed && P.x < W * .45) joy = { x: P.x, y: P.y }; if (!P.down) joy = null;
      if (joy) { dx = P.x - joy.x; dy = P.y - joy.y; if (Math.hypot(dx, dy) < 10) dx = dy = 0; }
      if (me.alive) { moveUnit(me, dx, dy, 220, dt);
        const foes = ppl.filter(p => p.alive && p !== me && Math.hypot(p.x - me.x, p.y - me.y) < GUNS[me.gun].range).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
        const mouseAim = FINE; if (mouseAim) me.ang = Math.atan2(P.y + cam.y - H / 2 - me.y, P.x + cam.x - W / 2 - me.x);
        if (joy || !mouseAim) { if (foes[0]) { me.ang = Math.atan2(foes[0].y - me.y, foes[0].x - me.x); shoot(me, me.ang); } else if (dx || dy) me.ang = Math.atan2(dy, dx); }
        else if (P.down) shoot(me, me.ang);
        for (const c of crates) if (!c.open && Math.hypot(c.x - me.x, c.y - me.y) < 50) openCrate(c);
        for (const it of items) if (!it.taken && Math.hypot(it.x - me.x, it.y - me.y) < 40) take(me, it); }
      for (const b of ppl) { b.cd -= dt; if (!b.alive) continue; if (b.bot) { botAI(b, dt); for (const c of crates) if (!c.open && Math.hypot(c.x - b.x, c.y - b.y) < 45) openCrate(c); for (const it of items) if (!it.taken && Math.hypot(it.x - b.x, it.y - b.y) < 36) take(b, it); }
        if (Math.hypot(b.x - zone.x, b.y - zone.y) > zone.r) damage(b, (4 + zone.phase * 3) * dt, null); }
      for (const bl of bullets) { bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.life -= dt; if (rocks.some(o => Math.hypot(o.x - bl.x, o.y - bl.y) < o.r)) bl.life = 0;
        for (const p of ppl) if (p.alive && p !== bl.owner && Math.hypot(p.x - bl.x, p.y - bl.y) < 20) { damage(p, bl.dmg, bl.owner); bl.life = 0; break; } }
      bullets = bullets.filter(b => b.life > 0); items = items.filter(i => !i.taken);
      if (!me.alive) finish(false); else if (ppl.filter(p => p.alive).length === 1) finish(true);
    }
    function openCrate(c) { c.open = true; items.push({ x: c.x + rnd(-20, 20), y: c.y + rnd(-20, 20), k: pick(['shotgun', 'rifle', 'rifle', 'med', 'med', 'armor']) }); }
    function take(u, it) { if (it.k === 'med') { if (u.hp >= 100) return; u.hp = Math.min(100, u.hp + 40); } else if (it.k === 'armor') { if (u.armor >= 50) return; u.armor = 50; } else { if (u.gun === it.k) return; if (u.gun !== 'pistol') items.push({ x: u.x - 30, y: u.y, k: u.gun }); u.gun = it.k; }
      it.taken = true; if (u === me) { sfx.score(); fx.push({ x: me.x, y: me.y - 40, t: 1, s: it.k === 'med' ? '+প্রাণ' : it.k === 'armor' ? '+বর্ম' : GUNS[it.k].name }); } }
    // draw world
    cam.x += (me.x - cam.x) * Math.min(1, dt * 8); cam.y += (me.y - cam.y) * Math.min(1, dt * 8);
    g.save(); g.translate(W / 2 - cam.x, H / 2 - cam.y);
    g.fillStyle = '#e8d49a'; g.beginPath(); g.roundRect(-60, -60, MAP + 120, MAP + 120, 200); g.fill(); g.fillStyle = '#6aa84f'; g.beginPath(); g.roundRect(0, 0, MAP, MAP, 160); g.fill();
    g.fillStyle = '#5e9a45'; for (let x = 0; x < MAP; x += 200) for (let y = (x / 200 % 2) * 100; y < MAP; y += 200) g.fillRect(x, y, 100, 100);
    for (const c of crates) if (!c.open) { rrect(g, c.x - 20, c.y - 20, 40, 40, 6, '#c98a4b', '#3b2512', 3); g.strokeStyle = '#3b2512'; g.beginPath(); g.moveTo(c.x - 20, c.y - 20); g.lineTo(c.x + 20, c.y + 20); g.stroke(); }
    for (const it of items) { circle(g, it.x, it.y, 18, '#fff', '#111', 2); text(g, it.k === 'med' ? '💊' : it.k === 'armor' ? '🛡️' : it.k === 'rifle' ? 'R' : 'S', it.x, it.y + 1, { size: 18, color: '#111' }); }
    for (const p of ppl) if (p.alive) { const mine = p === me; g.save(); g.translate(p.x, p.y); g.rotate(p.ang); g.fillStyle = '#222'; g.fillRect(10, -5, p.gun === 'rifle' ? 34 : p.gun === 'shotgun' ? 28 : 20, 10); g.restore();
      circle(g, p.x, p.y, 18, mine ? '#ffd21a' : '#e5394f', '#111', 3); if (p.armor > 0) circle(g, p.x, p.y, 22, null, '#9fd3ff', 3);
      if (!mine) { rrect(g, p.x - 20, p.y - 34, 40, 6, 3, '#000a'); rrect(g, p.x - 20, p.y - 34, 40 * Math.max(0, p.hp) / 100, 6, 3, '#3fbf4a'); } }
    g.fillStyle = '#ffe08a'; for (const b of bullets) g.fillRect(b.x - 3, b.y - 3, 6, 6);
    for (const o of rocks) { if (o.tree) { circle(g, o.x, o.y, o.r, '#2f6b2a', '#173d15', 4); circle(g, o.x - o.r * .3, o.y - o.r * .3, o.r * .45, '#3f8a38'); } else circle(g, o.x, o.y, o.r, '#8f8f9a', '#4a4a55', 4); }
    // storm outside the zone
    g.fillStyle = 'rgba(120,40,160,.35)'; g.beginPath(); g.rect(-3000, -3000, MAP + 6000, MAP + 6000); g.arc(zone.x, zone.y, zone.r, 0, 7, true); g.fill('evenodd');
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(zone.x, zone.y, zone.r, 0, 7); g.stroke(); if (zone.wait > 0) { g.setLineDash([16, 12]); g.beginPath(); g.arc(zone.tx, zone.ty, zone.tr, 0, 7); g.stroke(); g.setLineDash([]); }
    fx = fx.filter(f => (f.t -= dt) > 0); fx.forEach(f => text(g, f.s || '💥', f.x, f.y - (1.2 - f.t) * 40, { size: 24, stroke: '#000', color: '#ffd21a' }));
    g.restore();
    // hud
    rrect(g, 20, 20, 300, 74, 14, 'rgba(0,0,0,.55)'); rrect(g, 36, 34, 268, 18, 9, '#333'); rrect(g, 36, 34, 268 * Math.max(0, me.hp) / 100, 18, 9, me.hp > 35 ? '#3fbf4a' : '#e5394f');
    if (me.armor) rrect(g, 36, 58, 268 * me.armor / 100 * 2, 8, 4, '#9fd3ff'); text(g, GUNS[me.gun].name, 36, 80, { size: 18, align: 'left' });
    text(g, `বেঁচে আছে ${bn(ppl.filter(p => p.alive).length)} · হারিয়েছ ${bn(kills)}`, W - 24, 44, { size: 26, align: 'right', stroke: '#000' });
    const out = Math.hypot(me.x - zone.x, me.y - zone.y) > zone.r; text(g, out ? 'জোনের বাইরে! ভেতরে যাও' : zone.wait > 0 ? `জোন ছোট হবে ${bn(Math.ceil(zone.wait))} সেকেন্ডে` : 'জোন ছোট হচ্ছে!', W - 24, 80, { size: 22, align: 'right', stroke: '#000', color: out ? '#ff8a8a' : '#fff' });
    // minimap
    const mm = 150, mx = W - mm - 20, my = H - mm - 20; rrect(g, mx, my, mm, mm, 10, 'rgba(0,0,0,.5)'); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(mx + zone.x / MAP * mm, my + zone.y / MAP * mm, zone.r / MAP * mm, 0, 7); g.stroke(); circle(g, mx + me.x / MAP * mm, my + me.y / MAP * mm, 4, '#ffd21a');
    if (joy) { circle(g, joy.x, joy.y, 60, 'rgba(255,255,255,.12)', '#fff6', 3); const a = Math.atan2(P.y - joy.y, P.x - joy.x), d = Math.min(50, Math.hypot(P.x - joy.x, P.y - joy.y)); circle(g, joy.x + Math.cos(a) * d, joy.y + Math.sin(a) * d, 24, '#fff8'); }
    if (time < 5) text(g, 'বাক্সের কাছে যাও, অস্ত্র নাও!', W / 2, 140, { size: 32, stroke: '#000' });
  });
  return () => S.stop();
}
