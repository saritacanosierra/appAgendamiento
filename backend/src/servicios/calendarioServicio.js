/** Servicio para enlaces Google Calendar e ICS */
export class CalendarioServicio {
  generarEnlaceGoogleCalendar(cita) {
    const titulo = encodeURIComponent(cita.titulo ?? 'Cita spa de unas');
    const inicio = this.formatearFechaGoogle(cita.fecha_inicio ?? '');
    const fin = this.formatearFechaGoogle(cita.fecha_fin ?? '');
    const detalles = encodeURIComponent(cita.descripcion ?? '');
    const ubicacion = encodeURIComponent(cita.ubicacion ?? '');
    const zona = cita.zona_horaria || cita.zonaHoraria || '';
    const ctz = zona ? `&ctz=${encodeURIComponent(zona)}` : '';

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titulo}&dates=${inicio}/${fin}&details=${detalles}&location=${ubicacion}${ctz}`;
  }

  generarArchivoIcs(cita) {
    const uid = cita.codigo ?? `cita-${Date.now()}`;
    const titulo = this.escaparIcs(cita.titulo ?? 'Cita spa de unas');
    const zona = cita.zona_horaria || cita.zonaHoraria || '';
    const inicio = this.formatearFechaIcs(cita.fecha_inicio ?? '');
    const fin = this.formatearFechaIcs(cita.fecha_fin ?? '');
    const lineaInicio = zona ? `DTSTART;TZID=${zona}:${inicio}` : `DTSTART:${inicio}`;
    const lineaFin = zona ? `DTEND;TZID=${zona}:${fin}` : `DTEND:${fin}`;
    const descripcion = this.escaparIcs(cita.descripcion ?? '');
    const ubicacion = this.escaparIcs(cita.ubicacion ?? '');
    const dtstamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Spa Unas//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}@spa-unas`,
      `DTSTAMP:${dtstamp.slice(0, 15)}Z`,
      lineaInicio,
      lineaFin,
      `SUMMARY:${titulo}`,
      `DESCRIPTION:${descripcion}`,
      `LOCATION:${ubicacion}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
  }

  formatearFechaGoogle(fechaHora) {
    const pared = String(fechaHora ?? '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
    if (pared) return `${pared[1]}${pared[2]}${pared[3]}T${pared[4]}${pared[5]}${pared[6] ?? '00'}`;
    const d = fechaHora ? new Date(fechaHora) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  }

  formatearFechaIcs(fechaHora) {
    return this.formatearFechaGoogle(fechaHora);
  }

  escaparIcs(texto) {
    return String(texto).replace(/\r\n|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  }
}
