// Boards made of points joined by straight lines (ষোলো গুটি, বাঘ-ছাগল): steps along a line, and jumps over the next point.
export const key = (x, y) => x + ',' + y;
export function network(lines) {
  const pts = new Map(), step = new Map(), jump = new Map(); // jump: from -> [{ over, to }]
  const add = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  for (const L of lines) {
    L.forEach(([x, y]) => pts.set(key(x, y), [x, y]));
    for (let i = 0; i < L.length; i++) {
      const a = key(...L[i]);
      if (i + 1 < L.length) { const b = key(...L[i + 1]); add(step, a, b); add(step, b, a); }
      if (i + 2 < L.length) { const o = key(...L[i + 1]), b = key(...L[i + 2]); add(jump, a, { over: o, to: b }); add(jump, b, { over: o, to: a }); }
    }
  }
  for (const [k, v] of step) step.set(k, [...new Set(v)]);
  return { pts, step, jump };
}
// rows and columns of a 5x5 grid, with the diagonals of the alquerque pattern
export function alquerque(y0 = 0) {
  const L = [], r = n => Array.from({ length: 5 }, (_, i) => i);
  for (const y of r()) L.push(r().map(x => [x, y + y0]));
  for (const x of r()) L.push(r().map(y => [x, y + y0]));
  const d = (pts) => L.push(pts.map(([x, y]) => [x, y + y0]));
  d([[0, 0], [1, 1], [2, 2], [3, 3], [4, 4]]); d([[4, 0], [3, 1], [2, 2], [1, 3], [0, 4]]);
  d([[2, 0], [3, 1], [4, 2]]); d([[0, 2], [1, 1], [2, 0]]); d([[0, 2], [1, 3], [2, 4]]); d([[4, 2], [3, 3], [2, 4]]);
  return L;
}
