import { pushAdminServicio } from '../servicios/pushAdminServicio.js';
import { respuestaExito, respuestaError } from '../utilidades/respuestaJson.js';
import { texto } from '../utilidades/sanitizador.js';

export async function obtenerClavePushAdmin(req, res) {
  const resultado = pushAdminServicio.obtenerClavePublica();
  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 503);
  }
  return respuestaExito(res, resultado, 'Clave publica VAPID');
}

export async function suscribirPushAdmin(req, res) {
  const resultado = await pushAdminServicio.guardarSuscripcion(
    req.marcaId,
    req.usuario?.id ?? null,
    req.body?.suscripcion ?? req.body,
    req.get('user-agent')
  );

  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 400);
  }

  return respuestaExito(res, { ok: true }, 'Suscripcion push guardada');
}

export async function desuscribirPushAdmin(req, res) {
  const endpoint = texto(req.body?.endpoint);
  const resultado = await pushAdminServicio.eliminarSuscripcion(req.marcaId, endpoint);

  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 400);
  }

  return respuestaExito(res, { ok: true }, 'Suscripcion push eliminada');
}
