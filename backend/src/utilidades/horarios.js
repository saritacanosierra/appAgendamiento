import { ZONA_HORARIA_DEFECTO } from './zonasPais.js';

const DIAS_SEMANA = [
  'domingo',
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
];

export function nombreDiaDesdeFecha(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const dt = new Date(anio, mes - 1, dia);
  return DIAS_SEMANA[dt.getDay()];
}

export function minutosDesdeMedianoche(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function minutosAHora(minutos) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function sumarMinutosAHora(hora, minutos) {
  return minutosAHora(minutosDesdeMedianoche(hora) + minutos);
}

export function normalizarHora(hora) {
  const partes = hora.split(':');
  return `${partes[0].padStart(2, '0')}:${partes[1].padStart(2, '0')}`;
}

/** true si el tramo [horaInicio, horaFin) intersecta algun bloqueo/descanso del dia. */
export function solapaConBloqueos(horaInicio, duracionMinutos, bloqueos = []) {
  if (!bloqueos?.length) return false;

  const inicio = minutosDesdeMedianoche(normalizarHora(horaInicio));
  const fin = inicio + duracionMinutos;

  return bloqueos.some((bloqueo) => {
    if (!bloqueo?.desde || !bloqueo?.hasta) return false;
    const bloqueoInicio = minutosDesdeMedianoche(normalizarHora(bloqueo.desde));
    const bloqueoFin = minutosDesdeMedianoche(normalizarHora(bloqueo.hasta));
    if (bloqueoFin <= bloqueoInicio) return false;
    return inicio < bloqueoFin && fin > bloqueoInicio;
  });
}

/**
 * Genera horarios disponibles segun apertura/cierre, bloqueos, duracion y citas existentes.
 */
export function calcularHorariosDisponibles({
  horarioDia,
  duracionMinutos,
  citasOcupadas = [],
  intervaloMinutos = 15,
}) {
  if (!horarioDia?.apertura || !horarioDia?.cierre) {
    return [];
  }

  const bloqueos = horarioDia.bloqueos ?? [];
  const inicio = minutosDesdeMedianoche(normalizarHora(horarioDia.apertura));
  const fin = minutosDesdeMedianoche(normalizarHora(horarioDia.cierre));
  const ultimoInicio = fin - duracionMinutos;

  if (ultimoInicio < inicio) {
    return [];
  }

  const horarios = [];

  for (let min = inicio; min <= ultimoInicio; min += intervaloMinutos) {
    const horaInicio = minutosAHora(min);

    const solapaCita = citasOcupadas.some(
      (cita) =>
        minutosDesdeMedianoche(cita.hora_inicio) < min + duracionMinutos
        && minutosDesdeMedianoche(cita.hora_fin) > min
    );

    const solapaBloqueo = solapaConBloqueos(horaInicio, duracionMinutos, bloqueos);

    if (!solapaCita && !solapaBloqueo) {
      horarios.push(horaInicio);
    }
  }

  return horarios;
}

/** Normaliza bloqueos dentro del objeto horarios de una marca. */
export function normalizarHorariosMarca(horarios = {}) {
  if (!horarios || typeof horarios !== 'object') return {};

  const normalizado = {};

  for (const [dia, horario] of Object.entries(horarios)) {
    if (!horario) {
      normalizado[dia] = null;
      continue;
    }

    const bloqueos = (horario.bloqueos ?? [])
      .map((b) => ({
        desde: normalizarHora(String(b.desde ?? '')),
        hasta: normalizarHora(String(b.hasta ?? '')),
      }))
      .filter((b) => {
        if (!b.desde || !b.hasta) return false;
        return minutosDesdeMedianoche(b.desde) < minutosDesdeMedianoche(b.hasta);
      });

    normalizado[dia] = {
      apertura: normalizarHora(horario.apertura ?? '10:00'),
      cierre: normalizarHora(horario.cierre ?? '19:00'),
      bloqueos,
    };
  }

  return normalizado;
}

/** Comprueba si una cita cabe en el horario del dia (apertura/cierre y sin bloqueos). */
export function horarioPermitidoParaCita(horarioDia, horaInicio, duracionMinutos) {
  if (!horarioDia?.apertura || !horarioDia?.cierre) {
    return { ok: false, error: 'La marca no atiende este dia.' };
  }

  const inicio = minutosDesdeMedianoche(normalizarHora(horaInicio));
  const fin = inicio + duracionMinutos;
  const apertura = minutosDesdeMedianoche(normalizarHora(horarioDia.apertura));
  const cierre = minutosDesdeMedianoche(normalizarHora(horarioDia.cierre));

  if (inicio < apertura || fin > cierre) {
    return { ok: false, error: 'Fuera del horario de atencion.' };
  }

  if (solapaConBloqueos(horaInicio, duracionMinutos, horarioDia.bloqueos)) {
    return { ok: false, error: 'Horario bloqueado (descanso).' };
  }

  return { ok: true };
}

export function construirFechaHoraLocal(fecha, hora) {
  return `${fecha}T${normalizarHora(hora)}:00`;
}

export const ANTELACION_MINIMA_CLIENTE_HORAS = 2;

function parteReloj(zona, instante) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: zona,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const partes = Object.fromEntries(
    fmt.formatToParts(instante)
      .filter((parte) => parte.type !== 'literal')
      .map((parte) => [parte.type, parte.value])
  );
  if (partes.hour === '24') partes.hour = '00';
  return partes;
}

