export const toJSON = trial => JSON.stringify(trial, null, 2);
const cell = value => {
  if (value === null || value === undefined) return '';
  const s = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return '"' + s.replaceAll('"', '""') + '"';
};
export function toCSV(trial) {
  const metadata = ['schema_version', 'app_version', 'session_id', 'condition_id', 'trial_index', 'practice', 'disk_count', 'goal_peg', 'input_mode', 'prior_experience', 'prior_practice_trials', 'prior_information_viewed', 'prior_results_viewed', 'status'];
  const fields = ['event_index', 'type', 't_ms', 'from_peg', 'to_peg', 'disk_id', 'valid', 'reason', 'input_mode', 'state_before', 'state_after'];
  return [metadata.concat(fields.map(k => k === 'input_mode' ? 'event_input_mode' : k)).join(','),
    ...trial.events.map(event => [...metadata.map(k => cell(trial[k])), ...fields.map(k => cell(event[k]))].join(','))].join('\r\n');
}
export function download(trial, format) {
  const blob = new Blob([format === 'json' ? toJSON(trial) : '\uFEFF' + toCSV(trial)], {type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `neuropsicoia_${trial.session_id}_${trial.practice ? 'practica' : 'evaluacion'}_${trial.trial_index}.${format}`;
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
