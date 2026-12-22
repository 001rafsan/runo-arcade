// Nogor: an open city at night. Walk, take cars, drive missions of an original story, and keep the police off you.
import { stage, text, rrect, circle, button, bn, sfx, rnd, pick, clamp } from '../kit.js';
export const landscape = true;
export const rules = [
  ['গল্প', 'রাজু বহু বছর পর নীলগঞ্জ শহরে ফিরেছে। ছোট ভাই মিঠু উধাও, শোনা যায় কালু সর্দারের কাছে ধার ছিল। গ্যারেজের বন্ধু বিল্টুর সাহায্যে রাজু ভাইকে খুঁজে বের করবে। (পুরো গল্প আর চরিত্র RUNO-র নিজের।)'],
  ['চালানো', 'ফোনে: বাঁ দিকে আঙুল টেনে হাঁটো বা গাড়ি চালাও (যেদিকে টানবে গাড়ি সেদিকে ঘুরবে)। ডানে "ওঠো/নামো" বোতাম।\nকম্পিউটারে: W A S D বা তীর চিহ্ন, গাড়িতে ওঠা-নামা E।'],
  ['মিশন', 'হলুদ তীর চিহ্ন পরের জায়গা দেখায়। সময় শেষ হলে বা পুলিশ ধরলে মিশন আবার শুরু।'],
  ['পুলিশ', 'মানুষ বা গাড়িকে জোরে ধাক্কা দিলে ★ বাড়ে, পুলিশ পিছু নেয়। পুলিশ পাশে থাকা অবস্থায় থেমে গেলে ধরা পড়বে। অনেকক্ষণ পুলিশের চোখের আড়ালে থাকলে ★ কমে। এ দেশে গাড়ি চলে রাস্তার বাঁ দিকে!'],
];
const W = 1280, H = 720, T = 64, N = 48, BLK = 8, MAP = N * T;
const isRoad = (tx, ty) => tx % BLK < 2 || ty % BLK < 2;
const isWall = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= 42 || ty >= 42) return true; if (isRoad(tx, ty)) return false; const a = tx % BLK, b = ty % BLK; return a > 2 && a < 7 && b > 2 && b < 7 && !park(tx, ty); };
const park = (tx, ty) => (Math.floor(tx / BLK) * 7 + Math.floor(ty / BLK) * 3) % 9 === 0;
const RC = k => (k * BLK + 1) * T; // road centre line k = 0..5
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const SPOT = { home: [RC(0) + 100, RC(1)], market: [RC(3), RC(2) + 200], garage: [RC(5), RC(4) - 150], passenger: [RC(1) + 220, RC(4)], station: [RC(4) - 200, RC(0)], hideout: [RC(5) - 180, RC(5)], port: [RC(0), RC(5) - 100] };
const MISSIONS = [
  { title: '১. প্রথম কাজ', story: 'বিল্টু: "ভাই, ফিরছস! মিঠুর খবর জানতে টাকা লাগবে। বাজার থেকে একটা পার্সেল তুলে আমার গ্যারেজে দিয়ে যা। ৯০ সেকেন্ড।"', steps: [['market', 'বাজার থেকে পার্সেল তোলো'], ['garage', 'গ্যারেজে পৌঁছে দাও']], time: 90 },
  { title: '২. ভাড়ার যাত্রী', story: 'বিল্টু: "এক লোক কালু সর্দারের খবর জানে। ওকে গাড়িতে তুলে স্টেশনে নামা, পথে কথা বলিস।"', steps: [['car', 'একটা গাড়িতে ওঠো'], ['passenger', 'যাত্রী তোলো'], ['station', 'স্টেশনে নামাও']], time: 120 },
  { title: '৩. পিছু নাও', story: 'যাত্রী: "কালুর লোক সাদা গাড়িতে ঘোরে। ওর পিছু নিলেই আস্তানা চিনবি। বেশি কাছে বা বেশি দূরে যাস না!"', steps: [['follow', 'সাদা গাড়ির পিছু নাও (দূরত্ব রাখো)']], time: 45 },
  { title: '৪. পালাও!', story: 'আস্তানায় ঢুকতেই সাইরেন! কেউ পুলিশে খবর দিয়েছে। মিঠু এখানে নেই, কিন্তু একটা চিঠি পেলে: "বন্দর, আজ রাতে"। পুলিশ এড়িয়ে গ্যারেজে যাও।', steps: [['garage', 'পুলিশ এড়িয়ে গ্যারেজে ফেরো']], time: 120, wanted: 3, start: 'hideout' },
  { title: '৫. বন্দরে দৌড়', story: 'বিল্টু: "কালু মিঠুকে জাহাজে তুলে দেবে! ওর লাল গাড়ির আগে বন্দরে পৌঁছা, আমি পুলিশে খবর দিচ্ছি।"', steps: [['race', 'লাল গাড়ির আগে বন্দরে পৌঁছাও']], time: 150, start: 'garage' },
];
export default function (root, api) {
  const S = stage(root, W, H, { bg: '#0c0f1a' }), { g, P } = S;
  let enterable = null, me, cars, peds, mi, step, left, wanted, calm, busted, state, msg, msgT, cam, joy, special, lastHit;
  const FINE = matchMedia('(pointer: fine)').matches;
  function aiCar(k, horiz, color = pick(['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'])) {
    const d = horiz ? pick([0, 2]) : pick([1, 3]), c = { cx: horiz ? rnd(100, MAP - 600) : RC(k), cy: horiz ? RC(k) : rnd(100, MAP - 600), dir: d, v: rnd(110, 160), ai: true, color, a: 0 };
    c.cx = horiz ? c.cx : RC(k); c.cy = horiz ? RC(k) : c.cy; place(c); return c; }
  const place = c => { const [dx, dy] = DIRS[c.dir]; c.x = c.cx + dy * 30; c.y = c.cy - dx * 30; c.a = Math.atan2(dy, dx); };
  function newPed() { let x, y; do { x = rnd(100, 2600); y = rnd(100, 2600); } while (isWall(x, y) || isRoad(Math.floor(x / T), Math.floor(y / T))); return { x, y, a: rnd(7), down: 0, c: pick(['#f472b6', '#60a5fa', '#facc15', '#fb923c', '#a3e635']) }; }
  function setup(m) {
    const st = SPOT[MISSIONS[m].start || 'home']; me = { x: st[0], y: st[1], car: null, a: 0 }; mi = m; step = 0; left = MISSIONS[m].time; wanted = MISSIONS[m].wanted || 0; calm = 0; busted = 0; special = null;
    cars = [...Array(14)].map((_, i) => aiCar(i % 6, i % 2 === 0)); peds = [...Array(26)].map(newPed);
    cars.push({ x: st[0] + 70, y: st[1] + 60, a: 0, v: 0, color: '#f5f5f5', parked: true });
    if (MISSIONS[m].steps[0][0] === 'follow') { special = aiCar(2, true, '#ffffff'); special.v = 170; special.mark = 'follow'; cars.push(special); me.x = special.x - 260; me.y = special.y + 60; cars.push({ x: me.x, y: me.y + 40, a: 0, v: 0, color: '#38bdf8', parked: true }); }
    if (MISSIONS[m].steps[0][0] === 'race') { special = { cx: RC(5), cy: RC(4), dir: 2, v: 205, ai: true, color: '#ef4444', mark: 'race', goal: SPOT.port }; place(special); cars.push(special); const c = { x: me.x + 40, y: me.y + 70, a: Math.PI, v: 0, color: '#facc15' }; cars.push(c); me.car = c; }
    for (let i = 0; i < wanted; i++) cars.push(police());
    state = 'story'; cam = { x: me.x, y: me.y }; msg = ''; msgT = 0; lastHit = 0;
  }
  function police() { const a = rnd(7); let x = me.x + Math.cos(a) * 700, y = me.y + Math.sin(a) * 700; for (let i = 0; i < 20 && isWall(x, y); i++) { x += 64; } return { x, y, a: 0, v: 0, color: '#1e3a8a', cop: true }; }
  const say = (m, t = 2.5) => { msg = m; msgT = t; };
  const pos = () => me.car || me;
  function fail(why) { state = 'fail'; msg = why; sfx.lose(); }
  function bump(n) { wanted = Math.min(5, wanted + n); calm = 0; const cops = cars.filter(c => c.cop).length; for (let i = cops; i < wanted; i++) cars.push(police()); sfx.bad(); }
  function stepAI(c, dt) { // drive along the road grid, keeping left; choose a turn at crossings
    const [dx, dy] = DIRS[c.dir], ax = dx ? 'cx' : 'cy', before = c[ax]; c[ax] += (dx || dy) * c.v * dt;
    const k0 = Math.round((before / T - 1) / BLK), centre = RC(k0); for (const k of [k0 - 1, k0, k0 + 1]) { const cc = RC(k); if ((before - cc) * (c[ax] - cc) <= 0 && before !== cc) {
      c[ax] = cc; const kx = Math.round((c.cx / T - 1) / BLK), ky = Math.round((c.cy / T - 1) / BLK), ok = [0, 1, 2, 3].filter(d => d !== (c.dir + 2) % 4 && kx + DIRS[d][0] >= 0 && kx + DIRS[d][0] <= 5 && ky + DIRS[d][1] >= 0 && ky + DIRS[d][1] <= 5);
      if (c.goal) { ok.sort((p, q) => Math.hypot(RC(kx + DIRS[p][0]) - c.goal[0], RC(ky + DIRS[p][1]) - c.goal[1]) - Math.hypot(RC(kx + DIRS[q][0]) - c.goal[0], RC(ky + DIRS[q][1]) - c.goal[1])); c.dir = ok[0]; }
      else if (ok.length) c.dir = Math.random() < .55 && ok.includes(c.dir) ? c.dir : pick(ok); break; } } void centre;
    place(c);
  }
  function drive(c, ix, iy, dt, maxV = 330) { // a car steered toward a joystick direction
    const mag = Math.min(1, Math.hypot(ix, iy)); if (mag > .1) { const want = Math.atan2(iy, ix); let d = want - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const back = Math.abs(d) > 2.4 && c.v < 60;
      if (back) c.v = Math.max(-120, c.v - 300 * dt); else { c.a += clamp(d, -1, 1) * dt * 3.2 * clamp(Math.abs(c.v) / 120, .3, 1); c.v = Math.min(maxV * mag, c.v + 360 * dt); } }
    else c.v *= Math.pow(.25, dt);
    move(c, Math.cos(c.a) * c.v * dt, Math.sin(c.a) * c.v * dt);
  }
  function move(o, dx, dy) { let hit = false; if (!isWall(o.x + dx + Math.sign(dx) * 18, o.y)) o.x += dx; else hit = true; if (!isWall(o.x, o.y + dy + Math.sign(dy) * 18)) o.y += dy; else hit = true; if (hit && o.v) o.v *= .4; }
  function toggle() { const car = me.car; if (car) { me.x = car.x + Math.cos(car.a + 1.6) * 44; me.y = car.y + Math.sin(car.a + 1.6) * 44; if (isWall(me.x, me.y)) { me.x = car.x; me.y = car.y; } car.v = 0; car.parked = true; me.car = null; sfx.tap(); }
    else if (enterable?.canEnter) { const n = enterable.near; n.ai = false; n.parked = false; n.v = 0; me.car = n; sfx.move(); } enterable = null; }
  setup(0);
  S.loop((dt, now) => {
    if (state === 'play') {
      left -= dt; if (left <= 0) fail('সময় শেষ!');
      // input
      let ix = (S.keys.has('KeyD') || S.keys.has('ArrowRight') ? 1 : 0) - (S.keys.has('KeyA') || S.keys.has('ArrowLeft') ? 1 : 0), iy = (S.keys.has('KeyS') || S.keys.has('ArrowDown') ? 1 : 0) - (S.keys.has('KeyW') || S.keys.has('ArrowUp') ? 1 : 0);
      if (P.pressed && P.x < W * .6 && !(P.x > W - 260 && P.y > H - 140)) joy = { x: P.x, y: P.y }; if (!P.down) joy = null; if (joy) { ix = (P.x - joy.x) / 70; iy = (P.y - joy.y) / 70; }
      const car = me.car;
      if (car) { if (FINE && !joy && (ix || iy)) { // keyboard: classic throttle and steering
          car.v = clamp(car.v + (iy < 0 ? 380 : iy > 0 ? -420 : -car.v * 1.2) * dt, -140, 330); car.a += ix * dt * 2.8 * clamp(car.v / 140, -1, 1); move(car, Math.cos(car.a) * car.v * dt, Math.sin(car.a) * car.v * dt); }
        else drive(car, ix, iy, dt); }
      else { const l = Math.hypot(ix, iy); if (l > .15) { me.a = Math.atan2(iy, ix); move(me, ix / Math.max(1, l) * 160 * dt, iy / Math.max(1, l) * 160 * dt); } }
      const p = pos();
      // traffic, pedestrians, police
      for (const c of cars) { if (c === car) continue;
        if (c.ai) { const blocked = Math.hypot(c.x - p.x, c.y - p.y) < 70 && Math.cos(Math.atan2(p.y - c.y, p.x - c.x) - c.a) > .7; if (!blocked) stepAI(c, dt); }
        else if (c.cop) { const d = Math.hypot(p.x - c.x, p.y - c.y); drive(c, (p.x - c.x) / d, (p.y - c.y) / d, dt, d < 160 ? 200 : 300); } }
      if (car) for (const c of cars) { if (c === car) continue; const d = Math.hypot(c.x - car.x, c.y - car.y); if (d < 46) { const nx = (car.x - c.x) / d, ny = (car.y - c.y) / d; car.x += nx * (46 - d); car.y += ny * (46 - d);
        if (Math.abs(car.v) > 170 && now - lastHit > 1) { lastHit = now; sfx.hit(); if (c.cop || !c.mark) bump(1); } car.v *= .5; } }
      for (const pd of peds) { if (pd.down > 0) { pd.down -= dt; continue; } pd.a += rnd(-1, 1) * dt; const nx = pd.x + Math.cos(pd.a) * 40 * dt, ny = pd.y + Math.sin(pd.a) * 40 * dt;
        if (isWall(nx, ny) || isRoad(Math.floor(nx / T), Math.floor(ny / T)) && Math.random() < .9) pd.a += Math.PI * .7; else { pd.x = nx; pd.y = ny; }
        if (car && Math.abs(car.v) > 90 && Math.hypot(pd.x - car.x, pd.y - car.y) < 30) { pd.down = 6; bump(1); say('একজন পথচারী ছিটকে পড়ল! ★ বাড়ল'); } }
      // wanted level
      if (wanted) { const near = cars.some(c => c.cop && Math.hypot(c.x - p.x, c.y - p.y) < 520); calm = near ? 0 : calm + dt; if (calm > 10) { wanted--; calm = 0; const i = cars.findIndex(c => c.cop); if (i >= 0) cars.splice(i, 1); say('পুলিশ পিছু হারাল, ★ কমল'); }
        const close = cars.some(c => c.cop && Math.hypot(c.x - p.x, c.y - p.y) < 70); busted = close && Math.abs(car ? car.v : 0) < 60 ? busted + dt : 0; if (busted > 1.6) fail('পুলিশ ধরে ফেলেছে!'); }
      // enter / exit
      const near = !car && cars.filter(c => !c.cop && !c.mark).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      const canEnter = near && Math.hypot(near.x - me.x, near.y - me.y) < 80;
      enterable = car || canEnter ? { near, canEnter } : null;
      if (S.pressedKey('KeyE')) toggle();
      // mission steps
      const m = MISSIONS[mi], [kind] = m.steps[step] || [];
      const at = k => Math.hypot(SPOT[k][0] - p.x, SPOT[k][1] - p.y) < 90;
      const advance = () => { step++; sfx.score(); if (step >= m.steps.length) { state = 'done'; sfx.win(); } else say(m.steps[step][1]); };
      if (kind === 'car' && me.car) advance(); else if (SPOT[kind] && at(kind)) { if ((kind === 'passenger' || kind === 'station') && !me.car) say('গাড়ি নিয়ে আসো!'); else advance(); }
      if (kind === 'follow') { const d = Math.hypot(special.x - p.x, special.y - p.y); if (d > 650) fail('সাদা গাড়ি চোখের আড়ালে চলে গেল!'); else if (d < 90) fail('বেশি কাছে গেছ, ধরা পড়ে গেলে!'); else if (left <= 1) { state = 'done'; sfx.win(); } }
      if (kind === 'race') { if (Math.hypot(SPOT.port[0] - special.x, SPOT.port[1] - special.y) < 120) fail('কালু আগে পৌঁছে গেল!'); else if (at('port')) advance(); }
      if (msgT > 0) msgT -= dt;
    }
    // ---- draw city
    const p = pos(); cam.x += (p.x - cam.x) * Math.min(1, dt * 6); cam.y += (p.y - cam.y) * Math.min(1, dt * 6);
    g.save(); g.translate(Math.round(W / 2 - cam.x), Math.round(H / 2 - cam.y));
    const x0 = Math.max(0, Math.floor((cam.x - W / 2) / T) - 1), x1 = Math.min(N, Math.ceil((cam.x + W / 2) / T) + 1), y0 = Math.max(0, Math.floor((cam.y - H / 2) / T) - 1), y1 = Math.min(N, Math.ceil((cam.y + H / 2) / T) + 1);
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) { const X = tx * T, Y = ty * T;
      if (tx >= 42 || ty >= 42) { g.fillStyle = '#0a1a2e'; g.fillRect(X, Y, T, T); continue; }
      if (isRoad(tx, ty)) { g.fillStyle = '#2a2d38'; g.fillRect(X, Y, T, T); if (tx % BLK === 0 && ty % BLK >= 2 && ty % 2) { g.fillStyle = '#d6c35a'; g.fillRect(X + T - 3, Y + 16, 6, 30); } if (ty % BLK === 0 && tx % BLK >= 2 && tx % 2) { g.fillStyle = '#d6c35a'; g.fillRect(X + 16, Y + T - 3, 30, 6); } continue; }
      if (isWall(X + 1, Y + 1)) { const hsh = (tx * 31 + ty * 17) % 5; g.fillStyle = ['#3a3350', '#2f3f55', '#4a3a3a', '#334a40', '#45405a'][hsh]; g.fillRect(X, Y, T, T); g.fillStyle = (tx + ty + Math.floor(now)) % 7 ? '#ffd98a55' : '#ffd98aaa'; if ((tx * 7 + ty * 3) % 3) g.fillRect(X + 14, Y + 14, 12, 12); continue; }
      g.fillStyle = park(tx, ty) && tx % BLK > 2 && tx % BLK < 7 && ty % BLK > 2 && ty % BLK < 7 ? '#24502e' : '#55586a'; g.fillRect(X, Y, T, T); }
    // mission marker
    const m = MISSIONS[mi], [kind] = m.steps[step] || []; let goal = SPOT[kind] || (kind === 'follow' || kind === 'race' ? (kind === 'race' ? SPOT.port : [special.x, special.y]) : null);
    if (goal && state === 'play') { circle(g, goal[0], goal[1], 60 + Math.sin(now * 4) * 8, 'rgba(255,210,26,.25)', '#ffd21a', 4); }
    for (const pd of peds) { if (pd.down > 0) { g.fillStyle = pd.c; g.fillRect(pd.x - 14, pd.y - 5, 28, 10); continue; } circle(g, pd.x, pd.y, 10, pd.c, '#111', 2); circle(g, pd.x, pd.y, 5, '#f2c98a'); }
    for (const c of cars) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); rrect(g, -26, -14, 52, 28, 8, c.color, '#000', 3); rrect(g, -6, -11, 18, 22, 4, '#0b1220'); g.fillStyle = '#fff8c0'; g.fillRect(22, -12, 4, 6); g.fillRect(22, 6, 4, 6);
      if (c.cop) { g.fillStyle = Math.floor(now * 6) % 2 ? '#ef4444' : '#3b82f6'; g.fillRect(-4, -14, 10, 28); } if (c === me.car) { g.strokeStyle = '#ffd21a'; g.lineWidth = 2; g.strokeRect(-28, -16, 56, 32); } g.restore();
      if (c.mark) text(g, c.mark === 'race' ? 'কালু' : 'লক্ষ্য', c.x, c.y - 30, { size: 18, stroke: '#000', color: '#ffd21a' }); }
    if (!me.car) { circle(g, me.x, me.y, 13, '#ffd21a', '#111', 3); circle(g, me.x + Math.cos(me.a) * 6, me.y + Math.sin(me.a) * 6, 6, '#f2c98a'); }
    g.restore();
    // ---- hud
    rrect(g, 16, 14, 470, 90, 16, 'rgba(0,0,0,.6)'); text(g, m.title, 32, 40, { size: 24, align: 'left', color: '#ffd21a' }); text(g, (m.steps[step] || ['', 'শেষ!'])[1], 32, 76, { size: 22, align: 'left' });
    text(g, `⏱ ${bn(Math.max(0, Math.ceil(left)))}`, W - 24, 40, { size: 28, align: 'right', stroke: '#000' }); text(g, '★'.repeat(wanted) + '☆'.repeat(5 - wanted), W - 24, 80, { size: 28, align: 'right', color: wanted ? '#ffd21a' : '#777', stroke: '#000' });
    if (goal && state === 'play') { const a = Math.atan2(goal[1] - p.y, goal[0] - p.x), d = Math.hypot(goal[0] - p.x, goal[1] - p.y); if (d > 300) { g.save(); g.translate(W / 2 + Math.cos(a) * 250, H / 2 + Math.sin(a) * 250); g.rotate(a); g.fillStyle = '#ffd21a'; g.beginPath(); g.moveTo(26, 0); g.lineTo(-14, -16); g.lineTo(-14, 16); g.fill(); g.restore(); } }
    if (me.car) text(g, `${bn(Math.round(Math.abs(me.car.v) / 3))} কিমি/ঘ`, 30, H - 30, { size: 24, align: 'left', stroke: '#000' });
    if (msgT > 0 && state === 'play') text(g, msg, W / 2, 150, { size: 28, stroke: '#000' });
    if (state === 'play' && enterable && button(S, me.car ? 'নামো' : 'গাড়িতে ওঠো', W - 240, H - 120, 210, 74, { size: 24 })) toggle();
    if (joy) { circle(g, joy.x, joy.y, 64, 'rgba(255,255,255,.1)', '#fff6', 3); const a = Math.atan2(P.y - joy.y, P.x - joy.x), d = Math.min(56, Math.hypot(P.x - joy.x, P.y - joy.y)); circle(g, joy.x + Math.cos(a) * d, joy.y + Math.sin(a) * d, 24, '#fff8'); }
    // story and result cards
    const card = (title, body, label, fn) => { rrect(g, 190, 150, 900, 420, 28, 'rgba(10,8,20,.92)', '#c026d3', 3); text(g, title, W / 2, 210, { size: 38, color: '#f0abfc' });
      const words = body.split(' '); let line = '', y = 280; g.font = '600 26px "Anek Bangla Variable",sans-serif'; for (const w of words) { if (g.measureText(line + w).width > 800) { text(g, line, W / 2, y, { size: 26, weight: 600 }); y += 40; line = ''; } line += w + ' '; } text(g, line, W / 2, y, { size: 26, weight: 600 });
      if (button(S, label, W / 2 - 140, 480, 280, 70)) { sfx.tap(); fn(); } };
    if (state === 'story') card(m.title, m.story, 'শুরু করো ▶', () => { state = 'play'; say(m.steps[0][1]); });
    if (state === 'fail') card('মিশন ব্যর্থ', msg, 'আবার চেষ্টা', () => setup(mi));
    if (state === 'done') { if (mi < MISSIONS.length - 1) card('মিশন সফল! ✔', ['বিল্টু: "দারুণ! টাকা হাতে এল।"', 'যাত্রী নামার আগে বলে গেল: কালুর লোকের গাড়ি সাদা।', 'আস্তানা খুঁজে পেয়েছ! কিন্তু ভেতরে কী আছে?', 'গ্যারেজে নিরাপদে ফিরলে। চিঠিতে লেখা: বন্দর, আজ রাতে।'][mi], 'পরের মিশন ▶', () => setup(mi + 1));
      else { state = 'end'; api.over({ title: 'মিঠু উদ্ধার! 🌃', text: 'বন্দরে পুলিশ কালু সর্দারকে ধরে ফেলল। দুই ভাই আবার একসাথে। নীলগঞ্জের রাত আজ শান্ত।', win: true, again: () => setup(0) }); } }
  });
  return () => S.stop();
}
