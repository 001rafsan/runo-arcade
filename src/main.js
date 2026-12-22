import '@fontsource-variable/anek-bangla';
import '@fontsource/lilita-one/latin-400.css';
import './style.css';
import { GAMES, CATS } from './list.js';
import { el, sfx } from './kit.js';

const $ = id => document.getElementById(id);
let cat = 'all', current = null, cleanup = null, toastT;
export function toast(t, ms = 2200) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

function grid() {
  $('cats').replaceChildren(...CATS.map(([k, n]) => { const b = el('button', k === cat ? 'on' : '', n); b.type = 'button'; b.onclick = () => { cat = k; grid(); }; return b; }));
  $('grid').replaceChildren(...GAMES.filter(g => cat === 'all' || g.cat === cat).map(g => {
    const a = el('a', 'tile', el('span', 'em', g.emoji), el('i', '', CATS.find(c => c[0] === g.cat)[1]), el('b', '', g.name), el('small', '', g.desc));
    a.href = '#/' + g.id; a.style.setProperty('--c1', g.c1); a.style.setProperty('--c2', g.c2); return a;
  }));
}
const RULES = {}; // each game module may export rules: [[title, text]]
function showRules() {
  const g = current; if (!g) return; const r = RULES[g.id] || [['নিয়ম', 'খেলার ভেতরের নির্দেশনা দেখো।']];
  $('r-title').textContent = `${g.name}: নিয়ম`; $('r-list').replaceChildren(...r.map(([k, v]) => el('li', '', el('b', '', k + ': '), v))); $('d-rules').showModal();
}
$('r-close').onclick = () => $('d-rules').close(); $('g-rules').onclick = showRules;
$('o-menu').onclick = () => { $('d-over').close(); location.hash = '#/'; };
let againFn = null; $('o-again').onclick = () => { $('d-over').close(); againFn?.(); };
$('g-again').onclick = () => { if (current) open(current, true); };
$('back').onclick = () => { location.hash = '#/'; };
$('vol').onclick = () => { sfx.volume = sfx.volume ? 0 : .6; $('vol').textContent = sfx.volume ? '🔊' : '🔇'; }; $('vol').textContent = sfx.volume ? '🔊' : '🔇';

let session = 0; // each mount gets its own api; calls from an old game (late timers) are ignored
const scoped = id => ({ toast: (...a) => id === session && toast(...a), over: o => id === session && api.over(o) });
const api = {
  toast,
  // the end of a game: a title, some lines, and what "play again" does (default: restart the game)
  over({ title, text = '', win, again } = {}) { (win ? sfx.win : win === false ? sfx.lose : () => {})(); $('o-title').textContent = title; $('o-text').textContent = text; againFn = again || (() => open(current, true)); $('d-over').showModal(); },
};
async function open(g, restart) {
  session++; cleanup?.(); cleanup = null; const play = $('play'); play.replaceChildren(); current = g;
  $('home').hidden = true; $('top').hidden = true; $('game').hidden = false; $('g-title').textContent = g.name; document.title = `${g.name} · RUNO Arcade`;
  $('g-again').hidden = !!g.app; $('g-rules').hidden = !!g.app;
  if (g.app) { play.append(Object.assign(el('iframe'), { src: g.app, title: g.name, allow: 'fullscreen; autoplay' })); return; }
  play.append(el('div', 'panel', el('p', '', 'লোড হচ্ছে…')));
  try {
    const m = await g.load(); if (current !== g) return; RULES[g.id] = m.rules; play.replaceChildren();
    cleanup = m.default(play, scoped(session)) || null;
    if (m.landscape && matchMedia('(orientation: portrait)').matches && matchMedia('(pointer: coarse)').matches) { const tip = el('div', 'rotate', el('b', '', '📱↻'), el('p', '', 'ভালো খেলতে ফোন আড়াআড়ি ঘোরাও'), el('small', '', 'চাপলে বন্ধ হবে')); tip.onclick = () => tip.remove(); play.append(tip);
      matchMedia('(orientation: landscape)').addEventListener('change', e => e.matches && tip.remove(), { once: true }); } if (!restart && !localStorage.getItem('arcade-seen-' + g.id)) { try { localStorage.setItem('arcade-seen-' + g.id, 1); } catch {} showRules(); }
  } catch (e) { console.error(e); play.replaceChildren(el('div', 'panel', el('h3', '', 'খেলাটা খোলা গেল না'), el('p', '', String(e.message || e)))); }
}
function close() { session++; cleanup?.(); cleanup = null; current = null; $('play').replaceChildren(); $('game').hidden = true; $('home').hidden = false; $('top').hidden = false; document.title = 'RUNO Arcade'; document.querySelectorAll('dialog[open]').forEach(d => d.close()); }
function route() { const id = location.hash.replace(/^#\/?/, ''), g = GAMES.find(x => x.id === id); if (g) open(g); else close(); }
addEventListener('hashchange', route); grid(); route();
if (import.meta.env.DEV) window.__arcade = { GAMES, get current() { return current; } };
