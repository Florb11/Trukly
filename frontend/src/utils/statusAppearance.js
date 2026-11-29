const statuses = {
  finalizado: ['Finalizado', 'success', 'check'], resuelto: ['Resuelto', 'success', 'check'], confirmado: ['Confirmado', 'success', 'check'],
  activo: ['Activo', 'success', 'check'], disponible: ['Disponible', 'success', 'check'], habilitado: ['Habilitado', 'success', 'check'], vinculado: ['Vinculado', 'success', 'check'],
  'en curso': ['En curso', 'info', 'clock'], 'en viaje': ['En viaje', 'info', 'truck'], 'en revision': ['En revisión', 'info', 'search'], 'en reparacion': ['En revisión', 'info', 'search'],
  asignado: ['Asignado', 'assigned', 'calendar'], aceptado: ['Aceptado', 'accepted', 'check'],
  pendiente: ['Pendiente', 'warning', 'clock'], 'en mantenimiento': ['En mantenimiento', 'warning', 'tool'], incompleto: ['Registro incompleto', 'warning', 'alert'], inconsistente: ['Requiere revisión', 'warning', 'alert'],
  'sin registro': ['Sin controles', 'neutral', 'minus'], 'sin configurar': ['Sin configurar', 'neutral', 'minus'], 'sin vincular': ['Sin vincular', 'neutral', 'minus'], 'vinculacion pendiente': ['Vinculación pendiente', 'warning', 'clock'],
  cancelado: ['Cancelado', 'danger', 'x'], inactivo: ['Inactivo', 'neutral', 'minus'],
};

export function statusAppearance(state) {
  const text = String(state ?? '').trim();
  const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  const config = Object.hasOwn(statuses, normalized) ? statuses[normalized] : null;
  return config ? { label: config[0], tone: config[1], icon: config[2] }
    : { label: text || 'Sin estado', tone: 'neutral', icon: 'minus' };
}
