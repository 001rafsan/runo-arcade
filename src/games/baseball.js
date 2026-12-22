// Baseball: 3 innings. The bot's half-innings play out quickly; in yours you bat: read the pitch, swing on time.
import { stage, text, rrect, circle, button, bn, sfx, rnd, pick, best } from '../kit.js';
export const rules = [
  ['ম্যাচ', '৩ ইনিংস। প্রতি ইনিংসের প্রথম ভাগে বট ব্যাট করে (তাড়াতাড়ি দেখানো হয়), দ্বিতীয় ভাগে তুমি। ৩ আউট হলে ভাগ শেষ। বেশি রান যার, সে জেতে।'],
  ['সুইং', 'বল প্লেটের (সাদা বাক্স) কাছে এলে স্ক্রিনে চাপো বা Space দাও। ঠিক সময়ে মারলে লম্বা হিট বা হোম রান।'],
  ['বাছাই', 'বাক্সের বাইরের বলে সুইং কোরো না: না মারলে সেটা "বল"। ৪টা বল হলে বিনা খরচে প্রথম বেসে যাও। বাক্সের ভেতরের বল ছেড়ে দিলে বা মিস করলে "স্ট্রাইক"; ৩ স্ট্রাইকে আউট।'],
  ['পিচ', 'বট তিন রকম বল দেয়: জোরে সোজা, বাঁকানো (কার্ভ), আর ধীর বল। ধীর বলে তাড়াহুড়ো করলে মিস।'],
];
const ODDS = { perfect: [['HR', .35], [3, .08], [2, .3], [1, .2], ['out', .07]], good: [[2, .15], [1, .4], ['foul', .15], ['out', .27], ['HR', .03]], weak: [['foul', .4], ['out', .45], [1, .15]] };
const BOT = [['out', .66], [1, .18], [2, .06], [3, .01], ['HR', .04], ['walk', .05]];
const roll = t => { let r = Math.random(); for (const [v, p] of t) if ((r -= p) <= 0) return v; return t[0][0]; };
const NAMES = { HR: 'হোম রান!', 1: 'সিঙ্গেল', 2: 'ডাবল', 3: 'ট্রিপল', out: 'আউট', walk: 'ওয়াক', foul: 'ফাউল' };
export default function (root, api) {
  const S = stage(root, 720, 1100, { bg: '#2f8f46' }), { g, P } = S;
  let inn, half, runs, outs, strikes, balls, bases, pitch, msg, msgT, log, done, wait;
  function reset() { inn = 1; half = 0; runs = [0, 0]; done = false; log = []; startHalf(); }
  function startHalf() { outs = 0; strikes = 0; balls = 0; bases = [0, 0, 0]; pitch = null; wait = 1; if (half === 0) botHalf(); }
  function advance(n, side) { // n bases for the batter; forced/plain advance of runners
    let scored = 0; if (n === 'walk') { if (bases[0]) { if (bases[1]) { if (bases[2]) scored++; bases[2] = 1; } bases[1] = 1; } bases[0] = 1; }
    else { for (let i = 2; i >= 0; i--) if (bases[i]) { bases[i] = 0; if (i + n >= 3) scored++; else bases[i + n] = 1; } if (n >= 4) scored++; else bases[n - 1] = 1; }
    runs[side] += scored; return scored;
  }
  function botHalf() {
    log = []; let o = 0; while (o < 3 && log.length < 14) { const r = roll(BOT); if (r === 'out') o++; else { const s = advance(r === 'HR' ? 4 : r, 1); log.push(`${NAMES[r]}${s ? ` (+${bn(s)})` : ''}`); continue; } log.push(NAMES.out); }
    if (o < 3) log.push('(ইনিংস থামল)');
    if (inn >= 3 && runs[0] > runs[1] && inn > 3) return end();
  }
  function endHalf() {
    if (half === 0) { half = 1; return startHalf(); }
    if (inn >= 3 && runs[0] !== runs[1]) return end(); if (inn >= 5) return end();
    inn++; half = 0; startHalf();
  }
  function end() { done = true; const w = runs[0] > runs[1] ? 0 : runs[1] > runs[0] ? 1 : -1; if (w === 0) best('baseball', runs[0]);
    setTimeout(() => api.over({ title: w < 0 ? 'ড্র!' : w === 0 ? 'জিতেছ! ⚾' : 'বট জিতেছে', text: `তুমি ${bn(runs[0])} · বট ${bn(runs[1])}`, win: w < 0 ? undefined : !w, again: reset }), 800); }
  const say = (m, c = '#fff') => { msg = m; msgT = 1.6; msgC = c; }; let msgC = '#fff';
  function newPitch() { const type = pick(['fast', 'fast', 'curve', 'slow']), inZone = Math.random() < .62;
    const tx = inZone ? rnd(-50, 50) : pick([-1, 1]) * rnd(75, 120), ty = inZone ? rnd(-55, 55) : rnd(-90, 90);
    pitch = { t: -.6, type, tx, ty, speed: type === 'fast' ? 1.25 : type === 'slow' ? .7 : 1, curve: type === 'curve' ? pick([-1, 1]) * 90 : 0, swung: false, res: null }; }
  function result(r) {
    pitch.res = r; const zone = Math.abs(pitch.tx) < 62 && Math.abs(pitch.ty) < 72;
    if (r === 'take') { if (zone) { strikes++; say('স্ট্রাইক!', '#ff8a8a'); } else { balls++; say('বল', '#9fd3ff'); } }
    else if (r === 'miss') { strikes++; say('স্ট্রাইক! (মিস)', '#ff8a8a'); sfx.bad(); }
    else if (r === 'foul') { if (strikes < 2) strikes++; say('ফাউল', '#ffd21a'); sfx.tap(); }
    else if (r === 'out') { outs++; strikes = balls = 0; say(pick(['ক্যাচ আউট', 'গ্রাউন্ড আউট']), '#ff6a6a'); sfx.hit(); }
    else { const s = advance(r === 'HR' ? 4 : r, 0); strikes = balls = 0; say(NAMES[r] + (s ? ` +${bn(s)} রান` : ''), '#ffd21a'); r === 'HR' ? sfx.win() : sfx.score(); }
    if (strikes >= 3) { outs++; strikes = balls = 0; say('স্ট্রাইক আউট!', '#ff6a6a'); sfx.hit(); }
    if (balls >= 4) { const s = advance('walk', 0); strikes = balls = 0; say('ওয়াক' + (s ? ` +${bn(s)}` : ''), '#9fd3ff'); }
    if (inn >= 3 && runs[0] > runs[1]) { setTimeout(end, 600); done = true; return; }
    wait = outs >= 3 ? 1.6 : 1.1;
  }
  reset();
  S.loop((dt) => {
    // field from behind home plate
    g.fillStyle = '#26773a'; for (let i = 0; i < 11; i++) if (i % 2) g.fillRect(0, i * 100, 720, 100);
    g.fillStyle = '#c48a52'; g.beginPath(); g.moveTo(360, 960); g.lineTo(80, 600); g.quadraticCurveTo(360, 260, 640, 600); g.closePath(); g.fill();
    g.fillStyle = '#2f8f46'; g.beginPath(); g.moveTo(360, 860); g.lineTo(200, 640); g.lineTo(360, 470); g.lineTo(520, 640); g.closePath(); g.fill();
    const bpos = [[520, 640], [360, 470], [200, 640]];
    bpos.forEach(([x, y], i) => { rrect(g, x - 14, y - 14, 28, 28, 4, '#fff'); if (bases[i] && half === 1) circle(g, x, y - 26, 16, '#ffd21a', '#111', 3); });
    circle(g, 360, 600, 34, '#d9a066'); circle(g, 360, 580, 20, '#2b3a8f', '#111', 3); // pitcher
    // scoreboard
    rrect(g, 20, 20, 680, 110, 18, 'rgba(0,0,0,.6)');
    text(g, `তুমি ${bn(runs[0])}  ·  বট ${bn(runs[1])}`, 40, 55, { size: 34, align: 'left' });
    text(g, `ইনিংস ${bn(inn)} ${half ? '(তুমি ব্যাটে)' : '(বট ব্যাটে)'}`, 40, 100, { size: 24, align: 'left', color: '#ccc' });
    if (half === 1) { text(g, `আউট ${bn(outs)}  স্ট্রাইক ${bn(strikes)}  বল ${bn(balls)}`, 680, 100, { size: 24, align: 'right', color: '#ffd21a' }); }
    if (done) return;
    if (half === 0) { // the bot's half, shown as a list
      rrect(g, 90, 220, 540, 600, 24, 'rgba(0,0,0,.72)'); text(g, 'বটের ব্যাটিং', 360, 270, { size: 36, color: '#ff8a8a' });
      log.forEach((l, i) => text(g, l, 360, 320 + i * 32, { size: 24, color: /আউট/.test(l) ? '#aaa' : '#fff' }));
      if (button(S, 'আমার ব্যাটিং ▶', 210, 860, 300, 80)) { sfx.tap(); endHalf(); } return;
    }
    // zone
    const zx = 360, zy = 900; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.strokeRect(zx - 62, zy - 72, 124, 144);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(zx - 40, 1010); g.lineTo(zx + 40, 1010); g.lineTo(zx + 40, 1030); g.lineTo(zx, 1050); g.lineTo(zx - 40, 1030); g.fill();
    // batter
    const swingT = pitch?.swung ? Math.min(1, pitch.sw += dt * 5) : 0;
    circle(g, zx - 130, 900, 30, '#f2c98a', '#111', 3); rrect(g, zx - 160, 930, 60, 90, 14, '#1d4ed8', '#111', 3);
    g.save(); g.translate(zx - 115, 945); g.rotate(-2.2 + swingT * 3.2); rrect(g, -7, -110, 14, 110, 7, '#d9a45a', '#111', 3); g.restore();
    if (wait > 0) { wait -= dt; if (wait <= 0) { if (outs >= 3) return endHalf(); newPitch(); } }
    if (pitch && !pitch.res) {
      pitch.t += dt * pitch.speed * .75; const t = Math.max(0, pitch.t);
      if (pitch.t > -.3 && pitch.t < 0) text(g, { fast: 'জোরে!', curve: 'বাঁকানো', slow: 'ধীর' }[pitch.type], 360, 520, { size: 26, stroke: '#000', color: '#ffd21a' });
      const x = 360 + pitch.tx * t + pitch.curve * (t * t - t), y = 590 + (zy + pitch.ty - 590) * t, r = 6 + 12 * t;
      if (t > 0) circle(g, x, y, r, '#fff', '#c81e1e', 2);
      if ((P.pressed || S.pressedKey('Space')) && !pitch.swung && pitch.t > .5) {
        pitch.swung = true; pitch.sw = 0; const d = Math.abs(pitch.t - 1), zone = Math.abs(pitch.tx) < 62 && Math.abs(pitch.ty) < 72;
        if (d > .12) result('miss'); else { let q = d < .035 ? 'perfect' : d < .075 ? 'good' : 'weak'; if (!zone) q = q === 'perfect' ? 'good' : 'weak'; result(roll(ODDS[q])); }
      }
      if (pitch && !pitch.res && pitch.t > 1.15) result(pitch.swung ? 'miss' : 'take');
    }
    if (msgT > 0) { msgT -= dt; text(g, msg, 360, 360, { size: 52, stroke: '#000', color: msgC }); }
    else if (!pitch) text(g, 'বল এলে চাপো!', 360, 360, { size: 40, stroke: '#000' });
  });
  return () => S.stop();
}
