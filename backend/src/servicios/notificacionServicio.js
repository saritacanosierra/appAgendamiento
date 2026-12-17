import { NotificacionRepositorio } from '../repositorios/notificacionRepositorio.js';

export function mapearNotificacion(fila) {
  if (!fila) return null;
  return {
    id: fila.id,
    marcaId: fila.marca_id,
    tipo: fila.tipo,
    titulo: fila.titulo,
    mensaje: fila.mensaje,
    leida: Boolean(fila.leida),
    referenciaTipo: fila.referencia_tipo,
    referenciaId: fila.referencia_id,
    createdAt: fila.created_at,
  };
}

export class NotificacionServicio {
  constructor(repo = new NotificacionRepositorio()) {
    this.repo = repo;
  }

  async listar(marcaId, opciones = {}) {
    const filas = await this.repo.listarPorMarca(marcaId, opciones);
    return filas.map(mapearNotificacion);
  }

  async resumen(marcaId) {
    const [noLeidas, recientes] = await Promise.all([
      this.repo.contarNoLeidas(marcaId),
      this.repo.listarPorMarca(marcaId, { limite: 20 }),
    ]);

    return {
      noLeidas,
      recientes: recientes.map(mapearNotificacion),
    };
  }

  async registrar(datos) {
    const id = await this.repo.crear(datos);
    const fila = await this.repo.buscarPorId(datos.marcaId, id);
    return mapearNotificacion(fila);
  }

  async registrarNuevaCita({
    marcaId,
    citaId,
    origen,
    clienteNombre,
    servicioNombre,
    fecha,
    horaInicio,
    esperandoAbono = false,
  }) {
    const esPublica = origen === 'publica';
    let titulo = esPublica ? 'Nueva reserva en linea' : 'Cita creada manualmente';
    if (esperandoAbono) {
      titulo = 'Nueva reserva: revisar abono';
    }

    const notificacion = await this.registrar({
      marcaId,
      tipo: esPublica ? 'nueva_reserva_publica' : 'nueva_cita_admin',
      titulo,
      mensaje: `${clienteNombre} — ${servicioNombre}, ${fecha} a las ${horaInicio}`,
      referenciaTipo: 'cita',
      referenciaId: citaId,
    });

    try {
      const { pushAdminServicio } = await import('./pushAdminServicio.js');
      await pushAdminServicio.enviarAMarca(marcaId, {
        titulo: notificacion.titulo,
        cuerpo: notificacion.mensaje,
        url: '/admin/agenda',
        etiqueta: `cita-${citaId}`,
      });
    } catch {
      // El push no bloquea la notificacion interna
    }

    return notificacion;
  }

  async registrarSolicitudReagendamiento({
    marcaId, citaId, clienteNombre, servicioNombre, fechaActual, horaActual, fechaSolicitada, horaSolicitada,
  }) {
    return this.registrar({
      marcaId,
      tipo: 'solicitud_reagendamiento',
      titulo: 'Solicitud de reagendamiento',
      mensaje: `${clienteNombre} — ${servicioNombre}: ${fechaActual} ${horaActual} → ${fechaSolicitada} ${horaSolicitada}`,
      referenciaTipo: 'cita',
      referenciaId: citaId,
    });
  }

  async registrarConfirmacionCliente({ marcaId, citaId, clienteNombre, servicioNombre, fecha, horaInicio }) {
    return this.registrar({
      marcaId,
      tipo: 'confirmacion_cliente',
      titulo: 'La clienta confirmo que va a asistir',
      mensaje: `${clienteNombre} — ${servicioNombre}, ${fecha} a las ${horaInicio}`,
      referenciaTipo: 'cita',
      referenciaId: citaId,
    });
  }

  async registrarCancelacionCliente({ marcaId, citaId, clienteNombre, servicioNombre, fecha, horaInicio }) {
    return this.registrar({
      marcaId,
      tipo: 'cancelacion_cliente',
      titulo: 'Cita cancelada por el cliente',
      mensaje: `${clienteNombre} — ${servicioNombre}, ${fecha} a las ${horaInicio}`,
      referenciaTipo: 'cita',
      referenciaId: citaId,
    });
  }

  async registrarReagendamientoAprobado({ marcaId, citaId, clienteNombre, servicioNombre, fecha, horaInicio }) {
    return this.registrar({
      marcaId,
      tipo: 'reagendamiento_aprobado',
      titulo: 'Reagendamiento confirmado',
      mensaje: `${clienteNombre} — ${servicioNombre}, nueva fecha ${fecha} a las ${horaInicio}`,
      referenciaTipo: 'cita',
      referenciaId: citaId,
    });
  }

  async registrarPlanPorVencer({ marcaId, diasRestantes, venceEn }) {
    return this.registrar({
      marcaId,
      tipo: 'plan_por_vencer',
      titulo: `Tu plan vence en ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`,
      mensaje: `Renueva antes del ${venceEn} para seguir operando sin interrupciones.`,
      referenciaTipo: 'suscripcion',
      referenciaId: marcaId,
    });
  }

  async registrarPlanVencido({ marcaId, venceEn }) {
    return this.registrar({
      marcaId,
      tipo: 'plan_vencido',
      titulo: 'Plan de suscripcion vencido',
      mensaje: `Tu plan vencio el ${venceEn}. El panel y las reservas quedaron bloqueados hasta renovar.`,
      referenciaTipo: 'suscripcion',
      referenciaId: marcaId,
    });
  }

  async marcarLeida(marcaId, id) {
    const ok = await this.repo.marcarLeida(marcaId, id);
    if (!ok) return { error: 'Notificacion no encontrada.', codigoHttp: 404 };
    const fila = await this.repo.buscarPorId(marcaId, id);
    return { notificacion: mapearNotificacion(fila) };
  }

  async marcarTodasLeidas(marcaId) {
    await this.repo.marcarTodasLeidas(marcaId);
    return { ok: true };
  }

  async limpiar(marcaId) {
    await this.repo.eliminarPorMarca(marcaId);
    return { ok: true };
  }
}

export const notificacionServicio = new NotificacionServicio();
