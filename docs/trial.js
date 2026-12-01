import {initialState, clone, move, complete, PEGS} from './engine.js';
import {summarize} from './analysis.js';
export class Trial {
  constructor({n = 3, practice = false, index = 1, sessionId, experience = 'unspecified', priorPractice = 0, informationViewed = false, resultsViewed = false, clock = () => performance.now()}) {
    if ((practice && n !== 2) || (!practice && ![3, 4, 5].includes(n))) throw new RangeError('Configuración de ensayo inválida');
    this.clock = clock; this.origin = clock(); this.state = initialState(n); this.selected = null;
    this.data = {schema_version: '0.3', app_version: '0.2.0', session_id: sessionId,
      condition_id: practice ? 'practice_2_visible_rules_v1' : 'base_visible_rules_v1', trial_index: index,
      practice, disk_count: n, goal_peg: 'C', input_mode: 'unknown', prior_experience: experience,
      prior_practice_trials: priorPractice, prior_information_viewed: informationViewed, prior_results_viewed: resultsViewed,
      status: 'running', events: [], summary: null};
    this.record('start', {}, 0);
  }
  record(type, fields = {}, time = this.clock() - this.origin) {
    const event = {event_index: this.data.events.length, type, t_ms: time,
      from_peg: null, to_peg: null, disk_id: null, valid: null, reason: null, input_mode: null,
      state_before: clone(this.state), state_after: clone(this.state), ...fields};
    this.data.events.push(event); return event;
  }
  input(mode) {
    const current = this.data.input_mode;
    this.data.input_mode = current === 'unknown' ? mode : current === mode ? current : 'mixed';
  }
  select(peg, mode = 'keyboard') {
    if (this.data.status !== 'running' || ![0, 1, 2].includes(peg)) return;
    this.input(mode);
    if (this.selected === peg) { this.cancel(mode); return; }
    if (this.selected === null) {
      this.selected = peg;
      this.record('select', {from_peg: PEGS[peg], disk_id: this.state[peg].at(-1) ?? null, input_mode: mode});
      return;
    }
    const from = this.selected; this.selected = null;
    return this.attempt(from, peg, mode);
  }
  cancel(mode = 'keyboard') {
    if (this.data.status !== 'running' || this.selected === null) return;
    this.input(mode);
    this.record('cancel', {from_peg: PEGS[this.selected], input_mode: mode}); this.selected = null;
  }
  attempt(from, to, mode = 'keyboard') {
    if (this.data.status !== 'running') return;
    this.input(mode);
    const result = move(this.state, from, to);
    const event = this.record('attempt', {from_peg: PEGS[from] ?? null, to_peg: PEGS[to] ?? null,
      disk_id: result.disk, valid: result.valid, reason: result.reason, state_after: clone(result.state), input_mode: mode});
    this.state = result.state;
    if (complete(this.state, this.data.disk_count)) this.finish('completed', event.t_ms);
    return result;
  }
  visibility(hidden) {
    if (this.data.status === 'running') this.record('visibility', {reason: hidden ? 'hidden' : 'visible'});
  }
  finish(status = 'abandoned', time = this.clock() - this.origin) {
    if (this.data.status !== 'running') return;
    if (!['completed', 'abandoned'].includes(status) || (status === 'completed' && !complete(this.state, this.data.disk_count))) throw new Error('Fin inválido');
    this.selected = null; this.data.status = status;
    this.record('end', {reason: status}, time); this.data.summary = summarize(this.data);
  }
}
