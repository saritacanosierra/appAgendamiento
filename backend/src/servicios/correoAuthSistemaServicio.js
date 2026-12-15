/**
 * Módulo 1 — Correo de autenticación GLOBAL (plataforma).
 * Solo recuperación / restablecimiento de contraseña (superadmin y dueños de marca).
 * NUNCA usa SMTP ni Resend configurados por una marca.
 */
import { emailServicio } from './emailServicio.js';

export class CorreoAuthSistemaServicio {
  constructor(deps = {}) {
    this.email = deps.email ?? emailServicio;
  }

  async estaListo() {
    if (typeof this.email.estaHabilitadoAsync === 'function') {
      return this.email.estaHabilitadoAsync();
    }
    return Boolean(this.email.estaHabilitado?.());
  }

  /**
   * Envía el enlace de recuperación exclusivamente con el buzón maestro
   * (Resend / SMTP de plataforma vía env o configuracion_plataforma).
   */
  async enviarRecuperacionContrasena({ correo, nombre, url }) {
    return this.email.enviarRecuperacionContrasena({ correo, nombre, url });
  }
}

export const correoAuthSistemaServicio = new CorreoAuthSistemaServicio();
