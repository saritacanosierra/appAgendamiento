import { entorno } from '../configuracion/entorno.js';
import { respuestaError } from '../utilidades/respuestaJson.js';
import { logger } from '../utilidades/logger.js';
import { capturarExcepcionSentry } from '../utilidades/sentry.js';

export function manejoErrores(err, req, res, _next) {
  const log = req.log ?? logger;
  log.error({
    err,
    metodo: req.method,
    ruta: req.originalUrl,
    marcaId: req.marcaId ?? null,
  }, err.message ?? 'Error interno');

  const codigo = err.codigoHttp ?? 500;
  const saturada = /queue limit/i.test(err.message ?? '')
    || [
      'ER_CON_COUNT_ERROR',
      'ER_TOO_MANY_USER_CONNECTIONS',
      'ER_USER_LIMIT_REACHED',
      'ER_LOCK_WAIT_TIMEOUT',
      'ER_LOCK_DEADLOCK',
    ].includes(err.code);
  if (codigo >= 500 && !saturada) {
    capturarExcepcionSentry(err, {
      metodo: req.method,
      ruta: req.originalUrl,
      marcaId: req.marcaId ?? null,
      requestId: req.idPeticion ?? req.headers?.['x-request-id'] ?? null,
    });
  }

  const colaLlena = saturada;
  if (colaLlena && !res.headersSent) res.setHeader('Retry-After', '5');
  const mensaje = colaLlena
    ? 'Hay muchas personas usando la agenda. Intenta de nuevo en un momento.'
    : entorno.depuracion
      ? err.message ?? 'Error interno del servidor.'
      : 'Error interno del servidor.';

  respuestaError(res, mensaje, err.codigoHttp ?? (colaLlena ? 503 : 500));
}

export function rutaNoEncontrada(req, res) {
  respuestaError(res, 'Ruta no encontrada.', 404);
}

/** Evita que un error async tumbe todo el proceso de Node. */
export function capturarAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function esHandlerExpress(valor) {
  return typeof valor === 'function';
}

/**
 * Envuelve todos los handlers registrados en el router para capturar rechazos async.
 */
export function parchearRouterAsync(router) {
  for (const metodo of ['get', 'post', 'put', 'delete', 'patch', 'use']) {
    const original = router[metodo].bind(router);
    router[metodo] = (...args) => {
      const envueltos = args.map((arg) => (esHandlerExpress(arg) ? capturarAsync(arg) : arg));
      return original(...envueltos);
    };
  }
  return router;
}
