/**
 * Módulo 2 — Notificaciones de cita POR MARCA (tenant).
 * Usa solo el SMTP guardado en configuracion_json.correo_smtp de esa marca.
 * NUNCA cae al correo de plataforma (recuperación de contraseña).
 */
import { avisosConfirmacionServicio } from './avisosConfirmacionServicio.js';
import { correoMarcaServicio } from './correoMarcaServicio.js';
import { emailServicio } from './emailServicio.js';

export class CorreoNotificacionMarcaServicio {
  constructor(deps = {}) {
    this.avisos = deps.avisos ?? avisosConfirmacionServicio;
    this.correoMarca = deps.correoMarca ?? correoMarcaServicio;
    this.email = deps.email ?? emailServicio;
  }

  async obtenerEstadoAdmin(marcaId) {
    return this.correoMarca.obtenerEstadoAdmin(marcaId);
  }

  async guardarConfigAdmin(marcaId, datos) {
    return this.correoMarca.guardarConfigAdmin(marcaId, datos);
  }

  async enviarTrasReserva({ marcaId, confirmacion, urlConfirmacion }) {
    return this.avisos.enviarTrasReserva({ marcaId, confirmacion, urlConfirmacion });
  }

  async probarEnvio(marcaId, correoDestino) {
    const cred = await this.correoMarca.obtenerCredencialesEnvio(marcaId);
    if (!cred.listo) {
      return { error: true, motivo: 'smtp_no_configurado' };
    }
    return this.email.enviarConSmtpMarca({
      para: correoDestino,
      asunto: 'Prueba de correo — confirmaciones de cita',
      texto: 'Si recibes este mensaje, el SMTP de tu marca funciona. No afecta la recuperacion de contrasena de la plataforma.',
      html: '<p>Si recibes este mensaje, el SMTP de tu marca funciona.</p><p>No afecta la recuperacion de contrasena de la plataforma.</p>',
      smtp: cred.smtp,
    });
  }
}

export const correoNotificacionMarcaServicio = new CorreoNotificacionMarcaServicio();
