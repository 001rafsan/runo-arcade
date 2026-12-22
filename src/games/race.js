// RUNO Race: open-wheel racing on a closed circuit in three.js. 3 laps against 5 rivals.
import * as THREE from 'three';
import { el, sfx, bn, clamp, best } from '../kit.js';
export const rules = [
  ['রেস', 'নদীপাড়ের সার্কিটে ৩ ল্যাপ, ৫ জন প্রতিদ্বন্দ্বী। সবার আগে শেষ করো।'],
  ['চালানো', 'কম্পিউটারে: ↑/W গ্যাস, ↓/S ব্রেক, ←→ / A D স্টিয়ারিং।\nফোনে: গাড়ি নিজে থেকেই গ্যাস দেয়। নিচে বাঁয়ে ◀ ▶ দিয়ে ঘোরাও, ডানে ব্রেক।'],
  ['কৌশল', 'বাঁকের আগে ব্রেক করো। রাস্তার বাইরে ঘাসে গেলে গতি অনেক কমে যায়। অন্য গাড়িকে ধাক্কা দিলে দুজনেরই গতি কমে।'],
];
const PTS = [[0, 0], [120, 0], [190, 30], [210, 100], [170, 160], [100, 170], [70, 230], [110, 300], [60, 360], [-40, 350], [-90, 280], [-60, 200], [-120, 140], [-110, 60], [-60, 10]];
const HALF = 9, N = 1200, LAPS = 3;
export default function (root, api) {
  const wrap = el('div', ''); wrap.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none'; root.append(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); wrap.append(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd8ff); scene.fog = new THREE.Fog(0x9fd8ff, 120, 420);
  const cam = new THREE.PerspectiveCamera(65, 1, .3, 900);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x557744, 1.2)); const sun = new THREE.DirectionalLight(0xffffff, 1); sun.position.set(80, 160, 40); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ color: 0x4f9a3f })); ground.rotation.x = -Math.PI / 2; ground.position.set(40, -.05, 180); scene.add(ground);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(60, 1400), new THREE.MeshLambertMaterial({ color: 0x2b8ff0 })); river.rotation.x = -Math.PI / 2; river.position.set(290, -.02, 180); scene.add(river);
  // track
  const curve = new THREE.CatmullRomCurve3(PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', .5);
  const S = curve.getSpacedPoints(N), TAN = S.map((_, i) => S[(i + 1) % N].clone().sub(S[(i - 1 + N) % N]).normalize()), LEN = curve.getLength();
  const ribbon = (w0, w1, y, color) => { const pos = [], ind = []; for (let i = 0; i <= N; i++) { const p = S[i % N], t = TAN[i % N], nx = -t.z, nz = t.x; pos.push(p.x + nx * w0, y, p.z + nz * w0, p.x + nx * w1, y, p.z + nz * w1); if (i < N) { const a = i * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); scene.add(m); return m; };
  ribbon(-HALF, HALF, .01, 0x3a3d46); ribbon(HALF, HALF + 1.4, .02, 0xffffff); ribbon(-HALF - 1.4, -HALF, .02, 0xe5394f);
  for (let i = 0; i < N; i += 24) { const p = S[i], t = TAN[i]; const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(t.z, t.x) + Math.PI / 2; m.position.set(p.x, .03, p.z); scene.add(m); }
  { const p = S[0], line = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); line.rotation.x = -Math.PI / 2; line.position.set(p.x, .04, p.z); line.rotation.z = Math.PI / 2; scene.add(line);
    const arch = new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, HALF * 2 + 6), new THREE.MeshLambertMaterial({ color: 0xffd21a })); arch.position.set(p.x, 7, p.z); scene.add(arch);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(1, 7, 1), new THREE.MeshLambertMaterial({ color: 0x222222 })); post.position.set(p.x, 3.5, p.z + s * (HALF + 3)); scene.add(post); } }
  // trees and stands, away from the road
  const treeG = new THREE.ConeGeometry(3, 9, 7), treeM = new THREE.MeshLambertMaterial({ color: 0x2f6b2a }), near = (x, z) => S.some((p, i) => i % 6 === 0 && Math.hypot(p.x - x, p.z - z) < HALF + 8);
  for (let i = 0; i < 220; i++) { const x = -260 + Math.random() * 520, z = -150 + Math.random() * 640; if (near(x, z) || Math.abs(x - 290) < 34) continue; const t = new THREE.Mesh(treeG, treeM); t.position.set(x, 4.5, z); scene.add(t); }
  // cars
  function car(color) { const g = new THREE.Group(), body = new THREE.MeshLambertMaterial({ color }), dark = new THREE.MeshLambertMaterial({ color: 0x111111 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(4.2, .6, 1.4), body, 0, .55, 0); add(new THREE.BoxGeometry(1.2, .7, 1), dark, -.2, 1, 0); add(new THREE.BoxGeometry(.6, .15, 2.6), body, 2.1, .4, 0); add(new THREE.BoxGeometry(.5, .5, 2.4), body, -2, 1.1, 0);
    for (const [x, z] of [[1.4, 1], [1.4, -1], [-1.4, 1.05], [-1.4, -1.05]]) { const w = add(new THREE.CylinderGeometry(.5, .5, .5, 12), dark, x, .5, z); w.rotation.x = Math.PI / 2; }
    scene.add(g); return g; }
  const COLORS = [0xffd21a, 0xe5394f, 0x2b8ff0, 0x22c55e, 0xa855f7, 0xf97316], NAMES = ['তুমি', 'রকেট রনি', 'ঝড় জুই', 'বাজ বাবু', 'তুফান তানি', 'চিতা চঞ্চল'];
  const racers = COLORS.map((c, i) => ({ m: car(c), name: NAMES[i], me: i === 0, idx: (N - 14 - i * 12) % N, lap: -1, lane: (i % 2 ? 1 : -1) * 4, v: 0, top: 58 + i * 1.6 + Math.random() * 3, a: 0, x: 0, z: 0, fin: 0 }));
  racers.forEach(r => { const p = S[r.idx], t = TAN[r.idx]; r.x = p.x - t.z * r.lane; r.z = p.z + t.x * r.lane; r.a = Math.atan2(t.z, t.x); });
  const me = racers[0];
  // curvature ahead, for braking points
  const bend = i => { const a = TAN[i % N], b = TAN[(i + 40) % N]; return 1 - (a.x * b.x + a.z * b.z); };
  const nearest = r => { let best = r.idx, bd = 1e9; for (let k = -30; k <= 60; k++) { const j = (r.idx + k + N) % N, d = (S[j].x - r.x) ** 2 + (S[j].z - r.z) ** 2; if (d < bd) { bd = d; best = j; } } return [best, Math.sqrt(bd)]; };
  // input
  const keys = new Set(), kd = e => { keys.add(e.code); if (/Arrow|Space/.test(e.code)) e.preventDefault(); }, ku = e => keys.delete(e.code); addEventListener('keydown', kd); addEventListener('keyup', ku);
  const FINE = matchMedia('(pointer: fine)').matches, held = new Set();
  const hud = el('div', ''); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;font:700 18px "Anek Bangla Variable",sans-serif;color:#fff;text-shadow:0 2px 4px #000';
  const info = el('div', ''), big = el('div', ''), spd = el('div', ''); info.style.cssText = 'position:absolute;left:14px;top:10px;line-height:1.5;background:#0007;padding:8px 14px;border-radius:14px'; big.style.cssText = 'position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);font-size:90px;color:#ffd21a'; spd.style.cssText = 'position:absolute;right:16px;top:12px;font-size:30px';
  const pad = el('div', ''); pad.style.cssText = `position:absolute;inset:auto 0 16px 0;display:${FINE ? 'none' : 'flex'};justify-content:space-between;padding:0 16px;pointer-events:none`;
  const mk = (t, k) => { const b = el('button', '', t); b.type = 'button'; b.style.cssText = 'pointer-events:auto;width:88px;height:88px;border-radius:24px;border:2px solid #fff6;background:#000a;color:#fff;font:700 26px sans-serif;margin-right:10px';
    const on = e => { e.preventDefault(); held.add(k); }, off = e => { e.preventDefault(); held.delete(k); }; b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off); b.addEventListener('touchcancel', off); b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off); return b; };
  pad.append(el('div', '', mk('◀', 'L'), mk('▶', 'R')), el('div', '', mk('ব্রেক', 'B'))); hud.append(info, big, spd, pad); wrap.append(hud);
  const fit = () => { const r = wrap.getBoundingClientRect(); renderer.setSize(r.width, r.height); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); }; const ro = new ResizeObserver(fit); ro.observe(wrap); fit();
  let raf = 0, last = 0, clock = -3.5, done = false, finishers = [], lastCount = 4;
  const total = r => r.lap * N + r.idx;
  function stepRacer(r, dt) {
    const [i, d] = nearest(r); const prev = r.idx; r.idx = i; if (prev > N - 100 && i < 100) r.lap++; else if (prev < 100 && i > N - 100) r.lap--;
    const off = d > HALF + 1.2, t = TAN[i];
    if (r.me) { let steer = (keys.has('ArrowLeft') || keys.has('KeyA') || held.has('L') ? 1 : 0) - (keys.has('ArrowRight') || keys.has('KeyD') || held.has('R') ? 1 : 0);
      const gas = FINE ? keys.has('ArrowUp') || keys.has('KeyW') : !held.has('B'), brake = keys.has('ArrowDown') || keys.has('KeyS') || keys.has('Space') || held.has('B');
      const top = off ? 22 : 64; r.v += (gas ? 22 : -6) * dt; if (brake) r.v -= 42 * dt; if (r.v > top) r.v -= (r.v - top) * 2.5 * dt; r.v = clamp(r.v, -8, 70);
      r.a -= steer * dt * clamp(r.v / 22, -1, 1) * 1.9 * (1 - Math.min(.35, r.v / 200)); }
    else { // follow the racing line, slowing for bends
      const look = (i + 18) % N, tp = S[look], tn = TAN[look], tx = tp.x - tn.z * r.lane, tz = tp.z + tn.x * r.lane; let want = Math.atan2(tz - r.z, tx - r.x), da = Math.atan2(Math.sin(want - r.a), Math.cos(want - r.a)); r.a += clamp(da, -1, 1) * dt * 3;
      const target = Math.min(r.top, r.top * (1 - bend(i) * 7.5)); r.v += clamp(target - r.v, -40 * dt, 20 * dt); if (Math.random() < dt * .3) r.lane = clamp(r.lane + (Math.random() - .5) * 4, -6, 6); }
    r.x += Math.cos(r.a) * r.v * dt; r.z += Math.sin(r.a) * r.v * dt;
    if (d > HALF + 14) { const p = S[i]; r.x += (p.x - r.x) * dt * 2; r.z += (p.z - r.z) * dt * 2; } // a soft wall far out
    void t;
  }
  const frame = ts => { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts; if (document.hidden) return;
    clock += dt;
    if (clock < 0) { const c = Math.ceil(-clock); big.textContent = c > 3 ? '' : bn(c); if (c !== lastCount && c <= 3) { lastCount = c; sfx.tap(); } }
    else { if (big.textContent && clock < 1) { big.textContent = 'যাও!'; if (lastCount) { lastCount = 0; sfx.score(); } } else if (clock >= 1 && !done) big.textContent = '';
      for (const r of racers) if (!r.fin) stepRacer(r, dt); else { r.v *= .98; r.x += Math.cos(r.a) * r.v * dt; r.z += Math.sin(r.a) * r.v * dt; }
      for (let a = 0; a < racers.length; a++) for (let b = a + 1; b < racers.length; b++) { const p = racers[a], q = racers[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (d < 3.2 && d > 0) { const k = (3.2 - d) / 2; p.x -= dx / d * k; p.z -= dz / d * k; q.x += dx / d * k; q.z += dz / d * k; p.v *= .985; q.v *= .985; if ((p.me || q.me) && Math.random() < .1) sfx.hit(); } }
      for (const r of racers) if (!r.fin && r.lap >= LAPS) { r.fin = clock; finishers.push(r); if (r.me) end(); }
    }
    for (const r of racers) { r.m.position.set(r.x, 0, r.z); r.m.rotation.y = -r.a; }
    const back = 11, h = 4.5; cam.position.lerp(new THREE.Vector3(me.x - Math.cos(me.a) * back, h, me.z - Math.sin(me.a) * back), Math.min(1, dt * 6)); cam.lookAt(me.x + Math.cos(me.a) * 6, 1.2, me.z + Math.sin(me.a) * 6);
    const order = [...racers].sort((a, b) => (b.fin ? 1e9 - b.fin : total(b)) - (a.fin ? 1e9 - a.fin : total(a))), pos = order.indexOf(me) + 1;
    info.innerHTML = `ল্যাপ ${bn(clamp(me.lap + 1, 1, LAPS))}/${bn(LAPS)}<br>অবস্থান ${bn(pos)}/৬<br>সময় ${bn(Math.max(0, clock).toFixed(1))}`;
    spd.textContent = `${bn(Math.round(Math.abs(me.v) * 4.2))} কিমি/ঘ`;
    renderer.render(scene, cam); };
  function end() { if (done) return; done = true; const pos = finishers.indexOf(me) + 1, isBest = best('race', Math.round(me.fin * 10) / 10, true); big.textContent = pos === 1 ? '১ম!' : bn(pos) + ' নম্বর';
    pos === 1 ? sfx.win() : sfx.lose(); setTimeout(() => api.over({ title: pos === 1 ? 'রেস জিতেছ! 🏆' : `তুমি ${bn(pos)} নম্বরে শেষ করলে`, text: `সময় ${bn(me.fin.toFixed(1))} সেকেন্ড${isBest ? '\nনতুন সেরা সময়!' : ''}`, win: pos === 1, again: restart }), 1500); }
  const restart = () => { racers.forEach((r, i) => { r.idx = (N - 14 - i * 12) % N; r.lap = -1; r.v = 0; r.fin = 0; const p = S[r.idx], t = TAN[r.idx]; r.x = p.x - t.z * r.lane; r.z = p.z + t.x * r.lane; r.a = Math.atan2(t.z, t.x); }); clock = -3.5; done = false; finishers = []; lastCount = 4; };
  raf = requestAnimationFrame(frame);
  void LEN;
  return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); renderer.dispose(); wrap.remove(); };
}
