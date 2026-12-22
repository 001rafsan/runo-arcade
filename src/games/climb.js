// Dhol Climb: a man stuck in a big dhol climbs a mountain with only a bamboo pole. Fall, and you lose the height.
import { stage, text, rrect, circle, bn, sfx, clamp, best } from '../kit.js';
export const landscape = true;
export const rules = [
  ['গল্প', 'মেলার ঢোলি বাবুল ঢোলের ভেতর আটকে গেছে। হাতে শুধু একটা বাঁশ। পাহাড়ের চূড়ায় উঠলে মুক্তি।'],
  ['চালানো', 'বাঁশের মাথা তোমার আঙুল (বা মাউস) যেদিকে, সেদিকে যায়। বাঁশ পাথরে ঠেকিয়ে আঙুল সরালে ঢোল উল্টো দিকে সরে। যেমন: বাঁশ মাটিতে ঠেকিয়ে আঙুল নিচে টানলে ঢোল ওপরে ওঠে।'],
  ['কৌশল', 'বাঁশ দিয়ে কিনারা আঁকড়ে ধরে নিজেকে টেনে তোলো। জোরে ঝাঁকিয়ে ছেড়ে দিলে লাফ দেওয়া যায়। ভুল করলে নিচে পড়ে যাবে, ধৈর্য ধরো!'],
];
const W = 1280, H = 720, BR = 36, L = 200, LMIN = 50, SUMMIT = -2330;
const ledge = (x1, x2, y, th = 70) => [[x1, y + 8], [x1 + 30, y], [x2 - 30, y - 6], [x2, y + 4], [x2 - 10, y + th], [x1 + 20, y + th + 10]];
const POLYS = [
  [[-500, 600], [1900, 600], [1900, 1000], [-500, 1000]], [[-500, -3400], [-100, -3400], [-100, 600], [-500, 600]], [[1500, -3400], [1900, -3400], [1900, 600], [1500, 600]],
  [[330, 601], [400, 500], [520, 470], [610, 601]], [[720, 601], [740, 430], [900, 400], [980, 601]],
  ...[[1060, 1510, 330], [600, 950, 190], [-110, 360, 70], [300, 700, -110], [860, 1250, -250], [1240, 1510, -420], [720, 1020, -560], [230, 560, -700], [-110, 220, -880], [320, 800, -1030],
    [940, 1290, -1190], [1330, 1510, -1380], [900, 1200, -1540], [420, 760, -1690], [-110, 300, -1870], [360, 780, -2040], [880, 1510, -2230]].map(([a, b, y]) => ledge(a, b, y)),
  [[1000, -2236], [1040, -2290], [1090, -2240]], [[500, -1036], [560, -1080], [620, -1036]], [[0, 66], [60, 20], [120, 66]],
];
const SEGS = POLYS.flatMap(p => p.map((a, i) => [a, p[(i + 1) % p.length]]));
function nearest(x, y) { let bd = 1e9, bx = 0, by = 0; for (const [[ax, ay], [cx, cy]] of SEGS) { const dx = cx - ax, dy = cy - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1), px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; bx = px; by = py; } } return [bd, bx, by]; }
function solid(x, y) { for (const p of POLYS) { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } if (ins) return true; } return false; }
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#6fb7e8' }), { g, P } = S;
  let B, V, tip, anchor, cam, top, t0, won, aimX, aimY, falls, lastY;
  function reset() { B = { x: 150, y: 600 - BR }; V = { x: 0, y: 0 }; tip = { x: 300, y: 560 }; anchor = null; cam = { x: -100, y: 0 }; top = 0; t0 = 0; won = false; aimX = 140; aimY = 20; falls = 0; lastY = B.y; }
  function pushBody() { for (let k = 0; k < 3; k++) { const [d, px, py] = nearest(B.x, B.y); const ins = solid(B.x, B.y); if (d < BR || ins) { let nx = (B.x - px) / (d || 1), ny = (B.y - py) / (d || 1); if (ins) { nx = -nx; ny = -ny; }
    const pen = ins ? BR + d : BR - d; B.x += nx * pen; B.y += ny * pen; const vn = V.x * nx + V.y * ny; if (vn < 0) { V.x -= vn * nx; V.y -= vn * ny; V.x *= .9; V.y *= .9; if (vn < -700) sfx.hit(); } } } }
  reset();
  S.loop((dt) => {
    if (!won) t0 += dt;
    // aim: pointer relative to the body, limited to the pole length
    const mx = P.x + cam.x - B.x, my = P.y + cam.y - B.y; if (P.moved || P.down) { aimX = mx; aimY = my; }
    let len = Math.hypot(aimX, aimY) || 1; const k = clamp(len, LMIN, L) / len, dx = aimX * k, dy = aimY * k;
    const N = 6, h = dt / N;
    for (let s = 0; s < N && !won; s++) {
      const want = { x: tip.x + (B.x + dx - tip.x), y: tip.y + (B.y + dy - tip.y) };
      const touching = solid(want.x, want.y) || nearest(want.x, want.y)[0] < 5;
      if (anchor && touching) { // the pole pushes on rock: move the body instead of the tip
        const ox = B.x, oy = B.y; B.x = anchor.x - dx; B.y = anchor.y - dy; pushBody(); V.x = clamp((B.x - ox) / h, -1300, 1300); V.y = clamp((B.y - oy) / h, -1300, 1300); tip.x = anchor.x; tip.y = anchor.y;
      } else {
        if (anchor) anchor = null;
        V.y += 1500 * h; V.x *= .999; B.x += V.x * h; B.y += V.y * h; pushBody();
        const nt = { x: B.x + dx, y: B.y + dy };
        if (solid(nt.x, nt.y) || nearest(nt.x, nt.y)[0] < 4) { const [, px, py] = nearest(nt.x, nt.y); anchor = { x: px, y: py }; tip.x = px; tip.y = py; sfx.tap(); } else { tip.x = nt.x; tip.y = nt.y; }
      }
    }
    if (B.y - lastY > 400) { falls++; } if (B.y < lastY || anchor) lastY = B.y;
    const height = Math.max(0, Math.round((600 - BR - B.y) / 10)); top = Math.max(top, height);
    if (!won && B.y < SUMMIT && B.x > 880) { won = true; sfx.win(); const isBest = best('climb', Math.round(t0), true);
      api.over({ title: 'চূড়ায় পৌঁছেছ! ⛰️', text: `সময় ${bn(Math.floor(t0 / 60))} মিনিট ${bn(Math.round(t0 % 60))} সেকেন্ড${isBest ? '\nনতুন সেরা সময়!' : ''}`, win: true, again: reset }); }
    // camera
    cam.x += (clamp(B.x - W / 2, -500, 1900 - W) - cam.x) * Math.min(1, dt * 4); cam.y += (B.y - H * .55 - cam.y) * Math.min(1, dt * 4);
    // sky darkens as you climb
    const sky = clamp(-cam.y / 3000, 0, 1); g.fillStyle = `rgb(${111 - sky * 70},${183 - sky * 110},${232 - sky * 90})`; g.fillRect(0, 0, W, H);
    g.save(); g.translate(-cam.x * .3, -cam.y * .3 + 300); g.fillStyle = '#9ab7c9'; g.beginPath(); g.moveTo(-200, 600); for (let x = -200; x < 1800; x += 200) g.lineTo(x + 100, 200 + Math.sin(x) * 120); g.lineTo(1800, 600); g.fill(); g.restore();
    g.save(); g.translate(-cam.x, -cam.y);
    for (const p of POLYS) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = '#6d635a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3d362f'; g.stroke(); }
    for (const p of POLYS.slice(5)) { const [a, b] = [p[1], p[2]]; g.strokeStyle = '#5c9a3c'; g.lineWidth = 6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // summit flag
    g.fillStyle = '#3d362f'; g.fillRect(1380, -2420, 8, 190); g.fillStyle = '#e5394f'; g.beginPath(); g.moveTo(1388, -2420); g.lineTo(1460, -2395); g.lineTo(1388, -2370); g.fill();
    // pole, dhol and man
    g.lineCap = 'round'; g.strokeStyle = '#3b2a10'; g.lineWidth = 13; g.beginPath(); g.moveTo(B.x, B.y - 18); g.lineTo(tip.x, tip.y); g.stroke(); g.strokeStyle = '#d9b45a'; g.lineWidth = 8; g.stroke();
    for (let i = 1; i < 4; i++) { const t = i / 4; circle(g, B.x + (tip.x - B.x) * t, B.y - 18 + (tip.y - B.y + 18) * t, 4, '#8a6a20'); }
    circle(g, B.x, B.y - 44, 17, '#f2c98a', '#111', 3); rrect(g, B.x - 14, B.y - 32, 28, 26, 8, '#fff', '#111', 3);
    rrect(g, B.x - BR, B.y - 14, BR * 2, BR + 14, 12, '#c81e1e', '#111', 4); g.strokeStyle = '#ffd21a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(B.x - BR + 4 + i * 16, B.y - 12); g.lineTo(B.x - BR + 12 + i * 16, B.y + BR - 2); } g.stroke();
    g.restore();
    text(g, `উচ্চতা ${bn(height)} মি · সর্বোচ্চ ${bn(top)} মি`, 24, 36, { size: 26, align: 'left', stroke: '#000' });
    text(g, `${bn(Math.floor(t0 / 60))}:${String(Math.floor(t0 % 60)).padStart(2, '0').replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d])}`, W - 24, 36, { size: 26, align: 'right', stroke: '#000' });
    const goal = Math.round((600 - BR - SUMMIT) / 10); rrect(g, W - 40, 70, 16, 300, 8, 'rgba(0,0,0,.4)'); rrect(g, W - 40, 70 + 300 * (1 - clamp(height / goal, 0, 1)), 16, 300 * clamp(height / goal, 0, 1), 8, '#ffd21a');
    if (t0 < 6) text(g, 'বাঁশ মাটিতে ঠেকিয়ে আঙুল/মাউস ঘোরাও', W / 2, 110, { size: 30, stroke: '#000' });
  });
  return () => S.stop();
}
