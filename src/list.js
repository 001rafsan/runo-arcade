// Every game in the arcade. load(): the game's module (mount(root, api) -> cleanup); app: a whole app shown in a frame.
// Names are RUNO's own: games in the style of famous ones have new names, characters and art.
export const CATS = [['all', 'সব'], ['sport', 'খেলাধুলা'], ['board', 'বোর্ড ও বুদ্ধি'], ['action', 'অ্যাকশন'], ['party', 'মজার']];
const G = (id, cat, name, en, emoji, c1, c2, desc, extra = {}) => ({ id, cat, name, en, emoji, c1, c2, desc, ...extra });
export const GAMES = [
  G('cricket', 'sport', 'ক্রিকেট', 'Cricket', '🏏', '#1fae5b', '#0d3b22', 'টাইমিং মিলিয়ে ব্যাট চালাও, ২ ওভারে টার্গেট তাড়া করো', { load: () => import('./games/cricket.js') }),
  G('unocricket', 'sport', 'উনো ক্রিকেট', 'Uno Cricket', '🃏', '#e0392b', '#3b0d0d', 'রং বা সংখ্যা মিলিয়ে তাস দাও, তাসেই রান আর উইকেট', { load: () => import('./games/unocricket.js') }),
  G('qwicket', 'sport', 'কুইকেট', 'Qwicket', '🎴', '#2b6fe0', '#0d1d3b', 'বোলার বনাম ব্যাটার তাসের লড়াই, ৩ ওভারের ম্যাচ', { load: () => import('./games/qwicket.js') }),
  G('football', 'sport', 'গোল রাশ', 'Goal Rush', '⚽', '#16a34a', '#0b2b17', 'ফুটবল: পাস, শট, গোল', { app: 'apps/football/' }),
  G('volleyball', 'sport', 'ভলিবল', 'Volleyball', '🏐', '#f59e0b', '#3b2a0d', 'জাল পেরিয়ে বল মারো, ১৫ পয়েন্টের ম্যাচ', { load: () => import('./games/volleyball.js') }),
  G('baseball', 'sport', 'বেসবল', 'Baseball', '⚾', '#dc2626', '#3b0d12', 'পিচ দেখে সুইং, হোম রান মারো', { load: () => import('./games/baseball.js') }),
  G('pool', 'sport', 'পকেট কিং (৮ বল পুল)', '8 Ball Pool', '🎱', '#0e7490', '#0b2530', 'টেনে ছেড়ে শট, ৮ বল শেষে', { app: 'apps/pool/' }),
  G('carrom', 'sport', 'ক্যারম তারা', 'Carrom', '🎯', '#b45309', '#3b230d', 'স্ট্রাইকার টেনে গুটি পকেটে', { app: 'apps/carrom/' }),
  G('tictactoe', 'board', 'টিক ট্যাক টো', 'Tic Tac Toe', '❌', '#7c3aed', '#1f0d3b', 'তিনটা এক লাইনে, বট বা বন্ধুর সঙ্গে', { load: () => import('./games/tictactoe.js') }),
  G('shologuti', 'board', 'ষোলো গুটি', 'Bead 16', '⚫', '#a16207', '#2e230b', '১৬টা করে গুটি, লাফিয়ে কাটো', { load: () => import('./games/shologuti.js') }),
  G('halum', 'board', 'হালুম', 'Halum', '🐯', '#ea580c', '#3b180d', 'চার বাঘ বনাম বিশ ছাগল, ঘিরে ধরো বা খেয়ে ফেলো', { load: () => import('./games/halum.js') }),
  G('uponibesh', 'board', 'উপনিবেশ', 'Uponibesh', '🏰', '#0891b2', '#0b2a33', 'এলাকা দখলের লড়াই, পাশার জোরে', { load: () => import('./games/uponibesh.js') }),
  G('jomidar', 'board', 'জমিদার বাড়ি', 'Jomidar Bari', '🏚️', '#9333ea', '#25113b', 'ভূতুড়ে বাড়িতে সোনা খোঁজো, সময়মতো পালাও', { load: () => import('./games/jomidar.js') }),
  G('goyenda', 'board', 'গোয়েন্দাগিরি', 'Goyendagiri', '🕵️', '#475569', '#141a23', 'প্রশ্ন করো, সূত্র মেলাও, অপরাধী ধরো', { load: () => import('./games/goyenda.js') }),
  G('tycoon', 'board', 'দেশ টাইকুন', 'Desh Tycoon', '🏙️', '#059669', '#0b2e22', 'জমি কেনো, ভাড়া তোলো, সবাইকে দেউলিয়া করো', { app: 'apps/tycoon/' }),
  G('monster', 'action', 'দানব বন্ধু', 'Danob Bondhu', '🐲', '#db2777', '#3b0d24', 'বনে ঘুরে দানব ধরো, দল বানিয়ে লড়াই', { load: () => import('./games/monster.js') }),
  G('gulti', 'action', 'গুলতি', 'Gulti', '🪃', '#65a30d', '#1f2e0b', 'গুলতি টেনে টাওয়ার ভাঙো, চোর ধরো', { load: () => import('./games/gulti.js') }),
  G('block', 'action', 'ব্লক জগৎ', 'Block World', '🧱', '#4d7c0f', '#1c2a0b', 'ব্লক ভাঙো, বসাও, নিজের জগৎ বানাও', { load: () => import('./games/block.js') }),
  G('runner', 'action', 'ধ্বংসস্তূপ দৌড়', 'Ruin Run', '🏃', '#d97706', '#3b260b', 'লাফাও, নিচু হও, লেন বদলাও, থেমো না', { load: () => import('./games/runner.js') }),
  G('race', 'action', 'RUNO রেস', 'RUNO Race', '🏎️', '#e11d48', '#3b0d18', 'দ্রুত গাড়ি, ৩ ল্যাপ, ৫ প্রতিদ্বন্দ্বী', { load: () => import('./games/race.js') }),
  G('royale', 'action', 'শেষ যে টেকে', 'Last Stand', '🎯', '#0369a1', '#0b1f33', '২০ জন নামে, জোন ছোট হয়, শেষজন জেতে', { load: () => import('./games/royale.js') }),
  G('climb', 'action', 'ঢোলে চড়ে পাহাড়', 'Dhol Climb', '⛰️', '#57534e', '#1c1917', 'ঢোলে বসে লাঠি দিয়ে পাহাড় চড়ো, পড়লে আবার নিচে', { load: () => import('./games/climb.js') }),
  G('nogor', 'action', 'নগর: রাতের শহর', 'Nogor', '🌃', '#c026d3', '#2b0b33', 'গল্পের মিশন, শহরে গাড়ি চালাও, পুলিশ এড়াও', { load: () => import('./games/nogor.js') }),
  G('mind', 'party', 'মন পড়ি', 'Mon Pori', '🔮', '#6d28d9', '#1d0d3b', 'মনে মনে কিছু ভাবো, প্রশ্নে প্রশ্নে বলে দেব', { load: () => import('./games/mind.js') }),
  G('baagdum', 'party', 'বাগডুম', 'Baagdum', '🥁', '#be123c', '#3b0d16', 'ঢোলের তালে তাল মেলাও', { load: () => import('./games/baagdum.js') }),
];
