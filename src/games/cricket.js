// Cricket: chase a target in 2 overs. The ball comes down the pitch; tap (or Space) as it reaches the bat.
import { stage, text, rrect, circle, button, bn, sfx, rnd, pick, best } from '../kit.js';
export const rules = [
  ['লক্ষ্য', '২ ওভারে (১২ বল) টার্গেট রান তাড়া করো। ৩ উইকেট পড়লে অল আউট।'],
  ['ব্যাট', 'বল ব্যাটের কাছে এলে স্ক্রিনে চাপো বা Space দাও। ঠিক সময়ে মারলে চার-ছক্কা, একটু আগে-পরে হলে ১-২ রান, অনেক ভুল হলে মিস।'],
  ['দিক', 'চাপার সময় আঙুল বাঁয়ে বা ডানে টানলে সেই দিকে মারো (কিবোর্ডে ← →)। ফিল্ডার যেদিকে কম, সেদিকে মারলে ক্যাচ কম হয়।'],
  ['আউট', 'স্টাম্পের দিকের বল মিস করলে বোল্ড। বাজে টাইমিংয়ে বল উঠে গেলে ক্যাচ আউট হতে পারে।'],
];
const SHOT = { perfect: [[6, .45], [4, .45], [2, .1]], good: [[4, .3], [2, .35], [1, .3], ['c', .05]], edge: [[1, .4], [0, .3], ['c', .3]] };
const roll = t => { let r = Math.random(); for (const [v, p] of t) { if ((r -= p) <= 0) return v; } return t[0][0]; };
export default function (root, api) {
  const S = stage(root, 720, 1100, { bg: '#1d6b35' }), { g, P } = S;
  let runs, balls, wkts, target, ball, swing, msg, msgT, done, lastBalls, aim = 0, started = false;
  const MAXB = 12;
  function reset() { runs = 0; balls = 0; wkts = 0; target = 18 + Math.floor(rnd(14)); ball = null; swing = 0; msg = ''; done = false; lastBalls = []; nextBall(1.4); }
  function nextBall(wait = 1.1) { ball = { t: -wait, speed: rnd(.85, 1.25), line: pick([-1, 0, 0, 1]), len: rnd(.8, 1), hit: null, stump: Math.random() < .55 }; }
  reset();
  const say = (m, c = '#fff') => { msg = m; msgT = 1.6; msgC = c; }; let msgC = '#fff';
  function finish(r) {
    lastBalls.push(r); balls++;
    if (runs >= target) return end(true); if (wkts >= 3 || balls >= MAXB) return end(false); setTimeout(() => !done && nextBall(), 900);
  }
  function end(won) { done = true; const isBest = best('cricket', runs); setTimeout(() => api.over({ title: won ? 'ম্যাচ জিতেছ! 🏆' : 'হেরে গেছ', text: `${bn(runs)}/${bn(wkts)} (${bn(Math.floor(balls / 6))}.${bn(balls % 6)} ওভার), টার্গেট ${bn(target)}${isBest ? '\nনতুন সেরা রান!' : ''}`, win: won, again: reset }), 900); }
  function hitNow() {
    if (!ball || ball.hit || ball.t < .55 || swing > 0) return; swing = .35;
    const d = Math.abs(ball.t - 1), q = d < .045 ? 'perfect' : d < .11 ? 'good' : d < .2 ? 'edge' : null;
    if (!q) return; // missed; the ball goes on
    let r = roll(SHOT[q]); const toward = aim || pick([-1, 1]), crowded = ball.line === toward && q !== 'perfect';
    if (r === 'c' || (crowded && Math.random() < .25)) { ball.hit = { vx: toward * 300, vy: -900, out: true }; wkts++; sfx.hit(); say('ক্যাচ আউট!', '#ff6a6a'); return finish('W'); }
    ball.hit = { vx: toward * rnd(200, 420) + ball.line * 60, vy: -rnd(700, 1100) * (r >= 4 ? 1.3 : .8), r };
    runs += r; sfx.score(); say(r === 6 ? 'ছক্কা!' : r === 4 ? 'চার!' : r ? `${bn(r)} রান` : 'ডট বল', r >= 4 ? '#ffd21a' : '#fff'); finish(r);
  }
  S.loop((dt) => {
    // field
    g.fillStyle = '#237a3d'; for (let i = 0; i < 12; i++) if (i % 2) g.fillRect(0, i * 100, 720, 100);
    rrect(g, 250, 120, 220, 860, 10, '#c9b27a'); g.fillStyle = '#fff'; g.fillRect(240, 860, 240, 6); g.fillRect(240, 230, 240, 6);
    // stumps
    for (const x of [340, 360, 380]) { g.fillStyle = '#f5f0e0'; g.fillRect(x - 4, 880, 8, 70); g.fillRect(x - 4, 150, 8, 40); }
    // bowler
    circle(g, 360, 120, 28, '#2b6fe0', '#111', 3);
    text(g, `${bn(runs)}/${bn(wkts)}`, 30, 40, { size: 44, align: 'left', stroke: '#000' });
    text(g, `ওভার ${bn(Math.floor(balls / 6))}.${bn(balls % 6)}/২ · টার্গেট ${bn(target)}`, 30, 90, { size: 26, align: 'left', stroke: '#000' });
    text(g, `দরকার ${bn(Math.max(0, target - runs))} রান ${bn(MAXB - balls)} বলে`, 690, 40, { size: 26, align: 'right', stroke: '#000', color: '#ffd21a' });
    lastBalls.slice(-6).forEach((r, i) => { circle(g, 520 + i * 32, 86, 14, r === 'W' ? '#e5394f' : r >= 4 ? '#ffd21a' : '#fff'); text(g, r === 'W' ? 'W' : bn(r), 520 + i * 32, 87, { size: 16, color: '#111' }); });
    if (!started) { text(g, 'বল এলে চাপো!', 360, 560, { size: 44, stroke: '#000' }); if (P.released) started = true; return; }
    // aim
    if (S.keys.has('ArrowLeft')) aim = -1; else if (S.keys.has('ArrowRight')) aim = 1; else if (!P.down) aim = 0;
    if (P.pressed) { startX = P.x; } if (P.down && startX !== null) aim = P.x - startX < -40 ? -1 : P.x - startX > 40 ? 1 : 0;
    if (P.pressed || S.pressedKey('Space')) hitNow(); if (P.released) startX = null;
    // batter
    const bx = 360 + 46, by = 890; swing = Math.max(0, swing - dt);
    circle(g, bx, by - 40, 24, '#f2c98a', '#111', 3); rrect(g, bx - 22, by - 18, 44, 60, 12, '#fff', '#111', 3);
    g.save(); g.translate(bx - 20, by); g.rotate(swing > 0 ? -2.2 * (swing / .35) + .4 + aim * .3 : .4); rrect(g, -6, -6, 14, 90, 6, '#d9a45a', '#111', 3); g.restore();
    if (aim) text(g, aim < 0 ? '◀' : '▶', 360 + aim * 150, 990, { size: 50, color: '#ffd21a' });
    // ball
    if (ball && !done || ball?.hit) {
      ball.t += dt * ball.speed * .8;
      if (ball.hit) { const h = ball.hit; h.x = (h.x ?? 360 + ball.line * 34) + h.vx * dt; h.y = (h.y ?? 860) + h.vy * dt; h.vy += 500 * dt; h.s = (h.s ?? 1) + dt * (h.r >= 6 ? 1.2 : .3);
        circle(g, h.x, h.y, 10 * h.s, '#c81e1e', '#fff', 2); if (h.y > 1200 || h.y < -100) ball = null; }
      else if (ball.t > 0) {
        const k = Math.min(1.25, ball.t), y = 150 + k * 720, bounce = k > ball.len ? (k - ball.len) * 120 : 0, x = 360 + ball.line * 34 * k;
        circle(g, x + 6, y + 8, 10, 'rgba(0,0,0,.3)'); circle(g, x, y - (k < ball.len ? Math.sin(k / ball.len * Math.PI) * 30 : bounce * .3), 11, '#c81e1e', '#fff', 2);
        if (ball.t > 1.22) { if (ball.stump && ball.line === 0 || ball.stump && Math.random() < .3) { wkts++; sfx.bad(); say('বোল্ড!', '#ff6a6a'); ball = null; finish('W'); } else { say('মিস', '#ddd'); ball = null; finish(0); } }
      }
    }
    if (msgT > 0) { msgT -= dt; text(g, msg, 360, 520, { size: 72, color: msgC, stroke: '#000' }); }
  });
  let startX = null;
  return () => S.stop();
}
