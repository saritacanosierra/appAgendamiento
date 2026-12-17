import * as Sentry from '@sentry/react';

let iniciado = false;

export function iniciarSentryFrontend() {
  if (iniciado || typeof window === 'undefined') return;
  const dsn = String(import.meta.env.VITE_SENTRY_DSN || '').trim();
  if (!dsn) return;

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE || 'development',
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 0,
  });
  iniciado = true;
}

export function capturarErrorFrontend(error, info = {}) {
  if (!iniciado) return;
  Sentry.withScope((scope) => {
    Object.entries(info).forEach(([clave, valor]) => {
      if (valor !== undefined) scope.setExtra(clave, valor);
    });
    Sentry.captureException(error);
  });
}
