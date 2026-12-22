// Gulti: pull the slingshot, knock down the towers, catch the mango thieves hiding in them.
import { stage, text, rrect, circle, button, bn, sfx, clamp, best } from '../kit.js';
export const landscape = true;
export const rules = [
  ['গল্প', 'চোরেরা বাগানের সব আম চুরি করে কাঠ-ইট-কাচের টাওয়ারে লুকিয়েছে। গুলতি দিয়ে টাওয়ার ভেঙে সব চোরকে ধরো।'],
  ['গুলতি', 'গুলতির ঢিল আঙুলে টেনে পেছনে আনো, দিক আর জোর ঠিক করে ছেড়ে দাও। যত বেশি টানবে, তত জোরে যাবে।'],
  ['স্তর', 'প্রতি স্তরে ৪টা ঢিল। সব চোর ধরলে পরের স্তর। বেঁচে যাওয়া ঢিল বোনাস পয়েন্ট দেয়। ৬টা স্তর।'],
  ['জিনিস', 'কাচ সহজে ভাঙে, কাঠ মাঝারি, ইট শক্ত। নিচের খুঁটি ভাঙলে ওপরের সব পড়ে যায়।'],
];
const W = 1280, H = 720, GY = 640, SX = 190, SY = 500, MAT = { glass: ['#a5e8ff', 60, .6], wood: ['#c98a4b', 140, 1], stone: ['#8f8f9a', 320, 2.2] };
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#8fd3ff' }), { g, P } = S;
  let lvl = 0, bodies, stone, shots, drag, score, state, settle, parts;
  function build(n) {
    const b = [], mats = ['wood', 'glass', 'wood', 'stone', 'glass', 'stone'], m = mats[n % 6];
    const box = (x, y, w, h, mat, thief) => b.push({ x, y, w, h, vx: 0, vy: 0, mat, hp: thief ? 40 : MAT[mat][1], m: thief ? .6 : w * h / 3000 * MAT[mat][2], thief });
    const towers = Math.min(3, 1 + Math.floor(n / 2)), floors = 2 + (n % 2) + (n >= 4 ? 1 : 0);
    for (let t = 0; t < towers; t++) { const x0 = 760 + t * 170 - (towers - 1) * 20; let y = GY;
      for (let f = 0; f < floors; f++) { const mat = f === floors - 1 && n % 2 ? 'glass' : m; box(x0, y - 90, 20, 90, mat); box(x0 + 110, y - 90, 20, 90, mat);
        if (f === 0 || (f === floors - 2 && t % 2 === 0)) box(x0 + 40, y - 46, 46, 46, 'wood', true); box(x0 - 10, y - 110, 150, 20, mat); y -= 110; }
      box(x0 + 45, y - 46, 46, 46, 'wood', true); }
    return b;
  }
  function load(n) { lvl = n; bodies = build(n); shots = 4; stone = null; drag = false; state = 'aim'; settle = 0; parts = []; if (!n) score = 0; }
  const thieves = () => bodies.filter(b => b.thief && b.hp > 0).length;
  function hurt(b, amount) { if (amount <= 0 || b.hp <= 0) return; b.hp -= amount; if (b.hp <= 0) { score += b.thief ? 1000 : 100; (b.thief ? sfx.score : sfx.hit)();
    for (let i = 0; i < 8; i++) parts.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vx: (Math.random() - .5) * 400, vy: -Math.random() * 400, t: .8, c: b.thief ? '#ffd21a' : MAT[b.mat][0] }); } }
  function physics(dt) {
    const live = bodies.filter(b => b.hp > 0);
    for (const b of live) { b.vy += 1400 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y + b.h > GY) { if (b.vy > 420) hurt(b, (b.vy - 420) * .25); b.y = GY - b.h; b.vy = 0; b.vx *= .8; } }
    for (let it = 0; it < 4; it++) for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], c = live[j], ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x), oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
      if (ox <= 0 || oy <= 0) continue; const ia = 1 / a.m, ic = 1 / c.m, s = ia + ic;
      if (oy < ox) { const top = a.y < c.y ? a : c, bot = top === a ? c : a, rv = top.vy - bot.vy; if (it === 0 && rv > 380) { hurt(top, (rv - 380) * .2); hurt(bot, (rv - 380) * .2); }
        const it2 = 1 / top.m, ib = 1 / bot.m; top.y -= oy * it2 / s; bot.y += oy * ib / s; const v = (top.vy * top.m + bot.vy * bot.m) / (top.m + bot.m); top.vy = Math.min(top.vy, v); bot.vy = Math.max(bot.vy, v); top.vx = top.vx * .9 + bot.vx * .1; }
      else { const l = a.x < c.x ? a : c, r = l === a ? c : a, rv = l.vx - r.vx; l.x -= ox * (1 / l.m) / s; r.x += ox * (1 / r.m) / s; if (rv > 0) { const v = (l.vx * l.m + r.vx * r.m) / (l.m + r.m); l.vx = v; r.vx = v; } }
    }
    for (const b of live) if (b.x < 300 || b.x > W + 60) b.hp = 0;
  }
  function stoneStep(dt) {
    const s = stone; s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.t += dt;
    for (const b of bodies) { if (b.hp <= 0) continue; const cx = clamp(s.x, b.x, b.x + b.w), cy = clamp(s.y, b.y, b.y + b.h), dx = s.x - cx, dy = s.y - cy, d = Math.hypot(dx, dy);
      if (d < 18) { const sp = Math.hypot(s.vx, s.vy); hurt(b, sp * .22 / (b.thief ? .5 : 1)); const nx = d ? dx / d : -1, ny = d ? dy / d : 0;
        if (b.hp > 0) { b.vx += s.vx * 4 / b.m * .1; b.vy += s.vy * .2 / b.m * .1; const vn = s.vx * nx + s.vy * ny; s.vx -= 1.5 * vn * nx; s.vy -= 1.5 * vn * ny; s.vx *= .55; s.vy *= .55; s.x = cx + nx * 18.5; s.y = cy + ny * 18.5; }
        else { s.vx *= .7; s.vy *= .7; } } }
    if (s.y > GY - 16) { s.y = GY - 16; s.vy *= -.3; s.vx *= .7; }
    if (s.x > W + 100 || s.t > 6 || (Math.hypot(s.vx, s.vy) < 25 && s.y > GY - 20)) { stone = null; state = 'settle'; settle = 1.6; }
  }
  load(0);
  S.loop((dt) => {
    // scenery
    g.fillStyle = '#bfe7ff'; g.fillRect(0, 380, W, 260); g.fillStyle = '#7ab65a'; for (let x = 0; x < W; x += 160) { g.beginPath(); g.arc(x + 80, 640, 140, Math.PI, 0); g.fill(); }
    g.fillStyle = '#4e8f39'; g.fillRect(0, GY, W, H - GY); g.fillStyle = '#3f7a2e'; g.fillRect(0, GY, W, 8);
    // mango tree, now empty
    rrect(g, 40, 360, 30, 280, 8, '#6b4423'); circle(g, 55, 340, 90, '#2f7a3a'); circle(g, 10, 380, 60, '#2f7a3a'); circle(g, 110, 380, 60, '#2f7a3a');
    text(g, `স্তর ${bn(lvl + 1)}/৬`, 30, 40, { size: 30, align: 'left', stroke: '#000' }); text(g, `স্কোর ${bn(score)}`, W - 30, 40, { size: 30, align: 'right', stroke: '#000', color: '#ffd21a' });
    for (let i = 0; i < shots; i++) circle(g, 40 + i * 34, 86, 12, '#6b6b75', '#111', 2);
    // bodies
    if (state !== 'won') physics(dt);
    for (const b of bodies) { if (b.hp <= 0) continue;
      if (b.thief) { circle(g, b.x + b.w / 2, b.y + b.h / 2, b.w / 2, '#f2c98a', '#111', 3); g.fillStyle = '#111'; g.fillRect(b.x + 4, b.y + b.h / 2 - 9, b.w - 8, 10); circle(g, b.x + b.w / 2 - 9, b.y + b.h / 2 - 4, 4, '#fff'); circle(g, b.x + b.w / 2 + 9, b.y + b.h / 2 - 4, 4, '#fff');
        if (b.hp < 40) text(g, '😵', b.x + b.w / 2, b.y - 8, { size: 16 }); continue; }
      const [c, hp] = MAT[b.mat]; rrect(g, b.x, b.y, b.w, b.h, 3, c, '#2a1d12', 2); if (b.hp < hp * .5) { g.strokeStyle = '#0006'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x + 3, b.y + 3); g.lineTo(b.x + b.w - 3, b.y + b.h - 3); g.stroke(); } }
    parts = parts.filter(p => (p.t -= dt) > 0); parts.forEach(p => { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.fillStyle = p.c; g.fillRect(p.x, p.y, 7, 7); });
    // slingshot
    g.lineCap = 'round'; g.strokeStyle = '#6b4423'; g.lineWidth = 16; g.beginPath(); g.moveTo(SX, GY); g.lineTo(SX, SY + 40); g.lineTo(SX - 30, SY - 10); g.moveTo(SX, SY + 40); g.lineTo(SX + 30, SY - 10); g.stroke();
    let ax = SX, ay = SY;
    if (state === 'aim') {
      if (P.pressed && Math.hypot(P.x - SX, P.y - SY) < 160) drag = true;
      if (drag) { const dx = P.x - SX, dy = P.y - SY, d = Math.hypot(dx, dy), k = Math.min(1, 140 / (d || 1)); ax = SX + dx * k; ay = SY + dy * k;
        const vx = (SX - ax) * 7.2, vy = (SY - ay) * 7.2; g.fillStyle = '#fff'; for (let i = 1; i < 14; i++) { const t = i * .07; circle(g, ax + vx * t, ay + vy * t + 450 * t * t, 4, 'rgba(255,255,255,.8)'); }
        if (P.released) { drag = false; if (d > 20) { stone = { x: ax, y: ay, vx, vy, t: 0 }; shots--; state = 'fly'; sfx.move(); } } }
      g.strokeStyle = '#3b2512'; g.lineWidth = 5; g.beginPath(); g.moveTo(SX - 30, SY - 10); g.lineTo(ax, ay); g.lineTo(SX + 30, SY - 10); g.stroke();
      circle(g, ax, ay, 16, '#6b6b75', '#111', 3);
      if (!drag && shots === 4 && lvl === 0) text(g, 'ঢিল টেনে ছাড়ো ➜', SX + 60, SY - 110, { size: 28, stroke: '#000' });
    } else { g.strokeStyle = '#3b2512'; g.lineWidth = 5; g.beginPath(); g.moveTo(SX - 30, SY - 10); g.lineTo(SX + 30, SY - 10); g.stroke(); }
    if (stone) { stoneStep(dt); if (stone) circle(g, stone.x, stone.y, 16, '#6b6b75', '#111', 3); }
    if (state === 'settle' && (settle -= dt) <= 0) {
      if (!thieves()) { score += shots * 500; state = 'won'; sfx.win(); }
      else if (!shots) { state = 'lost'; sfx.lose(); best('gulti', score); api.over({ title: 'চোর পালিয়ে গেল', text: `স্তর ${bn(lvl + 1)} এ থামলে · স্কোর ${bn(score)}`, win: false, again: () => load(0) }); }
      else state = 'aim';
    }
    if (state === 'fly' || state === 'settle') if (!thieves() && state === 'fly') { /* wait for the stone to stop */ }
    if (state === 'won') { rrect(g, 390, 200, 500, 260, 30, 'rgba(0,0,0,.75)'); text(g, 'সব চোর ধরা পড়েছে!', 640, 260, { size: 38, color: '#ffd21a' }); text(g, `স্কোর ${bn(score)}`, 640, 320, { size: 30 });
      if (lvl < 5) { if (button(S, 'পরের স্তর ▶', 520, 370, 240, 66)) load(lvl + 1); }
      else { best('gulti', score); state = 'done'; api.over({ title: 'বাগান রক্ষা! 🥭', text: `সব ৬ স্তর শেষ · স্কোর ${bn(score)}`, win: true, again: () => load(0) }); } }
  });
  return () => S.stop();
}
