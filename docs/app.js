import {Trial} from './trial.js';
import {initialState, PEGS} from './engine.js';
import {download} from './export.js';
import {explorationNotes} from './interpretation.js';
import {studies} from './evidence.js';
const $ = id => document.getElementById(id);
const sessionId = crypto.randomUUID();
const trials = []; let active = null, displayed = null;
function onActivate(button, action) {
  let pointerMode = null;
  button.addEventListener('pointerdown', e => { pointerMode = e.pointerType === 'touch' ? 'touch' : e.pointerType === 'pen' ? 'pen' : 'mouse'; });
  button.addEventListener('keydown', () => { pointerMode = null; });
  button.addEventListener('click', e => {
    const mode = e.detail === 0 ? 'keyboard' : pointerMode ?? 'mouse';
    pointerMode = null; action(mode);
  });
}
let informationViewed = false, resultsViewed = false;
const tabNames = ['patient', 'results', 'about', 'project'];
function openTab(name, focus = false) {
  if (!tabNames.includes(name) || (active?.data.status === 'running' && name !== 'patient')) return;
  tabNames.forEach(tab => {
    const selected = tab === name, button = $(`tab-${tab}`);
    button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1;
    $(`panel-${tab}`).hidden = !selected;
  });
  if (name === 'about') informationViewed = true;
  if (name === 'results' && displayed) resultsViewed = true;
  if (focus) $(`tab-${name}`).focus();
}
function lockTabs(locked) {
  $('tab-results').disabled = locked; $('tab-about').disabled = locked; $('tab-project').disabled = locked;
  $('tab-notice').textContent = locked ? 'Ensayo en curso. Resultados y referencias estarán disponibles al finalizar o abandonar.' : 'Herramienta educativa y experimental. No es una prueba clínica validada.';
}
tabNames.forEach(name => {
  const button = $(`tab-${name}`);
  button.addEventListener('click', () => openTab(name));
  button.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); const enabled = tabNames.filter(t => !$(`tab-${t}`).disabled), index = enabled.indexOf(name);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? enabled.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length;
    openTab(enabled[next], true);
  });
});
document.querySelectorAll('[data-open-tab]').forEach(b => b.addEventListener('click', () => openTab(b.dataset.openTab, true)));
const buttons = PEGS.map((name, i) => {
  const button = document.createElement('button'); button.className = 'peg'; button.type = 'button';
  onActivate(button, mode => {
    if (!active || active.data.status !== 'running') return;
    const result = active.select(i, mode);
    if (active.data.status !== 'running') { finishUI(); return; }
    $('message').textContent = result ? result.valid ? 'Movimiento realizado. Selecciona el siguiente origen.' : result.reason === 'empty_source' ? 'Movimiento no permitido: la torre de origen está vacía.' : 'Movimiento no permitido: un disco grande no puede ir sobre uno pequeño.' : active.selected === null ? 'Selección cancelada.' : `Torre ${name} seleccionada. Elige el destino o cancela.`;
    renderBoard();
  }); $('board').append(button); return button;
});
function renderBoard() {
  const running = active?.data.status === 'running';
  const state = active?.state ?? initialState($('mode').value === 'practice' ? 2 : Number($('disks').value));
  buttons.forEach((button, i) => {
    button.replaceChildren(); button.disabled = !running; button.setAttribute('aria-pressed', String(running && active.selected === i));
    button.setAttribute('aria-label', `Torre ${PEGS[i]}${i === 2 ? ', destino final' : ''}. ${state[i].length ? `Discos de abajo hacia arriba: ${state[i].join(', ')}. Superior: ${state[i].at(-1)}.` : 'Vacía.'}`);
    const stack = document.createElement('span'); stack.className = 'stack'; stack.setAttribute('aria-hidden', 'true');
    state[i].forEach(disk => { const el = document.createElement('span'); el.className = 'disk'; el.dataset.disk = disk; el.style.width = `${28 + disk * 13}%`; el.textContent = disk; stack.append(el); });
    const label = document.createElement('span'); label.className = 'peg-label'; label.textContent = `${PEGS[i]}${i === 2 ? ' · Meta' : ''}`;
    button.append(stack, label);
  });
  $('cancel').disabled = !running || active.selected === null;
}
function configure() {
  const practice = $('mode').value === 'practice'; $('disks').disabled = practice;
  $('start').textContent = practice ? 'Iniciar práctica' : 'Iniciar evaluación';
  active = null; $('phase').textContent = 'Preparación'; renderBoard();
}
$('mode').addEventListener('change', configure); $('disks').addEventListener('change', configure);
$('config').addEventListener('submit', event => {
  event.preventDefault(); if (active?.data.status === 'running') return;
  const practice = $('mode').value === 'practice';
  active = new Trial({n: practice ? 2 : Number($('disks').value), practice, sessionId, index: trials.length + 1,
    experience: $('experience').value, priorPractice: trials.filter(t => t.practice).length, informationViewed, resultsViewed});
  openTab('patient'); lockTabs(true);
  $('settings').disabled = true; $('start').disabled = true; $('abandon').disabled = false;
  $('report').hidden = true; $('history').querySelectorAll('button').forEach(b => { b.disabled = true; });
  $('phase').textContent = practice ? 'Práctica' : 'Evaluación';
  $('message').textContent = 'Ensayo iniciado. Selecciona la torre de origen.'; renderBoard(); buttons[0].focus();
});
function cancel(mode = 'keyboard') { active?.cancel(mode); renderBoard(); $('message').textContent = 'Selección cancelada.'; }
onActivate($('cancel'), cancel);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && active?.selected !== null && active?.data.status === 'running') cancel(); });
$('abandon').addEventListener('click', () => { active?.finish(); finishUI(); });
document.addEventListener('visibilitychange', () => active?.visibility(document.hidden));
window.addEventListener('beforeunload', e => { if (active?.data.status === 'running' || trials.length) { e.preventDefault(); e.returnValue = ''; } });
function finishUI() {
  if (!active || active.data.status === 'running' || trials.includes(active.data)) return;
  trials.push(active.data); $('settings').disabled = false; $('start').disabled = false; $('abandon').disabled = true;
  $('phase').textContent = active.data.status === 'completed' ? 'Completado' : 'Abandonado';
  $('message').textContent = 'Ensayo finalizado. Puedes consultar el informe o iniciar otro ensayo.';
  lockTabs(false); renderBoard(); showReport(active.data); openTab('results'); $('report-title').focus();
  $('history').replaceChildren();
  trials.forEach(trial => { const b = document.createElement('button'); b.textContent = `${trial.trial_index}. ${trial.practice ? 'Práctica' : 'Evaluación'} · ${trial.disk_count} discos · ${trial.status === 'completed' ? 'completado' : 'abandonado'}`; b.addEventListener('click', () => { showReport(trial); $('report-title').focus(); }); $('history').append(b); });
}
const seconds = value => value === null ? 'Sin registro' : (value / 1000).toLocaleString('es', {minimumFractionDigits: 3, maximumFractionDigits: 3}) + ' s';
function showReport(trial) {
  displayed = trial; const s = trial.summary; $('report').hidden = false; $('no-results').hidden = true;
  $('report-context').textContent = `Ensayo ${trial.trial_index} · ${trial.practice ? 'Práctica (no combinar con evaluación)' : 'Evaluación exploratoria'} · ${trial.disk_count} discos · ${trial.status === 'completed' ? 'Completado' : 'Abandonado, resultado incompleto'} · Prácticas previas: ${trial.prior_practice_trials}. Información consultada antes: ${trial.prior_information_viewed ? 'sí' : 'no'}. Resultados anteriores consultados: ${trial.prior_results_viewed ? 'sí' : 'no'}.`;
  const metrics = [['Movimientos válidos', s.valid_moves], ['Intentos ilegales', s.illegal_attempts], ['Duración total', seconds(s.elapsed_ms)], ['Primer intento', seconds(s.first_attempt_ms)], ['Primer movimiento válido', seconds(s.first_valid_move_ms)], ['Exceso sobre mínimo', s.excess_moves ?? 'No aplica'], ['Estados revisitados', s.repeated_states], ['Retrocesos inmediatos', s.immediate_reversals], ['Aumentan distancia a meta', s.distance_increasing_moves], ['Conservan distancia a meta', s.distance_unchanged_moves], ['Cambios a pestaña oculta', s.visibility_interruptions], ['Distancia restante', s.remaining_distance]];
  $('metrics').replaceChildren(); metrics.forEach(([label, value]) => { const card = document.createElement('div'); card.className = 'metric'; const strong = document.createElement('strong'), span = document.createElement('span'); strong.textContent = value; span.textContent = label; card.append(strong, span); $('metrics').append(card); });
  $('interpretation').textContent = `El mínimo matemático para este inicio es ${s.optimal_moves} movimientos. Aumentar o conservar la distancia a la meta describe un movimiento que no reduce el camino mínimo restante; no es un error clínico. Los retornos no se etiquetan como perseveración. Para explorar el desempeño, considera comprensión de reglas, estrategia, aprendizaje, memoria de trabajo e interacción motora como hipótesis alternativas. ${s.visibility_interruptions ? 'Se registraron interrupciones de visibilidad: el reloj continuó y los tiempos deben revisarse con ese contexto.' : 'No se detectaron cambios a pestaña oculta; esto no descarta otras interrupciones.'} Los milisegundos son marcas del navegador, no una precisión instrumental garantizada.`;
  renderTrajectory(s);
  $('hypotheses').replaceChildren();
  explorationNotes(trial).forEach(note => {
    const card = document.createElement('article'); card.className = 'hypothesis';
    const title = document.createElement('h4'); title.textContent = note.observation; card.append(title);
    for (const [label, value] of [['Posibles explicaciones', note.alternatives], ['Qué contrastar', note.contrast]]) {
      const p = document.createElement('p'), strong = document.createElement('strong'); strong.textContent = label + ': '; p.append(strong, document.createTextNode(value)); card.append(p);
    } $('hypotheses').append(card);
  });
  $('sequence').replaceChildren(); s.sequence.forEach(e => { const row = document.createElement('tr'); [e.event_index, e.disk_id, `${e.from_peg} → ${e.to_peg}`, seconds(e.t_ms), seconds(e.interval_ms), `${e.distance_before} / ${e.distance_after}`, [e.repeated_state ? 'Estado revisitado' : '', e.immediate_reversal ? 'Retroceso inmediato' : ''].filter(Boolean).join('; ') || '—'].forEach(value => { const td = document.createElement('td'); td.textContent = value; row.append(td); }); $('sequence').append(row); });
}
$('json').addEventListener('click', () => displayed && download(displayed, 'json'));
$('csv').addEventListener('click', () => displayed && download(displayed, 'csv'));
function renderTrajectory(summary) {
  const values = [summary.optimal_moves, ...summary.sequence.map(e => e.distance_after)], maximum = Math.max(...values, 1);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 800 220'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Distancia a la meta: inicia en ${values[0]} y termina en ${values.at(-1)} tras ${summary.valid_moves} movimientos. Los valores completos están en la tabla de secuencia.`);
  const add = (tag, attrs, text) => { const e = document.createElementNS(svg.namespaceURI, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text) e.textContent = text; svg.append(e); return e; };
  [0, maximum].forEach(v => { const y = 180 - v / maximum * 145; add('line', {x1: 45, y1: y, x2: 775, y2: y, stroke: '#cad7df'}); add('text', {x: 30, y: y + 5, 'text-anchor': 'end'}, String(v)); });
  const coords = values.map((v, i) => `${45 + i / Math.max(1, values.length - 1) * 730},${180 - v / maximum * 145}`);
  add('polyline', {points: coords.join(' '), fill: 'none', stroke: '#006b69', 'stroke-width': 3});
  if (values.length === 1) add('circle', {cx: 45, cy: 35, r: 5, fill: '#006b69'});
  add('text', {x: 45, y: 210}, 'Inicio'); add('text', {x: 775, y: 210, 'text-anchor': 'end'}, `Movimiento ${summary.valid_moves}`);
  $('trajectory').replaceChildren(svg);
}
function renderStudies() {
  const selected = $('study-filter').value, filtered = studies.filter(s => selected === 'all' || s.topic === selected);
  $('study-count').textContent = `${filtered.length} de ${studies.length} estudios`; $('studies').replaceChildren();
  filtered.forEach(study => {
    const card = document.createElement('article'); card.className = 'panel study'; card.id = study.id;
    const category = document.createElement('p'); category.className = 'eyebrow'; category.textContent = study.topic;
    const heading = document.createElement('h3'); heading.textContent = `${study.authors} (${study.year})`;
    const title = document.createElement('p'); title.className = 'study-title'; title.textContent = study.title;
    card.append(category, heading, title);
    const dl = document.createElement('dl');
    for (const [label, value] of [['Muestra', study.sample], ['Método', study.method], ['Hallazgo', study.finding], ['Límites', study.limitations]]) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = label; dd.textContent = value; dl.append(dt, dd); }
    const location = document.createElement('p'); location.className = 'small'; location.textContent = `${study.pages} ${study.reviewScope}`;
    const links = document.createElement('div'); links.className = 'reference-links';
    for (const [label, url] of [['DOI: ' + study.doi, `https://doi.org/${study.doi}`], ['PDF en la fuente original', study.sourceUrl]]) {
      if (!url) continue; const a = document.createElement('a'); a.textContent = label; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a);
    } card.append(dl, location, links); $('studies').append(card);
  });
}
for (const topic of new Set(studies.map(s => s.topic))) { const option = document.createElement('option'); option.value = topic; option.textContent = topic; $('study-filter').append(option); }
$('study-filter').addEventListener('change', renderStudies);
renderStudies();
renderBoard();
