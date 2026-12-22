// Mon Pori: think of an animal, food, thing or job; the game asks yes/no questions and guesses. It learns new answers.
import { el, bn, sfx } from '../kit.js';
export const rules = [
  ['খেলা', 'মনে মনে একটা প্রাণী, খাবার, জিনিস বা পেশা ভাবো। আমি প্রশ্ন করব, তুমি উত্তর দেবে। তারপর আমি বলে দেব তুমি কী ভেবেছ!'],
  ['উত্তর', 'হ্যাঁ, না, সম্ভবত, মনে হয় না, অথবা জানি না। ভুল উত্তর দিলেও চলবে, আমি একটু কম নিশ্চিত হব।'],
  ['শেখা', 'আমি না পারলে তুমি নামটা লিখে দিও। এই ফোনে পরের বার সেটা আমি চিনব।'],
];
const Q = {
  a: 'এটা কি জীবন্ত প্রাণী?', m: 'এটা কি বাচ্চাকে দুধ খাওয়ায় (স্তন্যপায়ী)?', b: 'এটা কি পাখি?', w: 'এর সাথে কি পানির সম্পর্ক আছে (পানিতে থাকে বা চলে)?', p: 'মানুষ কি এটা বাড়িতে পোষে বা পালে?',
  g: 'এটা কি মানুষের চেয়ে বড়?', f: 'এটা কি উড়তে পারে?', l: 'এর কি চারটা পা আছে?', k: 'এটা কি অন্য প্রাণী খায়?', e: 'এটা কি খাওয়া বা পান করা যায়?', s: 'এটা কি মিষ্টি?',
  fr: 'এটা কি গাছে ধরে (ফল)?', o: 'এটা চলতে কি বিদ্যুৎ বা ব্যাটারি লাগে?', v: 'এতে কি চড়ে কোথাও যাওয়া যায়?', h: 'এটা কি হাতে ধরে ব্যবহার করা হয়?', r: 'এটা কি শরীরে পরা হয়?',
  q: 'এটা কি গোল?', gr: 'এটা কি সবুজ রঙের হয়?', y: 'এটা কি হলুদ রঙের হয়?', x: 'এটা কি একজন মানুষ (কোনো পেশা)?', u: 'এরা কি সাধারণত বিশেষ পোশাক বা ইউনিফর্ম পরে?',
  t: 'এই কাজ কি বাইরে খোলা জায়গায় করা হয়?', d: 'এটা কি দোকানে কিনতে পাওয়া যায়?', z: 'এটা কি বিপজ্জনক হতে পারে?', c: 'এটা কি বাংলাদেশের জাতীয় প্রতীক?', i: 'এটা কি হাতের তালুর চেয়েও ছোট?',
  dr: 'এটা কি পান করা হয়?', ht: 'এটা কি গরম গরম খাওয়া হয়?', sp: 'এটা কি ঝাল?', rn: 'এটা কি বৃষ্টির দিনে বেশি কাজে লাগে?', rd: 'এর সাথে কি পড়া-লেখার সম্পর্ক আছে?', tv: 'এদের কি প্রায়ই টিভিতে দেখা যায়?',
};
const BASE = {
  'বাঘ': 'a m l k z c g', 'বিড়াল': 'a m l k p', 'কুকুর': 'a m l k p z', 'গরু': 'a m l g p e', 'হাতি': 'a m l g z', 'ইলিশ মাছ': 'a w e c d', 'কাক': 'a b f k', 'দোয়েল পাখি': 'a b f c',
  'ছাগল': 'a m l p e', 'সাপ': 'a k z', 'কুমির': 'a w l k z g', 'ব্যাঙ': 'a w l i k gr', 'মুরগি': 'a b p e d', 'ঘোড়া': 'a m l g v p', 'প্রজাপতি': 'a f i', 'মশা': 'a f i z', 'বানর': 'a m', 'হাঁস': 'a b w p e f',
  'আম': 'e s fr y gr d', 'কাঁঠাল': 'e s fr gr c d', 'রসগোল্লা': 'e s q d', 'ভাত': 'e ht', 'ডাব': 'e dr fr gr q d', 'কলা': 'e s fr y d', 'চা': 'e dr ht d', 'বিরিয়ানি': 'e ht sp d',
  'মোবাইল ফোন': 'o h d', 'টেলিভিশন': 'o d tv', 'ছাতা': 'h d rn', 'রিকশা': 'v t', 'বাস': 'v g', 'নৌকা': 'v w g rn', 'উড়োজাহাজ': 'v g f', 'হাতঘড়ি': 'r q d o', 'চশমা': 'r d rd', 'ফুটবল': 'q d tv', 'বই': 'h d rd', 'বৈদ্যুতিক পাখা': 'o d', 'লুঙ্গি': 'r d',
  'ডাক্তার': 'x u', 'শিক্ষক': 'x rd', 'পুলিশ': 'x u t z', 'কৃষক': 'x t gr', 'জেলে': 'x t w', 'ক্রিকেটার': 'x u t tv',
};
const ANS = [['হ্যাঁ', 1], ['সম্ভবত', .75], ['জানি না', null], ['মনে হয় না', .25], ['না', 0]];
const load = () => { try { return JSON.parse(localStorage.getItem('arcade-mind') || '{}'); } catch { return {}; } };
export default function (root, api) {
  const box = el('div', 'panel'); root.append(box);
  let items, asked, wrong, cur, n, answers, stage;
  function reset() {
    const learned = load(); items = Object.entries(BASE).map(([name, s]) => ({ name, has: Object.fromEntries(Object.keys(Q).map(k => [k, s.split(' ').includes(k) ? 1 : 0])), w: 1 }));
    Object.entries(learned).forEach(([name, has]) => { const old = items.find(i => i.name === name); if (old) Object.assign(old.has, has); else items.push({ name, has: { ...has }, w: 1, learned: true }); });
    asked = new Set(); wrong = new Set(); answers = {}; n = 0; stage = 'intro'; draw();
  }
  const live = () => items.filter(i => !wrong.has(i.name));
  function nextQ() {
    const L = live(), tot = L.reduce((s, i) => s + i.w, 0); let bestK = null, bestV = -1;
    for (const k of Object.keys(Q)) { if (asked.has(k)) continue; const yes = L.reduce((s, i) => s + i.w * (i.has[k] ?? .5), 0) / tot, v = Math.min(yes, 1 - yes); if (v > bestV) { bestV = v; bestK = k; } }
    return bestV < .02 ? null : bestK;
  }
  function step() {
    const L = live().sort((a, b) => b.w - a.w), tot = L.reduce((s, i) => s + i.w, 0);
    if (!L.length) { stage = 'learn'; return draw(); }
    const q = nextQ(); if ((L[0].w / tot > .8 && n >= 4) || !q || n >= 22) { cur = L[0]; stage = 'guess'; sfx.score(); return draw(); }
    cur = q; stage = 'ask'; draw();
  }
  function answer(v) {
    asked.add(cur); n++; if (v !== null) { answers[cur] = v; live().forEach(i => { const h = i.has[cur] ?? .5, match = 1 - Math.abs(h - v); i.w *= .08 + .92 * match; }); }
    sfx.tap(); step();
  }
  function draw() {
    const kids = [el('div', '', '🔮')]; kids[0].style.cssText = 'font-size:90px;margin-top:20px;filter:drop-shadow(0 0 30px #8b5cf6)';
    if (stage === 'intro') { kids.push(el('h3', '', 'মনে মনে কিছু একটা ভাবো'), el('p', '', 'একটা প্রাণী, খাবার, জিনিস বা পেশা। ভাবা হলে "শুরু" চাপো।'));
      const b = el('button', 'main', 'শুরু'); b.onclick = () => { sfx.tap(); step(); }; kids.push(el('div', 'btns', b)); }
    if (stage === 'ask') { kids.push(el('p', '', `প্রশ্ন ${bn(n + 1)}`), el('h3', '', Q[cur])); const row = el('div', 'btns');
      ANS.forEach(([t, v]) => { const b = el('button', v === 1 ? 'main' : '', t); b.onclick = () => answer(v); row.append(b); }); kids.push(row); }
    if (stage === 'guess') { kids.push(el('p', '', `${bn(n)}টা প্রশ্নের পর আমার মনে হয়…`), el('h3', '', `তুমি ভেবেছ: ${cur.name}!`)); const row = el('div', 'btns'), y = el('button', 'main', 'ঠিক! 🎉'), no = el('button', '', 'না, ভুল');
      y.onclick = () => { remember(cur.name); sfx.win(); api.over({ title: 'ধরে ফেলেছি! 🔮', text: `${cur.name}, ${bn(n)}টা প্রশ্নে।`, win: false, again: reset }); };
      no.onclick = () => { wrong.add(cur.name); sfx.bad(); if (wrong.size >= 3 || n >= 22) { stage = 'learn'; draw(); } else step(); }; row.append(y, no); kids.push(row); }
    if (stage === 'learn') { kids.push(el('h3', '', 'আমি হেরে গেলাম!'), el('p', '', 'তুমি কী ভেবেছিলে? লিখে দাও, পরের বার চিনব।'));
      const inp = el('input'); inp.placeholder = 'যেমন: শিয়াল'; inp.maxLength = 30; inp.style.cssText = 'height:48px;border-radius:14px;border:1px solid #fff3;background:#1c1a24;color:#fff;font-size:20px;padding:0 14px;width:260px';
      const b = el('button', 'main', 'শেখাও'); b.onclick = () => { const name = inp.value.trim(); if (name) remember(name); api.over({ title: 'তুমি জিতেছ! 🏆', text: name ? `ধন্যবাদ! "${name}" এখন আমি চিনি।` : 'পরের বার ধরব!', win: true, again: reset }); };
      kids.push(el('div', 'btns', inp, b)); }
    box.replaceChildren(...kids);
  }
  function remember(name) { const L = load(); L[name] = { ...(L[name] || {}), ...answers }; try { localStorage.setItem('arcade-mind', JSON.stringify(L)); } catch {} }
  reset();
  return () => box.remove();
}
