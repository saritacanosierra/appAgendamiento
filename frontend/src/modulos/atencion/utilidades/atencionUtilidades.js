import { formatearPrecio } from '../../../compartido/utilidades/temaMarca';

export const MIN_SEGUNDOS_CRONOMETRO = 5;

export const PASOS_ATENCION = [
  { id: 1, etiqueta: 'Seleccionar cita' },
  { id: 2, etiqueta: 'Medir tiempo' },
  { id: 3, etiqueta: 'Confirmar' },
];

export function inicialesCliente(nombre) {
  if (!nombre) return '?';
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export const CANTIDAD_EXTRA_MAX = 99;

export function normalizarCantidadExtra(valor) {
  const n = Math.floor(Number(valor));
  if (!Number.isFinite(n) || n < 1) return 0;
  return Math.min(CANTIDAD_EXTRA_MAX, n);
}

export function extraVacio() {
  return { concepto: '', monto: '' };
}

export function extraDesdeServicio(servicio, cantidad = 1) {
  const precioUnitario = Number(servicio.precio) || 0;
  const cantidadFinal = normalizarCantidadExtra(cantidad) || 1;
  return {
    concepto: servicio.nombre ?? '',
    precioUnitario,
    cantidad: cantidadFinal,
    monto: precioUnitario * cantidadFinal,
    servicioId: servicio.id,
  };
}

export function montoLineaExtra(extra) {
  const cantidad = normalizarCantidadExtra(extra?.cantidad) || 1;
  if (extra?.servicioId != null && extra?.precioUnitario != null) {
    return (Number(extra.precioUnitario) || 0) * cantidad;
  }
  return Number(extra?.monto) || 0;
}

export function prepararExtrasParaApi(listaExtras) {
  return listaExtras
    .map((extra) => {
      const concepto = String(extra.concepto ?? '').trim();
      const servicioId = extra.servicioId ?? null;
      const cantidad = normalizarCantidadExtra(extra.cantidad) || 1;
      const monto = montoLineaExtra({ ...extra, cantidad });
      return { concepto, monto, servicioId, cantidad };
    })
    .filter((extra) => extra.monto > 0 && (extra.servicioId || extra.concepto))
    .map(({ concepto, monto, servicioId, cantidad }) =>
      servicioId ? { concepto, monto, servicioId, cantidad } : { concepto, monto }
    );
}

export function mensajeConfirmacionAtencion(cita) {
  const facturacion = cita.facturacion ?? {};
  const precioBase = facturacion.precioBase ?? cita.servicio?.precio ?? 0;
  const precioAdicional = facturacion.precioAdicional ?? 0;
  const precioFinal = facturacion.precioFinal ?? precioBase + precioAdicional;
  const partes = [`${cita.cliente.nombre} — ${cita.servicio.nombre}.`];

  if (precioAdicional > 0) {
    const detalleExtras = (facturacion.extras ?? [])
      .map((extra) => `${extra.concepto} (${formatearPrecio(extra.monto)})`)
      .join(', ');
    partes.push(
      detalleExtras
        ? `Adicionales: ${detalleExtras}.`
        : `Adicionales: ${formatearPrecio(precioAdicional)}.`
    );
  }

  partes.push(`Total facturado: ${formatearPrecio(precioFinal)}.`);
  partes.push(`Duracion: ${facturacion.duracionRealMinutos ?? 0} min.`);

  return partes.join(' ');
}

export function pasoActivoAtencion(citaSeleccionada, segundosCronometro) {
  if (!citaSeleccionada) return 1;
  if (segundosCronometro < MIN_SEGUNDOS_CRONOMETRO) return 2;
  return 3;
}

export function etiquetaEstadoCronometro(activo, segundos) {
  if (activo) return 'Servicio en curso';
  if (segundos > 0) return 'Pausado';
  return 'Listo para iniciar';
}
