// Descriptive prompts, deliberately without normative thresholds or diagnostic labels.
export function explorationNotes(trial) {
  const s = trial.summary, notes = [];
  const add = (observation, alternatives, contrast) => notes.push({observation, alternatives, contrast});
  if (trial.status !== 'completed') add('Ensayo incompleto.', 'El abandono puede depender de comprensión, cansancio, disponibilidad, dificultad o interacción con la interfaz.', 'Documentar el motivo en la evaluación externa. No interpretar el tiempo como tiempo de resolución ni comparar el exceso de movimientos.');
  if (s.illegal_attempts) add(`${s.illegal_attempts} intento(s) no permitido(s).`, 'Considerar comprensión y mantenimiento de reglas, monitorización de la acción y posibles selecciones accidentales.', 'Comprobar comprensión e interacción; contrastar con otras tareas antes de atribuirlo a control inhibitorio.');
  else if (s.valid_moves) add('No se registraron intentos ilegales.', 'Se respetaron las restricciones observadas en los movimientos registrados.', 'Esto no demuestra por sí solo integridad de las funciones ejecutivas. Considerar el resto del desempeño.');
  else add('No se registraron intentos de movimiento.', 'No hay ejecución suficiente para describir el seguimiento de las reglas.', 'Comprobar si la persona inició la interacción y comprendió cómo seleccionar origen y destino.');
  if (s.repeated_states || s.immediate_reversals) add(`${s.repeated_states} llegada(s) a estados ya visitados; ${s.immediate_reversals} retroceso(s) inmediato(s).`, 'Puede haber exploración, revisión de una decisión, pérdida del plan o familiarización con la tarea.', 'Revisar en qué parte del recorrido aparecen. Un retorno no identifica perseveración ni una lesión.');
  if (s.excess_moves > 0) add(`${s.excess_moves} movimiento(s) por encima del mínimo matemático.`, 'La ruta puede reflejar conocimiento estratégico, aprendizaje o demandas de mantener subobjetivos.', 'Contrastar con la explicación de la persona tras el ensayo y con tareas complementarias. No inferir un déficit a partir del exceso.');
  if (s.first_valid_move_ms !== null) add('La latencia inicial y los intervalos se conservaron sin puntos de corte.', 'El tiempo combina deliberación, comprensión, ejecución motora y uso de la interfaz.', 'Explorar el contexto de las pausas. Esta versión no clasifica los tiempos como normales o patológicos.');
  if (s.visibility_interruptions) add(`${s.visibility_interruptions} cambio(s) a pestaña oculta.`, 'La duración incluye el intervalo fuera de la página; el reloj no se pausa.', 'Revisar la secuencia de eventos antes de comparar los tiempos.');
  add('Contexto de exposición y repetición.', 'La práctica, la información previa y la consulta de resultados pueden modificar la estrategia.', 'Comparar solo condiciones equivalentes y controlar el orden. Las hipótesis mostradas son propuestas de exploración, no hallazgos individuales validados.');
  return notes;
}
