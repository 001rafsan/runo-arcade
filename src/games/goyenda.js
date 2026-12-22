// Goyendagiri (RUNO's own rules): a necklace is stolen. Who took it, where was it hidden, and with what?
import { el, bn, sfx, shuffle, pick } from '../kit.js';
export const rules = [
  ['গল্প', 'চৌধুরী বাড়ি থেকে দামী হার চুরি গেছে। একজন চোর, একটা লুকোনোর জায়গা আর একটা জিনিস (যা দিয়ে চুরি) গোপন খামে রাখা আছে। তুমি আর দুই বট গোয়েন্দা। এই খেলার নিয়ম RUNO-র নিজের বানানো।'],
  ['তাস', 'বাকি সব তাস তিনজনের মধ্যে ভাগ হয়। তোমার হাতের তাস খামে নেই, তাই খাতায় আগেই কাটা থাকে।'],
  ['প্রশ্ন', 'নিজের পালায় একজন সন্দেহভাজন, একটা জায়গা আর একটা জিনিস বেছে "জিজ্ঞেস" করো। পরের জন থেকে যার কাছে এর কোনো একটা আছে, সে গোপনে একটা দেখায়। কেউ না দেখালে বুঝবে, ওগুলো হয়তো খামেই আছে!'],
  ['অভিযোগ', 'নিশ্চিত হলে "অভিযোগ" করো। ঠিক হলে জিতলে। ভুল হলে তুমি খেলা থেকে বাদ। বটরাও একই কাজ করে, তাই তাড়াতাড়ি করো।'],
];
const SUS = ['মালী করিম', 'ড্রাইভার বাবলু', 'রাঁধুনি জরিনা', 'ম্যানেজার সেন', 'ভাগ্নে টুটুল', 'গায়িকা রুনা'];
const PLC = ['বাগান', 'ছাদ', 'রান্নাঘর', 'গ্যারেজ', 'লাইব্রেরি', 'পুকুরঘাট'];
const ITM = ['ছাতা', 'চাবির গোছা', 'মোমদানি', 'দড়ি', 'টর্চ', 'মইয়ের টুকরো'];
const CATS = [['সন্দেহভাজন', SUS, '🧑'], ['জায়গা', PLC, '🏠'], ['জিনিস', ITM, '🔦']];
export default function (root, api) {
  const box = el('div', 'panel'); root.append(box);
  let secret, hands, known, turn, log, pickd, out, done, asking;
  const players = ['তুমি', 'বট টিনা', 'বট মন্টু'];
  function reset() {
    secret = CATS.map(([, a]) => pick(a)); const rest = shuffle(CATS.flatMap(([, a]) => a).filter(c => !secret.includes(c)));
    hands = [[], [], []]; rest.forEach((c, i) => hands[i % 3].push(c)); known = hands.map(h => new Set(h)); // cards each player knows are not in the envelope
    turn = 0; log = ['তদন্ত শুরু! তোমার হাতের তাস খাতায় কাটা আছে।']; pickd = [null, null, null]; out = [false, false, false]; done = false; asking = false; draw();
  }
  function ask(who, q) {
    const n = players.length; let shower = -1, card = null;
    for (let k = 1; k < n; k++) { const j = (who + k) % n, has = hands[j].filter(c => q.includes(c)); if (has.length) { shower = j; card = j === 0 ? has[0] : pick(has); break; } }
    const qs = q.join(' · ');
    if (shower < 0) log.unshift(`${players[who]} জিজ্ঞেস করল: ${qs} → কেউ দেখাতে পারল না!`);
    else { known[who].add(card); log.unshift(`${players[who]} জিজ্ঞেস করল: ${qs} → ${players[shower]} একটা তাস দেখাল${who === 0 ? `: «${card}»` : shower === 0 ? ` (তুমি দেখালে «${card}»)` : ''}`); }
    if (who !== 0 && shower < 0) q.forEach(c => { if (!hands[who].includes(c)) known[who].noneShown = [...(known[who].noneShown || []), c]; });
    return shower;
  }
  function accuse(who, q) {
    const ok = q.every((c, i) => c === secret[i]); log.unshift(`${players[who]} অভিযোগ করল: ${q.join(' · ')} → ${ok ? 'ঠিক!' : 'ভুল!'}`);
    if (ok) { done = true; draw(); sfx[who === 0 ? 'win' : 'lose']();
      return setTimeout(() => api.over({ title: who === 0 ? 'রহস্য ভেদ! 🕵️' : `${players[who]} আগে ধরে ফেলল`, text: `চোর ${secret[0]}, হার লুকোনো ছিল ${secret[1]}-এ, চুরি হয়েছিল ${secret[2]} দিয়ে।`, win: who === 0, again: reset }), 900); }
    out[who] = true; sfx.bad(); if (who === 0) { done = true; draw(); return setTimeout(() => api.over({ title: 'ভুল অভিযোগ', text: `আসল উত্তর: ${secret.join(' · ')}`, win: false, again: reset }), 900); }
    if (out[1] && out[2]) { done = true; draw(); return setTimeout(() => api.over({ title: 'তুমি জিতেছ!', text: 'দুই বটই ভুল করল।', win: true, again: reset }), 900); }
  }
  function next() { if (done) return; do turn = (turn + 1) % 3; while (out[turn]); draw(); if (turn !== 0) setTimeout(botMove, 1100); }
  function botMove() {
    if (done || turn === 0) return; const me = turn, unknown = CATS.map(([, a]) => a.filter(c => !known[me].has(c)));
    const sure = unknown.map((u, i) => u.length === 1 ? u[0] : (known[me].noneShown || []).find(c => CATS[i][1].includes(c) && !hands[me].includes(c) && !known[me].has(c)));
    if (unknown.every(u => u.length === 1) || (sure.every(Boolean) && Math.random() < .35)) accuse(me, sure.map((s, i) => s || unknown[i][0]));
    else ask(me, unknown.map((u, i) => Math.random() < .2 ? pick(hands[me].filter(c => CATS[i][1].includes(c)).concat(u)) : pick(u)));
    sfx.tap(); next();
  }
  function draw() {
    const kids = [el('h3', '', done ? 'তদন্ত শেষ' : turn === 0 ? 'তোমার পালা' : `${players[turn]} ভাবছে…`)];
    const book = el('div', 'btns');
    CATS.forEach(([title, arr, ic], ci) => {
      const col = el('div', ''); col.style.cssText = 'background:#1c1a24;border-radius:16px;padding:10px;min-width:190px'; col.append(el('b', '', `${ic} ${title}`));
      arr.forEach(c => { const crossed = known[0].has(c), sel = pickd[ci] === c, b = el('button', '', `${crossed ? '✗ ' : ''}${c}`);
        b.type = 'button'; b.style.cssText = `display:block;width:100%;margin-top:6px;height:40px;border-radius:12px;border:2px solid ${sel ? '#ffd21a' : '#ffffff22'};background:${sel ? '#4a3d0b' : crossed ? '#2a1d1d' : '#26232f'};color:${crossed ? '#8a7f7f' : '#fff'};font-size:16px;text-decoration:${crossed ? 'line-through' : 'none'}`;
        b.onclick = () => { if (turn !== 0 || done) return; pickd[ci] = sel ? null : c; sfx.tap(); draw(); }; col.append(b); });
      book.append(col);
    });
    kids.push(book);
    if (turn === 0 && !done) { const row = el('div', 'btns'), a = el('button', 'main', 'জিজ্ঞেস করো'), b = el('button', '', 'অভিযোগ করো ⚖️'), ready = pickd.every(Boolean);
      a.disabled = b.disabled = !ready; a.onclick = () => { ask(0, [...pickd]); pickd = [null, null, null]; sfx.move(); next(); };
      b.onclick = () => { if (confirm(`নিশ্চিত? ${pickd.join(' · ')}\nভুল হলে তুমি বাদ।`)) { accuse(0, [...pickd]); if (!done) next(); } };
      row.append(a, b); kids.push(el('p', '', ready ? pickd.join(' · ') : 'প্রতিটা তালিকা থেকে একটা করে বাছো'), row); }
    kids.push(el('p', '', `তোমার হাতে: ${hands[0].join(', ')}`));
    const lg = el('div', ''); lg.style.cssText = 'max-width:640px;width:100%;font-size:15px;color:#cfc8da;display:flex;flex-direction:column;gap:4px';
    log.slice(0, 8).forEach(l => lg.append(el('div', '', '• ' + l))); kids.push(lg);
    box.replaceChildren(...kids);
  }
  reset();
  return () => { done = true; box.remove(); };
}
