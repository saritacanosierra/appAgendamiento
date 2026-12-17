// @ts-check
/** Respuestas JSON uniformes para toda la API. */

/**
 * @param {import('express').Response} res
 * @param {unknown} [datos]
 * @param {string} [mensaje]
 * @param {number} [codigoHttp]
 */
export function respuestaExito(res, datos = null, mensaje = 'Operacion exitosa', codigoHttp = 200) {
  return res.status(codigoHttp).json({
    exito: true,
    mensaje,
    datos,
  });
}

/**
 * @param {import('express').Response} res
 * @param {string} mensaje
 * @param {number} [codigoHttp]
 * @param {Record<string, string> | string[] | null} [errores]
 */
export function respuestaError(res, mensaje, codigoHttp = 400, errores = null) {
  return res.status(codigoHttp).json({
    exito: false,
    mensaje,
    errores,
  });
}
