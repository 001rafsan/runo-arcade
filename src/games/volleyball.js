// Volleyball: one player a side, a bouncy ball, a net. First to 15 (2 clear) wins.
import { stage, text, rrect, circle, bn, sfx, clamp, best } from '../kit.js';
export const landscape = true;
export const rules = [
  ['লক্ষ্য', 'বল জাল পার করে বটের দিকের মাটিতে ফেলো। তোমার দিকে মাটিতে পড়লে বট পয়েন্ট পায়। আগে ১৫ (২ পয়েন্টের ব্যবধানে) যে পায়, সে জেতে।'],
  ['চালানো', 'ফোনে: আঙুল যেখানে রাখো, খেলোয়াড় সেদিকে দৌড়ায়। আঙুল স্ক্রিনের ওপরের অর্ধেকে টানলে লাফ।\nকিবোর্ডে: ← → বা A D দিয়ে নড়ো, ↑ / W / Space দিয়ে লাফ।'],
  ['কৌশল', 'বল মাথার যে পাশে লাগে, বল সেদিকে ছিটকে যায়। জালের কাছে লাফিয়ে মারলে জোরে স্ম্যাশ হয়।'],
];
const W = 1280, H = 720, FLOOR = 640, NETX = 640, NETTOP = 450, PR = 56, BR = 24, GB = 1100, GP = 2600;
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#7cc6f2' }), { g, P } = S;
  let me, bot, ball, sc, serve, pause, done, flash;
  const player = x => ({ x, y: FLOOR, vx: 0, vy: 0 });
  function reset() { me = player(320); bot = player(960); sc = [0, 0]; done = false; serve = 0; newPoint(); }
  function newPoint() { me.x = 320; bot.x = 960; me.y = bot.y = FLOOR; ball = { x: serve ? 960 : 320, y: 260, vx: 0, vy: 0 }; pause = .9; }
  function point(side) { // side that scored: 0 me, 1 bot
    sc[side]++; serve = side; flash = { t: 1.2, s: side }; side ? sfx.bad() : sfx.score();
    const [a, b] = sc; if ((a >= 15 || b >= 15) && Math.abs(a - b) >= 2) { done = true; const won = a > b; if (won) best('volleyball', a - b);
      setTimeout(() => api.over({ title: won ? 'জিতেছ! 🏐' : 'বট জিতেছে', text: `স্কোর ${bn(a)} - ${bn(b)}`, win: won, again: reset }), 700); return; }
    newPoint();
  }
  function step(p, dir, jump, lo, hi, dt) {
    p.vx = dir * 620; p.x = clamp(p.x + p.vx * dt, lo + PR, hi - PR);
    if (jump && p.y >= FLOOR) p.vy = -1050; p.vy += GP * dt; p.y += p.vy * dt; if (p.y > FLOOR) { p.y = FLOOR; p.vy = 0; }
  }
  function bounce(p) { // dome-shaped player: circle centred at feet level
    const dx = ball.x - p.x, dy = ball.y - p.y, d = Math.hypot(dx, dy);
    if (d < PR + BR && dy < 8) { const nx = dx / d, ny = dy / d, rel = (ball.vx - p.vx) * nx + (ball.vy - p.vy) * ny;
      ball.x = p.x + nx * (PR + BR + .5); ball.y = p.y + ny * (PR + BR + .5);
      if (rel < 0) { ball.vx -= 1.9 * rel * nx; ball.vy -= 1.9 * rel * ny; } ball.vx += p.vx * .35; ball.vy += Math.min(0, p.vy) * .3;
      const sp = Math.hypot(ball.vx, ball.vy), lim = clamp(sp, 650, 1500); ball.vx *= lim / sp; ball.vy *= lim / sp; sfx.tap(); }
  }
  // where will the ball come down to height y? (ignores walls and net)
  function landX(y) { let { x, y: by, vx, vy } = ball; for (let i = 0; i < 240; i++) { vy += GB / 60; x += vx / 60; by += vy / 60; if (x < BR) { x = BR; vx = -vx; } if (x > W - BR) { x = W - BR; vx = -vx; } if (by > y && vy > 0) return x; } return x; }
  reset();
  S.loop((dt) => {
    // scene
    g.fillStyle = '#f0d9a0'; g.fillRect(0, FLOOR, W, H - FLOOR); g.fillStyle = '#e4c47c'; for (let x = 0; x < W; x += 80) g.fillRect(x, FLOOR + 18, 40, 6);
    circle(g, 1120, 110, 60, '#fff3b0'); g.fillStyle = '#fff'; g.globalAlpha = .7; for (const [x, y] of [[200, 120], [480, 80], [820, 150]]) { circle(g, x, y, 34, '#fff'); circle(g, x + 40, y + 6, 28, '#fff'); circle(g, x - 38, y + 8, 24, '#fff'); } g.globalAlpha = 1;
    g.fillStyle = '#222'; g.fillRect(NETX - 6, NETTOP, 12, FLOOR - NETTOP); g.fillStyle = '#fff'; g.fillRect(NETX - 9, NETTOP - 6, 18, 14);
    for (let y = NETTOP + 18; y < FLOOR; y += 22) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(NETX - 6, y, 12, 2); }
    text(g, `${bn(sc[0])}`, 520, 70, { size: 72, stroke: '#000', color: '#ffd21a' }); text(g, `${bn(sc[1])}`, 760, 70, { size: 72, stroke: '#000', color: '#ff7a7a' });
    text(g, 'তুমি', 520, 128, { size: 24, stroke: '#000' }); text(g, 'বট', 760, 128, { size: 24, stroke: '#000' });
    if (!done) {
      // you
      let dir = (S.keys.has('ArrowLeft') || S.keys.has('KeyA') ? -1 : 0) + (S.keys.has('ArrowRight') || S.keys.has('KeyD') ? 1 : 0);
      let jump = S.keys.has('ArrowUp') || S.keys.has('KeyW') || S.keys.has('Space');
      if (P.down) { const d = P.x - me.x; dir = Math.abs(d) < 14 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 60); if (P.y < H * .5) jump = true; }
      step(me, dir, jump, 0, NETX - 6, dt);
      // bot: get under the landing spot, a little on the far side so it hits the ball toward the net
      const lx = ball.x > NETX - 40 || ball.vx > 0 ? landX(FLOOR - 70) : 960, want = clamp(lx + 26, NETX + PR, W - PR);
      const bd = Math.abs(want - bot.x) < 10 ? 0 : Math.sign(want - bot.x) * Math.min(1, Math.abs(want - bot.x) / 50) * .92;
      const bj = ball.x > NETX && Math.abs(ball.x - bot.x) < 110 && ball.y < FLOOR - 140 && ball.y > FLOOR - 330 && ball.vy > -200;
      step(bot, bd, bj, NETX + 6, W, dt);
      if (pause > 0) pause -= dt; else {
        ball.vy += GB * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < BR) { ball.x = BR; ball.vx = Math.abs(ball.vx) * .9; } if (ball.x > W - BR) { ball.x = W - BR; ball.vx = -Math.abs(ball.vx) * .9; }
        if (ball.y < BR - 300) ball.vy = Math.abs(ball.vy);
        // net: a post plus its rounded top
        if (ball.y > NETTOP && Math.abs(ball.x - NETX) < BR + 6) { ball.x = ball.x < NETX ? NETX - BR - 6 : NETX + BR + 6; ball.vx = -ball.vx * .8; }
        const tx = ball.x - NETX, ty = ball.y - NETTOP, td = Math.hypot(tx, ty); if (td < BR + 8) { ball.vx = tx / td * 600; ball.vy = ty / td * 600; ball.x = NETX + tx / td * (BR + 9); ball.y = NETTOP + ty / td * (BR + 9); }
        bounce(me); bounce(bot);
        if (ball.y > FLOOR - BR) { ball.y = FLOOR - BR; point(ball.x < NETX ? 1 : 0); }
      }
    }
    // draw players
    const dome = (p, c, eye) => { g.beginPath(); g.arc(p.x, p.y, PR, Math.PI, 0); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = '#111'; g.stroke();
      const ex = p.x + eye * 22, ey = p.y - 32; circle(g, ex, ey, 11, '#fff', '#111', 2); const a = Math.atan2(ball.y - ey, ball.x - ex); circle(g, ex + Math.cos(a) * 5, ey + Math.sin(a) * 5, 5, '#111'); };
    g.fillStyle = 'rgba(0,0,0,.18)'; for (const p of [me, bot]) { g.beginPath(); g.ellipse(p.x, FLOOR + 6, PR * (1 - (FLOOR - p.y) / 600), 8, 0, 0, 7); g.fill(); }
    dome(me, '#ffd21a', 1); dome(bot, '#e5394f', -1);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(ball.x, FLOOR + 6, 20, 5, 0, 0, 7); g.fill();
    circle(g, ball.x, ball.y, BR, '#fff', '#1d3557', 4); g.strokeStyle = '#2b6fe0'; g.lineWidth = 3; g.beginPath(); g.arc(ball.x, ball.y, BR - 7, ball.x / 40, ball.x / 40 + 2); g.stroke();
    if (ball.y < 0) { text(g, '▲', ball.x, 20, { size: 30, color: '#fff', stroke: '#000' }); }
    if (flash && (flash.t -= dt) > 0) text(g, flash.s ? 'বটের পয়েন্ট' : 'তোমার পয়েন্ট!', W / 2, 260, { size: 54, stroke: '#000', color: flash.s ? '#ff8a8a' : '#ffd21a' });
    if (pause > 0 && !done && sc[0] + sc[1] === 0) text(g, 'আঙুল টেনে নড়ো, ওপরে টানলে লাফ', W / 2, 330, { size: 32, stroke: '#000' });
  });
  return () => S.stop();
}
