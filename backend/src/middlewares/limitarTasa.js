import { isIPv6 } from 'net';
import { respuestaError } from '../utilidades/respuestaJson.js';
import { incrementarContadorTasa } from '../utilidades/contadorLimitadorTasa.js';

function cabecera(req, nombre) {
  const valor = req.headers[nombre];
  return typeof valor === 'string' ? valor.trim() : '';
}

/** Una conexion IPv6 controla todo su bloque /64: se cuenta como una sola. */
function agruparIp(ip) {
  if (!isIPv6(ip) || ip.includes('.')) return ip.slice(0, 64);
  const [izquierda, derecha] = ip.toLowerCase().split('::');
  const a = izquierda ? izquierda.split(':') : [];
  const b = derecha ? derecha.split(':') : [];
  const grupos = derecha === undefined ? a : [...a, ...Array(8 - a.length - b.length).fill('0'), ...b];
  return `${grupos.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(':')}::/64`;
}

export function obtenerIp(req) {
  // En Render, Cloudflare escribe la IP real y el cliente no puede falsearla.
  const deCloudflare = process.env.RENDER ? cabecera(req, 'cf-connecting-ip') : '';
  const ip = deCloudflare
    || cabecera(req, 'x-forwarded-for').split(',')[0]?.trim()
    || req.ip
    || 'desconocida';
  return agruparIp(ip);
}

/**
 * Limitador por IP. Memoria en una instancia; Redis si REDIS_URL esta definido.
 * Con `grupo` varias rutas comparten un mismo contador.
 */
export function limitarTasa({
  ventanaMs = 60_000,
  max = 60,
  mensaje = 'Demasiadas solicitudes. Intenta mas tarde.',
  grupo = null,
} = {}) {
  return async (req, res, next) => {
    if (!(max > 0)) return next();
    try {
      const alcance = grupo ?? req.route?.path ?? req.path;
      const clave = `rl:${alcance}:${obtenerIp(req)}`;
      const conteo = await incrementarContadorTasa(clave, ventanaMs);

      if (!grupo) {
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - conteo)));
      }

      if (conteo > max) {
        res.setHeader('Retry-After', String(Math.min(60, Math.ceil(ventanaMs / 1000))));
        return respuestaError(res, mensaje, 429);
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

// Amplio a proposito: muchas personas con datos moviles comparten la misma IP.
export const limitarGeneral = limitarTasa({
  grupo: 'general',
  ventanaMs: 60_000,
  max: Number(process.env.RATE_LIMIT_GENERAL ?? 600),
  mensaje: 'Demasiadas solicitudes desde esta conexion. Espera un minuto e intenta de nuevo.',
});

export const limitarDisponibilidad = limitarTasa({
  grupo: 'disponibilidad',
  ventanaMs: 60_000,
  max: Number(process.env.RATE_LIMIT_DISPONIBILIDAD ?? 180),
  mensaje: 'Consultaste muchos horarios seguidos. Espera un minuto e intenta de nuevo.',
});

export const limitarRecuperacion = limitarTasa({
  ventanaMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_RECUPERACION ?? 5),
  mensaje: 'Pediste recuperar la contrasena varias veces. Espera 15 minutos.',
});

export const limitarRestablecimiento = limitarTasa({
  ventanaMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_RESTABLECER ?? 10),
  mensaje: 'Demasiados intentos de cambiar la contrasena. Espera 15 minutos.',
});

/**
 * Tope de peticiones atendidas a la vez en este proceso.
 * Si se llena, responde 503 de inmediato en vez de acumular trabajo.
 */
export function limitarConcurrencia({
  max = Number(process.env.MAX_PETICIONES_SIMULTANEAS ?? 150),
  retencionMaxMs = 60_000,
} = {}) {
  let activas = 0;
  return (req, res, next) => {
    if (!(max > 0) || req.path === '/estado') return next();
    if (activas >= max) {
      res.setHeader('Retry-After', '5');
      return respuestaError(res, 'Hay muchas personas usando la agenda. Intenta de nuevo en un momento.', 503);
    }

    activas += 1;
    let liberada = false;
    const liberar = () => {
      if (liberada) return;
      liberada = true;
      activas -= 1;
      clearTimeout(temporizador);
    };
    const temporizador = setTimeout(liberar, retencionMaxMs);
    temporizador.unref?.();
    res.once('finish', liberar);
    res.once('close', liberar);
    return next();
  };
}

export const limitarRegistro = limitarTasa({
  ventanaMs: 60 * 60 * 1000,
  max: 5,
  mensaje: 'Demasiados registros desde esta conexion. Intenta mas tarde.',
});

export const limitarLogin = limitarTasa({
  ventanaMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_LOGIN ?? 10),
  mensaje: 'Demasiados intentos de inicio de sesion. Espera 15 minutos.',
});

export const limitarReservas = limitarTasa({
  ventanaMs: 60 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_RESERVAS ?? 20),
  mensaje: 'Has superado el limite de reservas por hora. Intenta mas tarde.',
});

export const limitarConsultasReservas = limitarTasa({
  ventanaMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_CONSULTAS ?? 30),
  mensaje: 'Demasiadas consultas. Espera unos minutos e intenta de nuevo.',
});
