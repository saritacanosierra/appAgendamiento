import { logger } from './logger.js';
import { marcarRedisCaido, obtenerClienteRedis } from './clienteRedis.js';

const registrosMemoria = new Map();
const MAX_REGISTROS = 20_000;
let ultimaPoda = 0;

function podarMemoria(ahora) {
  if (registrosMemoria.size < 200) return;
  if (ahora - ultimaPoda > 60_000) {
    ultimaPoda = ahora;
    for (const [clave, datos] of registrosMemoria) {
      if (ahora > datos.vence) registrosMemoria.delete(clave);
    }
  }
  while (registrosMemoria.size >= MAX_REGISTROS) {
    registrosMemoria.delete(registrosMemoria.keys().next().value);
  }
}

function incrementarMemoria(clave, ventanaMs) {
  const ahora = Date.now();
  let datos = registrosMemoria.get(clave);

  if (!datos || ahora > datos.vence) {
    registrosMemoria.delete(clave);
    podarMemoria(ahora);
    datos = { vence: ahora + ventanaMs, conteo: 0 };
    registrosMemoria.set(clave, datos);
  }

  datos.conteo += 1;
  return datos.conteo;
}

async function incrementarRedis(cliente, clave, ventanaMs) {
  // En una sola operacion: un contador sin vencimiento bloquearia esa IP para siempre.
  const contador = await cliente.eval(
    "local n = redis.call('INCR', KEYS[1]) "
    + "if redis.call('PTTL', KEYS[1]) < 0 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end "
    + 'return n',
    { keys: [clave], arguments: [String(ventanaMs)] }
  );
  return Number(contador);
}

/** Incrementa contador por clave; usa Redis si REDIS_URL esta configurado. */
export async function incrementarContadorTasa(clave, ventanaMs) {
  const redis = await obtenerClienteRedis();
  if (redis) {
    try {
      return await incrementarRedis(redis, clave, ventanaMs);
    } catch (err) {
      logger.warn({ err, clave }, 'Fallo Redis; fallback a memoria');
      marcarRedisCaido();
    }
  }
  return incrementarMemoria(clave, ventanaMs);
}
