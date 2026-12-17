import * as Sentry from '@sentry/node';
import { entorno } from '../configuracion/entorno.js';

let iniciado = false;

export function iniciarSentry() {
  if (iniciado) return;
  const dsn = String(process.env.SENTRY_DSN || '').trim();
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: entorno.nodeEnv || process.env.NODE_ENV || 'desarrollo',
    tracesSampleRate: entorno.nodeEnv === 'produccion' ? 0.1 : 0,
  });
  iniciado = true;
}

export function capturarExcepcionSentry(err, contexto = {}) {
  if (!iniciado) return;
  Sentry.withScope((scope) => {
    Object.entries(contexto).forEach(([clave, valor]) => {
      if (valor !== undefined) scope.setExtra(clave, valor);
    });
    Sentry.captureException(err);
  });
}

export { Sentry };
