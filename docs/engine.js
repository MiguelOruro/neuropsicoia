export const PEGS = ['A', 'B', 'C'];
export const clone = state => state.map(peg => [...peg]);
export const key = state => JSON.stringify(state);
export function initialState(n) {
  if (!Number.isInteger(n) || n < 2 || n > 5) throw new RangeError('Discos: 2–5');
  return [Array.from({length: n}, (_, i) => n - i), [], []];
}
export function move(state, from, to) {
  const next = clone(state);
  let reason = null;
  if (![from, to].every(p => Number.isInteger(p) && p >= 0 && p < 3)) reason = 'invalid_peg';
  else if (from === to) reason = 'same_peg';
  else if (!state[from].length) reason = 'empty_source';
  else if (state[to].length && state[from].at(-1) > state[to].at(-1)) reason = 'larger_on_smaller';
  const disk = Number.isInteger(from) && state[from] ? state[from].at(-1) ?? null : null;
  if (!reason) next[to].push(next[from].pop());
  return {state: next, valid: !reason, reason, disk};
}
export const complete = (state, n) => state[2].length === n;
const distances = new Map();
export function distanceMap(n) {
  if (distances.has(n)) return distances.get(n);
  const goal = [[], [], initialState(n)[0]];
  const result = new Map([[key(goal), 0]]), queue = [goal];
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i], d = result.get(key(state));
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const m = move(state, a, b), k = key(m.state);
      if (m.valid && !result.has(k)) { result.set(k, d + 1); queue.push(m.state); }
    }
  }
  distances.set(n, result);
  return result;
}
