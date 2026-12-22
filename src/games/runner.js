// Ruin Run: an endless run along an old temple causeway. Three lanes; jump logs, slide under arches, dodge pillars.
import { stage, text, rrect, circle, bn, sfx, pick, best } from '../kit.js';
export const rules = [
  ['দৌড়', 'পুরোনো মন্দিরের পথ ধরে দৌড়াচ্ছ, পেছনে বুনো মহিষ! যত দূর যাবে তত স্কোর, পয়সা তুললে বোনাস। গতি ধীরে ধীরে বাড়ে।'],
  ['চালানো', 'আঙুল বাঁয়ে-ডানে টানলে লেন বদল, ওপরে টানলে লাফ, নিচে টানলে পিছলে নিচু হওয়া। কিবোর্ডে তীর চিহ্ন বা W A S D।'],
  ['বাধা', 'গাছের গুঁড়ি = লাফাও। পাথরের তোরণ = নিচু হও। ভাঙা স্তম্ভ = লেন বদলাও। একবার ধাক্কা খেলেই খেলা শেষ।'],
];
const W = 720, H = 1100, HOR = 300, F = 400, D = 3, CAM = 4.9, LANE = 1.6;
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#f2b46b' }), { g, P } = S;
  let lane, lx, jy, jv, slide, objs, speed, dist, coins, next, dead, sx, sy, started, tick;
  function reset() { lane = 0; lx = 0; jy = 0; jv = 0; slide = 0; objs = []; speed = 13; dist = 0; coins = 0; next = 20; dead = false; started = false; tick = 0; }
  const proj = (x, y, z) => { const s = F / (z + D); return [W / 2 + x * s, HOR + (CAM - y) * s, s]; };
  function spawn(z) {
    const kind = pick(['log', 'arch', 'block', 'block', 'coins', 'log']); const lanes = [-1, 0, 1];
    if (kind === 'block') { const free = pick(lanes); lanes.filter(l => l !== free && Math.random() < .7).forEach(l => objs.push({ k: 'block', l, z })); objs.push({ k: 'coin', l: free, z, y: .5 }); }
    else if (kind === 'coins') { const l = pick(lanes); for (let i = 0; i < 6; i++) objs.push({ k: 'coin', l, z: z + i * 2, y: .5 }); }
    else { const all = Math.random() < .5; (all ? lanes : [pick(lanes)]).forEach(l => objs.push({ k: kind, l, z })); if (kind === 'log') objs.push({ k: 'coin', l: pick(lanes), z, y: 2.1 }); }
  }
  function move(dir) { if (dir === 'L' && lane > -1) lane--; else if (dir === 'R' && lane < 1) lane++; else if (dir === 'U' && jy <= 0) { jv = 9.5; slide = 0; } else if (dir === 'D') { slide = .7; if (jy > 0) jv = -14; } else return; sfx.move(); }
  function crash() { dead = true; sfx.boom(); const sc = Math.floor(dist) + coins * 10, isBest = best('runner', sc);
    setTimeout(() => api.over({ title: 'ধাক্কা খেয়েছ!', text: `দূরত্ব ${bn(Math.floor(dist))} মি · পয়সা ${bn(coins)} · স্কোর ${bn(sc)}${isBest ? '\nনতুন সেরা!' : ''}`, win: false, again: reset }), 700); }
  reset();
  S.loop((dt, now) => {
    // sky, hills, causeway
    g.fillStyle = '#ffd59a'; g.fillRect(0, 0, W, HOR); circle(g, 520, 200, 70, '#fff1c4');
    g.fillStyle = '#5a8f4a'; g.beginPath(); g.moveTo(0, HOR); for (let x = 0; x <= W; x += 60) g.lineTo(x, HOR - 40 - Math.sin(x * .02 + 1) * 30); g.lineTo(W, HOR); g.fill();
    g.fillStyle = '#2f5d2a'; g.fillRect(0, HOR, W, H - HOR);
    const [l0, y0] = proj(-LANE * 1.6, 0, 60), [r0] = proj(LANE * 1.6, 0, 60), [l1, y1] = proj(-LANE * 1.6, 0, -2.2), [r1] = proj(LANE * 1.6, 0, -2.2);
    g.fillStyle = '#b9a07a'; g.beginPath(); g.moveTo(l0, y0); g.lineTo(r0, y0); g.lineTo(r1, y1); g.lineTo(l1, y1); g.fill();
    const off = dist % 4; for (let z = 60 - off; z > -2; z -= 4) { const [a, ya] = proj(-LANE * 1.6, 0, z), [b] = proj(LANE * 1.6, 0, z), [, yb] = proj(0, 0, z - 2); g.fillStyle = '#a68c66'; g.fillRect(a, ya, b - a, Math.max(1, yb - ya)); }
    for (const e of [-.5, .5]) { const [a, ya] = proj(e * LANE * 2, 0, 60), [b, yb] = proj(e * LANE * 2, 0, -2); g.strokeStyle = '#8f7752'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, ya); g.lineTo(b, yb); g.stroke(); }
    // side pillars of the ruins
    for (let z = 60 - (dist % 10); z > -2; z -= 10) for (const side of [-1, 1]) { const [x, y, s] = proj(side * LANE * 2.4, 0, z); rrect(g, x - .35 * s, y - 3.2 * s, .7 * s, 3.2 * s, 4, '#8a7a66', '#3a3128', 2); }
    if (!started) { text(g, 'টেনে শুরু করো', W / 2, 600, { size: 46, stroke: '#000' }); text(g, '← → লেন · ↑ লাফ · ↓ নিচু', W / 2, 670, { size: 28, stroke: '#000' }); if (P.released || S.pressedKey('ArrowUp') || S.pressedKey('Space')) started = true; }
    if (started && !dead) {
      speed = Math.min(30, 13 + dist / 120); dist += speed * dt; tick += dt;
      if (P.pressed) { sx = P.x; sy = P.y; } if (P.released && sx != null) { const dx = P.x - sx, dy = P.y - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D')); sx = null; }
      if (S.pressedKey('ArrowLeft') || S.pressedKey('KeyA')) move('L'); if (S.pressedKey('ArrowRight') || S.pressedKey('KeyD')) move('R');
      if (S.pressedKey('ArrowUp') || S.pressedKey('KeyW') || S.pressedKey('Space')) move('U'); if (S.pressedKey('ArrowDown') || S.pressedKey('KeyS')) move('D');
      jv -= 28 * dt; jy = Math.max(0, jy + jv * dt); if (jy === 0) jv = 0; slide = Math.max(0, slide - dt);
      for (const o of objs) o.z -= speed * dt; next -= speed * dt; if (next <= 0) { spawn(60); next = Math.max(9, 18 - dist / 200); }
      for (const o of objs) { if (o.hit || o.l !== lane || Math.abs(o.z) > .6) continue;
        if (o.k === 'coin') { if (Math.abs(jy - (o.y - .5)) < 1.2) { o.hit = true; coins++; sfx.tap(); } }
        else if (o.k === 'block' || (o.k === 'log' && jy < .7) || (o.k === 'arch' && slide <= 0)) { o.hit = true; crash(); } }
      objs = objs.filter(o => o.z > -3 && !(o.k === 'coin' && o.hit));
    }
    lx += (lane * LANE - lx) * Math.min(1, dt * 14);
    // objects far to near, with the runner in between
    const draw = o => { const [x, y, s] = proj(o.l * LANE, 0, o.z); if (o.z > 60 || o.z < -2.5) return;
      if (o.k === 'coin') { const [, cy] = proj(0, o.y, o.z); circle(g, x, cy, .3 * s * (.6 + .4 * Math.abs(Math.sin(now * 5 + o.z))), '#ffd21a', '#a37b00', 2); }
      if (o.k === 'log') { rrect(g, x - .75 * s, y - .5 * s, 1.5 * s, .5 * s, .25 * s, '#7a4a22', '#3b2512', 2); circle(g, x + .75 * s, y - .25 * s, .25 * s, '#c98a4b', '#3b2512', 2); }
      if (o.k === 'arch') { g.fillStyle = '#7f7a70'; g.fillRect(x - .8 * s, y - 2.6 * s, .25 * s, 2.6 * s); g.fillRect(x + .55 * s, y - 2.6 * s, .25 * s, 2.6 * s); rrect(g, x - .9 * s, y - 2.6 * s, 1.8 * s, 1.4 * s, 6, '#9a9488', '#3a3128', 2); }
      if (o.k === 'block') { rrect(g, x - .6 * s, y - 2.2 * s, 1.2 * s, 2.2 * s, 6, '#b0a490', '#3a3128', 3); g.fillStyle = '#0002'; g.fillRect(x - .6 * s, y - 1.2 * s, 1.2 * s, .12 * s); } };
    const far = objs.filter(o => o.z >= 0).sort((a, b) => b.z - a.z), near = objs.filter(o => o.z < 0);
    far.forEach(draw);
    { const [x, y, s] = proj(lx, 0, 0), [, hy] = proj(lx, jy, 0), run = Math.sin(now * 16) * (jy > 0 || slide ? 0 : 1);
      g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x, y, .45 * s, .12 * s, 0, 0, 7); g.fill();
      if (slide > 0) { rrect(g, x - .55 * s, hy - .6 * s, 1.1 * s, .5 * s, 14, '#2b6fe0', '#111', 3); circle(g, x + .45 * s, hy - .55 * s, .25 * s, '#f2c98a', '#111', 3); }
      else { g.strokeStyle = '#111'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, hy - .7 * s); g.lineTo(x - .2 * s * run, hy); g.moveTo(x, hy - .7 * s); g.lineTo(x + .2 * s * run, hy); g.stroke();
        rrect(g, x - .3 * s, hy - 1.5 * s, .6 * s, .85 * s, 14, '#2b6fe0', '#111', 3); circle(g, x, hy - 1.75 * s, .27 * s, '#f2c98a', '#111', 3); g.fillStyle = '#c81e1e'; g.fillRect(x - .27 * s, hy - 1.95 * s, .54 * s, .1 * s); } }
    near.forEach(draw);
    text(g, `${bn(Math.floor(dist))} মি`, 30, 50, { size: 40, align: 'left', stroke: '#000' }); text(g, `🪙 ${bn(coins)}`, 690, 50, { size: 36, align: 'right', stroke: '#000', color: '#ffd21a' });
  });
  return () => S.stop();
}
