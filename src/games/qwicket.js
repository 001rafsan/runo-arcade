// Qwicket (RUNO's own card-duel rules): the bowler plays a delivery card, the batter a shot card, both open together.
import { el, bn, sfx, shuffle, pick } from '../kit.js';
export const rules = [
  ['ম্যাচ', 'দুই ইনিংস: আগে তুমি ব্যাট করো, পরে বল। প্রতি ইনিংস ৩ ওভার (১৮ বল) বা ৩ উইকেট।'],
  ['ব্যাট করা', 'হাতে ৪টা শটের তাস (ডিফেন্স, ড্রাইভ, পুল, সুইপ, লফট)। বোলার গোপনে একটা ডেলিভারির তাস দেয় (ইয়র্কার, বাউন্সার, গুড লেংথ, ফুল টস, স্লোয়ার)। তুমি একটা শট বাছলেই দুটো একসাথে খোলে।'],
  ['ফল', 'ঠিক শট ঠিক বলে = চার-ছক্কা। ভুল শট = আউটের ঝুঁকি। ডিফেন্স প্রায় নিরাপদ কিন্তু রান কম। যেমন: বাউন্সারে পুল, ফুল টসে ড্রাইভ বা লফট, স্লোয়ারে সুইপ, ইয়র্কারে ডিফেন্স।'],
  ['বল করা', 'দ্বিতীয় ইনিংসে তুমি ডেলিভারির তাস দাও, বট শট খেলে। বটের রান তোমার চেয়ে কম রাখো।'],
  ['তাস', 'তাস দিলে ডেক থেকে নতুন একটা আসে, তাই সবসময় পছন্দের শট হাতে থাকে না। এই খেলার নিয়ম RUNO-র নিজের বানানো।'],
];
const BALLS = { Y: 'ইয়র্কার', B: 'বাউন্সার', G: 'গুড লেংথ', F: 'ফুল টস', S: 'স্লোয়ার' }, SHOTS = { D: 'ডিফেন্স', V: 'ড্রাইভ', P: 'পুল', W: 'সুইপ', L: 'লফট' };
const GRADE = { // delivery -> shot -> grade
  Y: { D: 'safe', V: 'bad', P: 'bad', W: 'ok', L: 'bad' }, B: { D: 'ok', V: 'bad', P: 'good', W: 'bad', L: 'ok' }, G: { D: 'safe', V: 'ok', P: 'ok', W: 'bad', L: 'bad' },
  F: { D: 'safe', V: 'good', P: 'ok', W: 'ok', L: 'good' }, S: { D: 'safe', V: 'bad', P: 'ok', W: 'good', L: 'ok' },
};
const ODDS = { good: [[4, .35], [6, .25], [2, .25], [1, .15]], ok: [[1, .35], [0, .2], [2, .25], [4, .12], ['W', .08]], bad: [[0, .35], ['W', .4], [1, .25]], safe: [[0, .5], [1, .4], [2, .1]] };
const roll = t => { let r = Math.random(); for (const [v, p] of t) if ((r -= p) <= 0) return v; return t[0][0]; };
const deckOf = keys => shuffle(keys.flatMap(k => Array(6).fill(k)));
export default function (root, api) {
  const box = el('div', 'panel'); root.append(box);
  let inn, score, target, myBat, myBowl, botBat, botBowl, sd, bd, last;
  function reset() { inn = 0; score = [[0, 0, 0], [0, 0, 0]]; target = null; sd = deckOf(Object.keys(SHOTS)); bd = deckOf(Object.keys(BALLS)); myBat = sd.splice(0, 4); botBowl = bd.splice(0, 4); last = null; draw(); }
  const refill = (hand, deck, keys) => { if (!deck.length) deck.push(...deckOf(keys)); hand.push(deck.pop()); };
  function ball(shot, delivery) {
    const s = score[inn], r = roll(ODDS[GRADE[delivery][shot]]); s[2]++;
    if (r === 'W') { s[1]++; sfx.hit(); } else { s[0] += r; if (r >= 4) sfx.score(); else sfx.tap(); }
    last = { shot, delivery, r };
    if (inn === 1 && s[0] > score[0][0]) return finish();
    if (s[1] >= 3 || s[2] >= 18) { if (inn === 0) { inn = 1; myBowl = bd.splice(0, 4); botBat = sd.splice(0, 4); api.toast(`ইনিংস শেষ! বটের দরকার ${bn(score[0][0] + 1)} রান`, 3000); } else return finish(); }
    draw();
  }
  function finish() { draw(); const a = score[0][0], b = score[1][0], w = a > b ? 0 : b > a ? 1 : -1;
    setTimeout(() => api.over({ title: w < 0 ? 'টাই!' : w === 0 ? 'তুমি জিতেছ! 🏏' : 'বট জিতেছে', text: `তুমি ${bn(a)}/${bn(score[0][1])} · বট ${bn(b)}/${bn(score[1][1])}`, win: w < 0 ? undefined : w === 0, again: reset }), 900); }
  const over = s => `${bn(Math.floor(s[2] / 6))}.${bn(s[2] % 6)}`;
  function cardBtn(name, kind, onclick) { const b = el('button', '', el('b', '', name)); b.type = 'button'; b.style.cssText = `min-width:120px;height:150px;border-radius:18px;font-size:20px;background:${kind === 'shot' ? 'linear-gradient(160deg,#2b6fe0,#0d1d3b)' : 'linear-gradient(160deg,#e5394f,#3b0d12)'};border:3px solid #fff;color:#fff`; b.onclick = onclick; return b; }
  function draw() {
    const s0 = score[0], s1 = score[1], kids = [el('h3', '', inn === 0 ? 'তুমি ব্যাট করছ' : 'তুমি বল করছ'),
      el('p', '', `তুমি ${bn(s0[0])}/${bn(s0[1])} (${over(s0)})  ·  বট ${inn ? `${bn(s1[0])}/${bn(s1[1])} (${over(s1)})` : 'এখনো ব্যাট করেনি'}`)];
    if (inn === 1) kids.push(el('p', '', `বটের দরকার ${bn(Math.max(0, s0[0] + 1 - s1[0]))} রান, ${bn(18 - s1[2])} বল, ${bn(3 - s1[1])} উইকেট`));
    if (last) kids.push(el('p', '', `${BALLS[last.delivery]} বনাম ${SHOTS[last.shot]} → `, el('b', '', last.r === 'W' ? 'আউট!' : last.r ? `${bn(last.r)} রান` : 'ডট বল')));
    const row = el('div', 'btns');
    if (inn === 0) { kids.push(el('p', '', 'শট বাছো:')); myBat.forEach((k, i) => row.append(cardBtn(SHOTS[k], 'shot', () => {
      const j = Math.floor(Math.random() * botBowl.length), d = botBowl.splice(j, 1)[0]; myBat.splice(i, 1); refill(myBat, sd, Object.keys(SHOTS)); refill(botBowl, bd, Object.keys(BALLS)); ball(k, d); }))); }
    else { kids.push(el('p', '', 'ডেলিভারি বাছো:')); myBowl.forEach((k, i) => row.append(cardBtn(BALLS[k], 'ball', () => {
      // the bot guesses well about half the time
      const good = botBat.find(sh => GRADE[k][sh] === 'good') || botBat.find(sh => GRADE[k][sh] === 'safe'), sh = Math.random() < .5 && good ? good : pick(botBat);
      botBat.splice(botBat.indexOf(sh), 1); myBowl.splice(i, 1); refill(botBat, sd, Object.keys(SHOTS)); refill(myBowl, bd, Object.keys(BALLS)); ball(sh, k); }))); }
    kids.push(row); box.replaceChildren(...kids);
  }
  reset();
  return () => box.remove();
}
