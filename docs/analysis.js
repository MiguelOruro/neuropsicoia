import {initialState, key, distanceMap} from './engine.js';
export function summarize(trial) {
  const attempts = trial.events.filter(e => e.type === 'attempt');
  const valid = attempts.filter(e => e.valid);
  const seen = new Set([key(initialState(trial.disk_count))]);
  const distances = distanceMap(trial.disk_count);
  let repeated = 0, reversals = 0, away = 0, neutral = 0;
  const sequence = valid.map((e, i) => {
    const previous = valid[i - 1];
    const repeatedState = seen.has(key(e.state_after));
    const reversal = !!previous && previous.from_peg === e.to_peg && previous.to_peg === e.from_peg && previous.disk_id === e.disk_id;
    const before = distances.get(key(e.state_before)), after = distances.get(key(e.state_after));
    repeated += Number(repeatedState); reversals += Number(reversal);
    away += Number(after > before); neutral += Number(after === before);
    seen.add(key(e.state_after));
    return {event_index: e.event_index, from_peg: e.from_peg, to_peg: e.to_peg, disk_id: e.disk_id,
      t_ms: e.t_ms, interval_ms: previous ? e.t_ms - previous.t_ms : null,
      distance_before: before, distance_after: after, repeated_state: repeatedState, immediate_reversal: reversal};
  });
  return {valid_moves: valid.length, illegal_attempts: attempts.length - valid.length,
    first_attempt_ms: attempts[0]?.t_ms ?? null, first_valid_move_ms: valid[0]?.t_ms ?? null,
    elapsed_ms: trial.events.at(-1)?.t_ms ?? 0, optimal_moves: 2 ** trial.disk_count - 1,
    excess_moves: trial.status === 'completed' ? valid.length - (2 ** trial.disk_count - 1) : null,
    repeated_states: repeated, immediate_reversals: reversals,
    distance_increasing_moves: away, distance_unchanged_moves: neutral,
    remaining_distance: distances.get(key(trial.events.at(-1).state_after)),
    visibility_interruptions: trial.events.filter(e => e.type === 'visibility' && e.reason === 'hidden').length,
    inter_move_ms: sequence.slice(1).map(e => e.interval_ms), sequence};
}
