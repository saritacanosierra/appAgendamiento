import { registroMarcaServicio } from '../servicios/registroMarcaServicio.js';
import { revisarAntispamRegistro } from '../utilidades/antispamRegistro.js';
import { respuestaExito, respuestaError } from '../utilidades/respuestaJson.js';

export async function registrarMarcaPublica(req, res) {
  const cuerpo = req.body ?? {};
  const antispam = revisarAntispamRegistro(cuerpo, {
    secretoCaptcha: process.env.REGISTRO_CAPTCHA_SECRETO,
  });
  if (antispam) {
    return respuestaError(res, antispam.error, antispam.codigoHttp ?? 422);
  }

  const resultado = await registroMarcaServicio.registrar(cuerpo);
  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 400, resultado.errores);
  }
  return respuestaExito(res, resultado, 'Salon creado. Tienes 8 dias gratis.', 201);
}