function desfaseMinutos(zona, instante) {
  const partes = parteReloj(zona, instante);
  const pared = Date.UTC(
    Number(partes.year),
    Number(partes.month) - 1,
    Number(partes.day),
    Number(partes.hour),
    Number(partes.minute),
    Number(partes.second)
  );
  return Math.round((pared - instante.getTime()) / 60_000);
}

export function relojEnZona(zona = ZONA_HORARIA_DEFECTO, ahora = new Date()) {
  const partes = parteReloj(zona, ahora);
  return {
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    hora: `${partes.hour}:${partes.minute}`,
  };
}

export function instanteEnZona(fecha, hora, zona = ZONA_HORARIA_DEFECTO) {
  const [anio, mes, dia] = String(fecha).split('-').map(Number);
  const [hh, mm] = normalizarHora(hora).split(':').map(Number);
  const supuesto = Date.UTC(anio, mes - 1, dia, hh, mm, 0);
  const desfase1 = desfaseMinutos(zona, new Date(supuesto));
  let utc = supuesto - desfase1 * 60_000;
  const desfase2 = desfaseMinutos(zona, new Date(utc));
  if (desfase2 !== desfase1) utc = supuesto - desfase2 * 60_000;
  return new Date(utc);
}

/** Minutos restantes hasta el inicio de la cita (negativo si ya paso). */
export function minutosHastaInicioCita(fecha, horaInicio, zona = ZONA_HORARIA_DEFECTO, ahora = new Date()) {
  const inicio = instanteEnZona(fecha, horaInicio, zona);
  return (inicio.getTime() - ahora.getTime()) / 60_000;
}

export function cumpleAntelacionMinimaCliente(
  fecha,
  horaInicio,
  horasMinimas = ANTELACION_MINIMA_CLIENTE_HORAS,
  zona = ZONA_HORARIA_DEFECTO
) {
  return minutosHastaInicioCita(fecha, horaInicio, zona) >= horasMinimas * 60;
}

/** Cancelacion publica permitida hasta el inicio del servicio (no incluye la hora exacta de inicio). */
export function puedeCancelarCitaPublica(fecha, horaInicio, zona = ZONA_HORARIA_DEFECTO) {
  return minutosHastaInicioCita(fecha, horaInicio, zona) > 0;
}

/** true si la hora de inicio ya llego o paso. */
export function citaServicioYaInicio(fecha, horaInicio, zona = ZONA_HORARIA_DEFECTO, ahora = new Date()) {
  return minutosHastaInicioCita(fecha, horaInicio, zona, ahora) <= 0;
}

/** true si el horario del servicio ya termino. */
export function citaServicioYaFinalizo(fecha, horaFin, zona = ZONA_HORARIA_DEFECTO) {
  return minutosHastaInicioCita(fecha, horaFin, zona) <= 0;
}

export function fechaEsPasada(fecha, zona = ZONA_HORARIA_DEFECTO, ahora = new Date()) {
  return String(fecha) < relojEnZona(zona, ahora).fecha;
}

export function filtrarHorasPasadas(fecha, horarios, zona = ZONA_HORARIA_DEFECTO, ahora = new Date()) {
  const reloj = relojEnZona(zona, ahora);
  if (fecha !== reloj.fecha) return horarios;
  const ahoraMin = minutosDesdeMedianoche(reloj.hora);
  return horarios.filter((hora) => minutosDesdeMedianoche(hora) > ahoraMin);
}
