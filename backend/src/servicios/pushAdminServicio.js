import { ESPERA_SERVICIO_EXTERNO_MS } from '../utilidades/controlCarga.js';
import { createRequire } from 'module';
import { PushSuscripcionRepositorio } from '../repositorios/pushSuscripcionRepositorio.js';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

function leerConfigVapid() {
  const publica = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  const privada = String(process.env.VAPID_PRIVATE_KEY || '').trim();
  const asunto = String(process.env.VAPID_SUBJECT || '').trim()
    || 'mailto:soporte@ritualnails.store';

  if (!publica || !privada) {
    return { listo: false, motivo: 'vapid_no_configurado' };
  }

  return { listo: true, publica, privada, asunto };
}

export class PushAdminServicio {
  constructor(repo = new PushSuscripcionRepositorio()) {
    this.repo = repo;
    this._vapidListo = false;
  }

  asegurarVapid() {
    if (this._vapidListo) return leerConfigVapid();
    const config = leerConfigVapid();
    if (config.listo) {
      webpush.setVapidDetails(config.asunto, config.publica, config.privada);
      this._vapidListo = true;
    }
    return config;
  }

  obtenerClavePublica() {
    const config = this.asegurarVapid();
    if (!config.listo) {
      return { error: 'Las notificaciones push no estan configuradas.', codigoHttp: 503 };
    }
    return { clavePublica: config.publica };
  }

  async guardarSuscripcion(marcaId, usuarioId, suscripcion, userAgent) {
    const config = this.asegurarVapid();
    if (!config.listo) {
      return { error: 'Las notificaciones push no estan configuradas.', codigoHttp: 503 };
    }

    const endpoint = String(suscripcion?.endpoint || '').trim();
    const p256dh = String(suscripcion?.keys?.p256dh || '').trim();
    const auth = String(suscripcion?.keys?.auth || '').trim();

    if (!endpoint || !p256dh || !auth) {
      return { error: 'Suscripcion push incompleta.', codigoHttp: 422 };
    }

    await this.repo.upsert({
      marcaId,
      usuarioId,
      endpoint,
      p256dh,
      auth,
      userAgent,
    });

    return { ok: true };
  }

  async eliminarSuscripcion(marcaId, endpoint) {
    const valor = String(endpoint || '').trim();
    if (!valor) return { error: 'Endpoint requerido.', codigoHttp: 422 };
    await this.repo.eliminarPorMarcaYEndpoint(marcaId, valor);
    return { ok: true };
  }

  async enviarAMarca(marcaId, { titulo, cuerpo, url = '/admin/agenda', etiqueta = null } = {}) {
    const config = this.asegurarVapid();
    if (!config.listo) {
      return { omitido: true, motivo: 'vapid_no_configurado' };
    }

    const filas = await this.repo.listarPorMarca(marcaId);
    if (!filas.length) {
      return { omitido: true, motivo: 'sin_suscripciones' };
    }

    const payload = JSON.stringify({
      titulo: titulo || 'Nueva cita',
      cuerpo: cuerpo || 'Tienes una cita nueva por revisar.',
      url,
      etiqueta,
    });

    let enviados = 0;
    let fallidos = 0;

    await Promise.all(filas.map(async (fila) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: fila.endpoint,
            keys: { p256dh: fila.p256dh, auth: fila.auth },
          },
          payload,
          {
            TTL: 60 * 60,
            timeout: ESPERA_SERVICIO_EXTERNO_MS,
            urgency: 'high',
            topic: etiqueta ? String(etiqueta).slice(0, 32) : undefined,
          }
        );
        enviados += 1;
      } catch (err) {
        fallidos += 1;
        const codigo = Number(err?.statusCode || 0);
        if (codigo === 404 || codigo === 410) {
          await this.repo.eliminarPorEndpoint(fila.endpoint);
        }
      }
    }));

    return { enviado: enviados > 0, enviados, fallidos };
  }
}

export const pushAdminServicio = new PushAdminServicio();
