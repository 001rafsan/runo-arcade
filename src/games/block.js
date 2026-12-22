// Block World: a small voxel island in three.js. Walk, break blocks, place blocks, build whatever you like.
import * as THREE from 'three';
import { el, sfx, clamp } from '../kit.js';
export const rules = [
  ['খেলা', 'ছোট একটা ব্লকের দ্বীপ। ঘুরে বেড়াও, ব্লক ভাঙো, নতুন ব্লক বসিয়ে বাড়ি, টাওয়ার, যা খুশি বানাও। তোমার বানানো জিনিস এই ফোনেই জমা থাকে।'],
  ['কম্পিউটার', 'ক্লিক করলে মাউস আটকে যায়, মাউস নেড়ে চারদিকে তাকাও। W A S D হাঁটা, Space লাফ। বাঁ ক্লিক = ভাঙো, ডান ক্লিক = বসাও। ১-৮ বা চাকা দিয়ে ব্লক বাছো। Esc দিয়ে মাউস ছাড়ো।'],
  ['ফোন', 'বাঁ দিকে আঙুল টেনে হাঁটো, ডান দিকে টেনে তাকাও। নিচের বোতাম: লাফ, ভাঙো, বসাও, আর ব্লক বাছাই।'],
];
const X = 48, Z = 48, Y = 28;
const BLOCKS = [null, ['ঘাস', 0x5fae4a], ['মাটি', 0x8a5a33], ['পাথর', 0x8f8f9a], ['কাঠ', 0x7a4a22], ['পাতা', 0x2f7a2a], ['বালি', 0xe8d49a], ['তক্তা', 0xc98a4b], ['ইট', 0xb5452f]];
const FACES = [[1, 0, 0, .8], [-1, 0, 0, .8], [0, 1, 0, 1], [0, -1, 0, .5], [0, 0, 1, .9], [0, 0, -1, .7]];
export default function (root) {
  const wrap = el('div', ''); wrap.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none'; root.append(wrap);
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); wrap.append(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fd3ff); scene.fog = new THREE.Fog(0x8fd3ff, 25, 60);
  const cam = new THREE.PerspectiveCamera(72, 1, .05, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445533, 1.1)); const sun = new THREE.DirectionalLight(0xffffff, .9); sun.position.set(30, 50, 10); scene.add(sun);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x2b8ff0, transparent: true, opacity: .8 })); water.rotation.x = -Math.PI / 2; water.position.y = 3.6; scene.add(water);
  // world data
  const W = new Uint8Array(X * Y * Z), idx = (x, y, z) => x + X * (z + Z * y);
  const get = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? 0 : W[idx(x, y, z)], set = (x, y, z, v) => { W[idx(x, y, z)] = v; };
  const saved = (() => { try { const s = localStorage.getItem('arcade-block'); return s ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : null; } catch { return null; } })();
  function generate() {
    for (let x = 0; x < X; x++) for (let z = 0; z < Z; z++) { const dx = (x - X / 2) / (X / 2), dz = (z - Z / 2) / (Z / 2), edge = 1 - Math.min(1, Math.hypot(dx, dz));
      const h = Math.min(Y - 9, Math.floor(1.5 + Math.sqrt(edge) * 9 + (Math.sin(x * .3) * 1.4 + Math.cos(z * .25) * 1.4 + Math.sin((x + z) * .12) * 1.8) * edge));
      for (let y = 0; y <= h; y++) set(x, y, z, y === h ? (h <= 3 ? 6 : 1) : y > h - 3 ? (h <= 3 ? 6 : 2) : 3); }
    for (let i = 0; i < 18; i++) { const x = 4 + Math.floor(Math.random() * (X - 8)), z = 4 + Math.floor(Math.random() * (Z - 8)); let y = Y - 1; while (y > 0 && !get(x, y, z)) y--; if (get(x, y, z) !== 1) continue;
      for (let k = 1; k <= 4; k++) set(x, y + k, z, 4); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = 3; c <= 5; c++) if (Math.abs(a) + Math.abs(b) + (c - 3) < 4 && !get(x + a, y + c, z + b)) set(x + a, y + c, z + b, 5); }
  }
  if (saved && saved.length === W.length) W.set(saved); else generate();
  // mesh of visible faces
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }); let mesh = null;
  const col = new THREE.Color();
  function rebuild() {
    const pos = [], cols = [], ind = []; let n = 0;
    for (let y = 0; y < Y; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) { const t = get(x, y, z); if (!t) continue;
      for (const [fx, fy, fz, sh] of FACES) { if (get(x + fx, y + fy, z + fz)) continue;
        const vs = fx ? [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]].map(([a, b, c]) => [fx > 0 ? 1 : 0, b, fx > 0 ? 1 - c : c]) : fy ? [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]].map(([a, b, c]) => [a, fy > 0 ? 1 : 0, fy > 0 ? 1 - c : c]) : [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]].map(([a, b]) => [fz > 0 ? 1 - a : a, b, fz > 0 ? 1 : 0]);
        col.setHex(BLOCKS[t][1]).multiplyScalar(sh * (t === 1 && fy <= 0 ? .75 : 1)); const ns = ((x * 13 + y * 7 + z * 3) % 5) * .02;
        for (const v of vs) { pos.push(x + v[0], y + v[1], z + v[2]); cols.push(col.r + ns, col.g + ns, col.b + ns); }
        ind.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.setIndex(ind); geo.computeVertexNormals();
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); } mesh = new THREE.Mesh(geo, mat); mesh.material.side = THREE.DoubleSide; scene.add(mesh);
  }
  rebuild();
  const hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0x000000 })); scene.add(hl);
  // player
  const pl = { x: X / 2, y: Y - 2, z: Z / 2, vy: 0, yaw: 0, pitch: -.2, ground: false }; let cur = 7;
  while (pl.y > 1 && !get(Math.floor(pl.x), Math.floor(pl.y - 1), Math.floor(pl.z))) pl.y--;
  const solidAt = (x, y, z) => get(Math.floor(x), Math.floor(y), Math.floor(z));
  const hits = (x, y, z) => { for (const dx of [-.3, .3]) for (const dz of [-.3, .3]) for (const dy of [0, .9, 1.7]) if (solidAt(x + dx, y + dy, z + dz)) return true; return false; };
  function ray() { // voxel walk from the eye
    const o = cam.position, d = new THREE.Vector3(); cam.getWorldDirection(d); let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), px = x, py = y, pz = z;
    const st = [Math.sign(d.x), Math.sign(d.y), Math.sign(d.z)], td = [Math.abs(1 / d.x), Math.abs(1 / d.y), Math.abs(1 / d.z)];
    const tm = [(d.x > 0 ? x + 1 - o.x : o.x - x) * td[0], (d.y > 0 ? y + 1 - o.y : o.y - y) * td[1], (d.z > 0 ? z + 1 - o.z : o.z - z) * td[2]];
    for (let i = 0; i < 40; i++) { px = x; py = y; pz = z; const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2); if (tm[a] > 6) return null;
      if (a === 0) x += st[0]; else if (a === 1) y += st[1]; else z += st[2]; tm[a] += td[a]; if (get(x, y, z)) return { x, y, z, px, py, pz }; }
    return null;
  }
  let dirty = 0; const save = () => { try { let s = ''; for (let i = 0; i < W.length; i += 8192) s += String.fromCharCode(...W.subarray(i, i + 8192)); localStorage.setItem('arcade-block', btoa(s)); } catch {} };
  function breakB() { const r = ray(); if (!r || r.y === 0) return; set(r.x, r.y, r.z, 0); rebuild(); sfx.hit(); dirty = 1; }
  function placeB() { const r = ray(); if (!r) return; const { px, py, pz } = r; if (get(px, py, pz)) return; set(px, py, pz, cur); if (hits(pl.x, pl.y, pl.z)) { set(px, py, pz, 0); return; } rebuild(); sfx.tap(); dirty = 1; }
  // controls
  const keys = new Set(); const kd = e => { keys.add(e.code); const n = +e.key; if (n >= 1 && n <= 8) { cur = n; ui(); } if (e.code === 'Space') e.preventDefault(); }, ku = e => keys.delete(e.code);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const cv = renderer.domElement, FINE = matchMedia('(pointer: fine)').matches;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('mousedown', e => { if (!FINE) return; if (document.pointerLockElement !== cv) { cv.requestPointerLock?.(); return; } if (e.button === 0) breakB(); if (e.button === 2) placeB(); });
  const mm = e => { if (document.pointerLockElement === cv) { pl.yaw -= e.movementX * .0025; pl.pitch = clamp(pl.pitch - e.movementY * .0025, -1.5, 1.5); } }; addEventListener('mousemove', mm);
  cv.addEventListener('wheel', e => { cur = (cur + Math.sign(e.deltaY) + 7) % 8 + 1; ui(); e.preventDefault(); }, { passive: false });
  const touches = new Map(); let joy = null;
  cv.addEventListener('touchstart', e => { for (const t of e.changedTouches) { const left = t.clientX < innerWidth * .45; touches.set(t.identifier, { x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, left }); if (left) joy = t.identifier; } e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { for (const t of e.changedTouches) { const o = touches.get(t.identifier); if (!o) continue; if (!o.left) { pl.yaw -= (t.clientX - o.x) * .006; pl.pitch = clamp(pl.pitch - (t.clientY - o.y) * .006, -1.5, 1.5); } o.x = t.clientX; o.y = t.clientY; } e.preventDefault(); }, { passive: false });
  const tend = e => { for (const t of e.changedTouches) { touches.delete(t.identifier); if (joy === t.identifier) joy = null; } }; cv.addEventListener('touchend', tend); cv.addEventListener('touchcancel', tend);
  // overlay: crosshair, current block, phone buttons
  const hud = el('div', ''); hud.style.cssText = 'position:absolute;inset:0;pointer-events:none;font:600 16px "Anek Bangla Variable",sans-serif;color:#fff';
  const cross = el('div', '', '+'); cross.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:34px;text-shadow:0 0 4px #000';
  const info = el('div', ''); info.style.cssText = 'position:absolute;left:12px;top:10px;background:#0008;padding:6px 12px;border-radius:12px';
  const btns = el('div', ''); btns.style.cssText = `position:absolute;right:12px;bottom:14px;display:${FINE ? 'none' : 'grid'};grid-template-columns:repeat(2,74px);gap:10px;pointer-events:auto`;
  const mk = (t, fn) => { const b = el('button', '', t); b.type = 'button'; b.style.cssText = 'height:64px;border-radius:18px;border:2px solid #fff6;background:#000a;color:#fff;font:700 17px "Anek Bangla Variable",sans-serif'; b.addEventListener('touchstart', e => { e.preventDefault(); fn(); }, { passive: false }); b.onclick = fn; return b; };
  let jumpReq = false; btns.append(mk('ভাঙো', breakB), mk('বসাও', placeB), mk('ব্লক', () => { cur = cur % 8 + 1; ui(); }), mk('লাফ', () => { jumpReq = true; }));
  const hint = el('div', '', FINE ? 'ক্লিক করে খেলা শুরু করো' : ''); hint.style.cssText = 'position:absolute;left:50%;top:62%;transform:translateX(-50%);background:#000a;padding:8px 16px;border-radius:14px';
  hud.append(cross, info, btns, hint); wrap.append(hud);
  const ui = () => { info.textContent = `হাতে: ${BLOCKS[cur][0]}  (${cur}/৮)`; }; ui();
  document.addEventListener('pointerlockchange', () => { hint.style.display = document.pointerLockElement === cv || !FINE ? 'none' : 'block'; });
  const fit = () => { const r = wrap.getBoundingClientRect(); renderer.setSize(r.width, r.height); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(wrap); fit();
  let raf = 0, last = 0, saveT = 0;
  const frame = t => { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; if (document.hidden) return;
    let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    if (joy !== null) { const o = touches.get(joy); if (o) { s = clamp((o.x - o.sx) / 50, -1, 1); f = clamp(-(o.y - o.sy) / 50, -1, 1); } }
    const sp = 4.5 * dt, cy = Math.cos(pl.yaw), sy = Math.sin(pl.yaw), mx = (-sy * f + cy * s) * sp, mz = (-cy * f - sy * s) * sp;
    if (!hits(pl.x + mx, pl.y, pl.z)) pl.x += mx; if (!hits(pl.x, pl.y, pl.z + mz)) pl.z += mz;
    if ((keys.has('Space') || jumpReq) && pl.ground) { pl.vy = 6.6; } jumpReq = false;
    pl.vy -= 18 * dt; const ny = pl.y + pl.vy * dt; if (hits(pl.x, ny, pl.z)) { if (pl.vy < 0) { pl.ground = true; pl.y = Math.ceil(ny); } pl.vy = 0; } else { pl.y = ny; pl.ground = false; }
    if (pl.y < -10) { pl.x = X / 2; pl.z = Z / 2; pl.y = Y - 1; pl.vy = 0; }
    pl.x = clamp(pl.x, .4, X - .4); pl.z = clamp(pl.z, .4, Z - .4);
    cam.position.set(pl.x, pl.y + 1.6, pl.z); cam.rotation.set(pl.pitch, pl.yaw, 0, 'YXZ');
    const r = ray(); hl.visible = !!r; if (r) hl.position.set(r.x + .5, r.y + .5, r.z + .5);
    if (dirty && (saveT += dt) > 2) { save(); dirty = 0; saveT = 0; }
    renderer.render(scene, cam); };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); if (dirty) save(); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('mousemove', mm); if (document.pointerLockElement) document.exitPointerLock(); renderer.dispose(); mesh?.geometry.dispose(); wrap.remove(); };
}
