import { correoMarcaServicio } from './correoMarcaServicio.js';
import { emailServicio } from './emailServicio.js';
import { whatsappMarcaServicio } from './whatsappMarcaServicio.js';
import { whatsappServicio } from './whatsappServicio.js';
import { motivoAvisoLegible } from '../utilidades/plantillaNotificacion.js';

export function normalizarResultadoAviso(canal, resultado) {
  if (!resultado) {
    return { canal, estado: 'error', motivo: 'No se pudo enviar el aviso.', motivoCodigo: 'error' };
  }
  if (resultado.enviado) {
    return { canal, estado: 'enviado', motivo: null, motivoCodigo: null };
  }
  if (resultado.error) {
    const codigo = resultado.motivo || 'error';
    return {
      canal,
      estado: 'error',
      motivo: motivoAvisoLegible(codigo),
      motivoCodigo: codigo,
    };
  }
  const codigo = resultado.motivo || 'error';
  return {
    canal,
    estado: 'omitido',
    motivo: motivoAvisoLegible(codigo),
    motivoCodigo: codigo,
  };
}

export class AvisosConfirmacionServicio {
  constructor(deps = {}) {
    this.correoMarca = deps.correoMarca ?? correoMarcaServicio;
    this.whatsappMarca = deps.whatsappMarca ?? whatsappMarcaServicio;
    this.whatsapp = deps.whatsapp ?? whatsappServicio;
    this.email = deps.email ?? emailServicio;
    this.registrarFallo = deps.registrarFallo ?? null;
  }

  async enviarCorreoCancelacionAbono({ marcaId, confirmacion }) {
    const canales = await this.correoMarca.leerCanales(marcaId);

    let resultadoCorreo = await this.email.enviarCancelacionAbonoPlataforma({ confirmacion });

    if ((resultadoCorreo?.omitido || resultadoCorreo?.error) && canales.correo) {
      const credenciales = await this.correoMarca.obtenerCredencialesEnvio(marcaId);
      if (credenciales.listo) {
        resultadoCorreo = await this.email.enviarCancelacionAbonoMarca({
          confirmacion,
          smtp: credenciales.smtp,
        });
      }
    }

    if (resultadoCorreo?.enviado || confirmacion?.cita?.cliente?.correo || canales.correo) {
      return normalizarResultadoAviso('correo', resultadoCorreo);
    }
    return null;
  }

  async enviarCorreoConfirmacion({ marcaId, confirmacion, urlConfirmacion, urlConfirmar }) {
    const canales = await this.correoMarca.leerCanales(marcaId);
    const frontendUrl = (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
    const slug = confirmacion?.cita?.marca?.slug ?? '';
    const codigo = confirmacion?.cita?.codigo ?? '';
    const urlDetalle = urlConfirmacion
      || (slug && codigo ? `${frontendUrl}/m/${slug}/confirmacion/${codigo}` : '');
    const enlaceConfirmar = urlConfirmar
      || (slug && codigo ? `${frontendUrl}/m/${slug}/confirmar/${codigo}` : urlDetalle);

    let resultadoCorreo = await this.email.enviarConfirmacionReservaPlataforma({
      confirmacion,
      urlConfirmar: enlaceConfirmar,
      urlDetalle,
    });

    if ((resultadoCorreo?.omitido || resultadoCorreo?.error) && canales.correo) {
      const credenciales = await this.correoMarca.obtenerCredencialesEnvio(marcaId);
      if (credenciales.listo) {
        resultadoCorreo = await this.email.enviarConfirmacionReservaMarca({
          confirmacion,
          urlConfirmacion: urlDetalle,
          urlConfirmar: enlaceConfirmar,
          smtp: credenciales.smtp,
        });
      }
    }

    if (resultadoCorreo?.enviado || confirmacion?.cita?.cliente?.correo || canales.correo) {
      return normalizarResultadoAviso('correo', resultadoCorreo);
    }
    return null;
  }

  async enviarTrasReserva({ marcaId, confirmacion, urlConfirmacion, urlConfirmar }) {
    const canales = await this.correoMarca.leerCanales(marcaId);
    const resultados = [];
    const marca = confirmacion?.cita?.marca ?? {};

    if (canales.whatsapp) {
      try {
        const credenciales = await this.whatsappMarca.obtenerCredenciales(marcaId);
        if (!credenciales.configurado) {
          resultados.push(normalizarResultadoAviso('whatsapp', {
            omitido: true,
            motivo: 'whatsapp_marca_no_configurado',
          }));
        } else {
          const resultado = await this.whatsapp.enviarConfirmacionReserva({
            confirmacion,
            urlConfirmacion,
            credenciales,
          });
          resultados.push(normalizarResultadoAviso('whatsapp', resultado));
        }
      } catch (err) {
        resultados.push(normalizarResultadoAviso('whatsapp', {
          error: true,
          motivo: err?.message || 'error',
        }));
      }
    }

    try {
      const resultadoCorreo = await this.enviarCorreoConfirmacion({
        marcaId,
        confirmacion,
        urlConfirmacion,
        urlConfirmar,
      });
      if (resultadoCorreo) resultados.push(resultadoCorreo);
    } catch (err) {
      resultados.push(normalizarResultadoAviso('correo', {
        error: true,
        motivo: err?.message || 'error',
      }));
    }

    const fallos = resultados.filter((item) => item.estado === 'error' || item.estado === 'omitido');
    const contactarDirecto = fallos.length > 0 && (
      canales.whatsapp
      || canales.correo
      || resultados.some((item) => item.canal === 'correo')
    );

    if (fallos.length > 0) {
      try {
        if (this.registrarFallo) {
          await this.registrarFallo({
            marcaId,
            confirmacion,
            fallos,
          });
        } else {
          const { notificacionServicio } = await import('./notificacionServicio.js');
          const detalle = fallos.map((f) => `${f.canal}: ${f.motivo}`).join(' · ');
          await notificacionServicio.registrar({
            marcaId,
            tipo: 'aviso_confirmacion_fallido',
            titulo: 'No se pudo avisar a la clienta',
            mensaje: `La cita sigue activa. ${detalle}. Indicale comunicarse directamente.`,
            referenciaTipo: 'cita',
            referenciaId: confirmacion?.cita?.id ?? null,
          });
        }
      } catch {
        // La notificacion interna no debe tumbar la reserva.
      }
    }

    return {
      canales,
      resultados,
      contactarDirecto,
      contacto: contactarDirecto
        ? {
          whatsapp: marca.whatsapp ?? null,
          telefono: marca.telefono ?? null,
          nombreComercial: marca.nombreComercial ?? null,
          mensaje: 'Tu cita sigue activa. Comunícate directamente con la marca para confirmar los detalles.',
        }
        : null,
    };
  }
}

export const avisosConfirmacionServicio = new AvisosConfirmacionServicio();
