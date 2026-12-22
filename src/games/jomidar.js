// Jomidar Bari (RUNO's own rules): push your luck in a haunted mansion. Go deeper for gold, or run home with it.
import { el, bn, sfx, shuffle, pick } from '../kit.js';
export const rules = [
  ['গল্প', 'পুরোনো জমিদার বাড়িতে লুকোনো মোহর আছে, আর আছে ভূত। তুমি আর দুই বট পাঁচ রাত ধরে ভেতরে ঢোকো। এই খেলার নিয়ম RUNO-র নিজের বানানো।'],
  ['প্রতি ঘর', 'প্রতি ধাপে একটা নতুন ঘর খোলে। মোহরের ঘর হলে যারা ভেতরে আছে, তারা সমান ভাগে পায় (বাকিটা ঘরে পড়ে থাকে)।'],
  ['ভূত', 'একই ধরনের ভূত দ্বিতীয়বার দেখা দিলে ভেতরে থাকা সবাই ভয়ে পালায় আর সেই রাতের সব মোহর হারায়।'],
  ['পালানো', 'প্রতি ধাপের আগে ঠিক করো: "আরও ভেতরে" না "বাড়ি ফিরি"। ফিরলে সে রাতের মোহর পাকা হয়, পথে পড়ে থাকা মোহরও কুড়িয়ে নাও (একা ফিরলে সবটা)।'],
  ['জয়', 'পাঁচ রাত শেষে যার পাকা মোহর বেশি, সে-ই নতুন জমিদার।'],
];
const GHOSTS = { petni: ['পেত্নী', '👻'], skondo: ['স্কন্ধকাটা', '💀'], mamdo: ['মামদো', '🧟'], shakchunni: ['শাঁকচুন্নি', '🧛'], nishi: ['নিশি', '🌑'] };
const ROOMS = ['দরবার ঘর', 'নাচঘর', 'সিন্দুক ঘর', 'রান্নাঘর', 'ছাদের সিঁড়ি', 'পাঠাগার', 'অন্দরমহল', 'তোষাখানা', 'পুরোনো আস্তাবল', 'গোপন সুড়ঙ্গ', 'ঠাকুরদালান', 'বৈঠকখানা'];
const GOLD = [1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17];
export default function (root, api) {
  const box = el('div', 'panel'); root.append(box);
  const P = [{ name: 'তুমি', me: true }, { name: 'বট রাজু', risk: .5 }, { name: 'বট মিনু', risk: .75 }];
  let night, deck, path, pot, bag, inside, lost, banner, decided;
  function reset() { night = 0; P.forEach(p => { p.bank = 0; }); lost = []; nextNight(); }
  function nextNight() {
    night++; if (night > 5) return finish();
    deck = shuffle([...GOLD.map(v => ({ gold: v })), ...Object.keys(GHOSTS).flatMap(k => lost.filter(x => x === k).length >= 2 ? [] : [{ ghost: k }, { ghost: k }, { ghost: k }].slice(lost.includes(k) ? 1 : 0))]);
    path = []; pot = 0; P.forEach(p => { p.bag = 0; p.in = true; }); banner = `রাত ${bn(night)}: বাড়িতে ঢুকলে সবাই`; reveal();
  }
  function reveal() {
    const c = deck.pop(), inn = P.filter(p => p.in); c.room = pick(ROOMS); path.push(c);
    if (c.gold) { const each = Math.floor(c.gold / inn.length); inn.forEach(p => p.bag += each); c.left = c.gold - each * inn.length; banner = `${c.room}: ${bn(c.gold)} মোহর! প্রত্যেকে ${bn(each)}`; sfx.score(); }
    else { const same = path.filter(x => x.ghost === c.ghost).length; banner = `${c.room}: ${GHOSTS[c.ghost][0]} ${GHOSTS[c.ghost][1]}`;
      if (same >= 2) { inn.forEach(p => { p.bag = 0; p.in = false; }); lost.push(c.ghost); banner += ` আবার! সবাই ভয়ে পালাল, মোহর হারাল।`; sfx.boom(); draw(); return setTimeout(nextNight, 2200); } sfx.bad(); }
    decided = false; draw(); if (!P[0].in) setTimeout(botTurn, 900);
  }
  function choose(stay) { if (decided) return; decided = true; P[0].leave = !stay; botTurn(); }
  function botTurn() {
    const ghosts = path.filter(x => x.ghost).map(x => x.ghost), danger = ghosts.length / Math.max(1, deck.length) * 1.4;
    P.slice(1).forEach(p => { if (!p.in) return; p.leave = p.bag > 0 && (Math.random() < danger * (1.2 - p.risk) + (p.bag > 12 ? .25 : 0)); });
    const going = P.filter(p => p.in && p.leave);
    if (going.length) { const share = path.reduce((s, c) => s + (c.left || 0), 0), each = Math.floor(share / going.length);
      going.forEach(p => { p.bank += p.bag + each; p.in = false; p.bag = 0; }); path.forEach(c => { if (c.left) c.left = 0; }); const g = [...path].reverse().find(c => c.gold); if (g) g.left = share - each * going.length;
      banner = `${going.map(p => p.name).join(', ')} বাড়ি ফিরল`; sfx.tap(); }
    P.forEach(p => p.leave = false);
    if (!P.some(p => p.in)) { draw(); return setTimeout(nextNight, 1500); }
    if (!deck.length) { P.forEach(p => { if (p.in) { p.bank += p.bag; p.in = false; } }); banner = 'বাড়ির সব ঘর দেখা শেষ!'; draw(); return setTimeout(nextNight, 1500); }
    draw(); setTimeout(reveal, 800);
  }
  function finish() { const top = Math.max(...P.map(p => p.bank)), won = P[0].bank === top;
    api.over({ title: won ? 'তুমি নতুন জমিদার! 🏆' : 'অন্য কেউ জমিদার হলো', text: P.map(p => `${p.name}: ${bn(p.bank)} মোহর`).join('\n'), win: won, again: reset }); }
  function draw() {
    const kids = [el('h3', '', `রাত ${bn(Math.min(night, 5))} / ৫`), el('p', '', banner)];
    const tbl = el('div', 'btns'); P.forEach(p => tbl.append(el('div', '', el('b', '', p.name), el('br'), `পাকা ${bn(p.bank)} · থলেতে ${bn(p.bag)} · ${p.in ? 'ভেতরে 🕯️' : 'বাইরে 🏠'}`)));
    [...tbl.children].forEach(d => d.style.cssText = 'background:#26232f;border-radius:14px;padding:10px 14px;text-align:center;min-width:150px');
    kids.push(tbl);
    const trail = el('div', 'btns'); path.forEach(c => { const d = el('div', '', c.gold ? `💰${bn(c.gold)}${c.left ? ` (${bn(c.left)} পড়ে)` : ''}` : GHOSTS[c.ghost][1] + ' ' + GHOSTS[c.ghost][0]);
      d.style.cssText = `padding:8px 12px;border-radius:12px;background:${c.gold ? '#4a3b0b' : '#3b1030'};font-size:16px`; trail.append(d); }); kids.push(trail);
    if (P[0].in && !decided && deck.length > 0) { const row = el('div', 'btns'), a = el('button', 'main', 'আরও ভেতরে 🕯️'), b = el('button', '', 'বাড়ি ফিরি 🏠');
      a.onclick = () => choose(true); b.onclick = () => choose(false); row.append(a, b); kids.push(row); }
    kids.push(el('p', '', `ঘরে বাকি ${bn(deck.length)} কার্ড · ভূত দেখা গেছে: ${path.filter(c => c.ghost).map(c => GHOSTS[c.ghost][0]).join(', ') || 'নেই'}`));
    box.replaceChildren(...kids);
  }
  reset();
  return () => box.remove();
}
