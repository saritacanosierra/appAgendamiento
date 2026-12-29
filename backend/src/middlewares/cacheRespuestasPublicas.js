import { cacheLecturasPublicas, crearCache } from '../utilidades/cacheLecturas.js';

const cacheRespuestas = crearCache({ prefijo: 'cache:resp' });

class RespuestaNoCacheable extends Error {
  constructor(codigo, cuerpo) {
    super('Respuesta no cacheable');
    this.codigo = codigo;
    this.cuerpo = cuerpo;
  }
}

/** Ejecuta el controlador sobre una respuesta aislada y captura lo que responde. */
async function capturar(controlador, req) {
  const falsa = {
    statusCode: 200,
    cuerpo: undefined,
    status(codigo) { this.statusCode = codigo; return this; },
    json(cuerpo) { this.cuerpo = cuerpo; return this; },
    setHeader() {},
  };
  await controlador(req, falsa);
  if (falsa.statusCode === 200 && falsa.cuerpo?.exito) return falsa.cuerpo;
  throw new RespuestaNoCacheable(falsa.statusCode, falsa.cuerpo);
}

/**
 * Guarda unos segundos la respuesta de una lectura publica identica para todos.
 * La clave lleva la ruta completa (con marca_id) y solo los filtros declarados.
 * Nunca usar en disponibilidad, confirmaciones ni datos de clientes.
 */
export function cachearRespuestaPublica(controlador, filtros = []) {
  return async (req, res) => {
    const consulta = filtros
      .filter((nombre) => req.query[nombre] !== undefined)
      .map((nombre) => [nombre, req.query[nombre]]);
    if (consulta.some(([, valor]) => typeof valor !== 'string' || valor.length > 60)) {
      return controlador(req, res);
    }

    const clave = JSON.stringify([req.path, consulta]);
    try {
      return res.json(await cacheRespuestas.obtener(clave, () => capturar(controlador, req)));
    } catch (err) {
      if (err instanceof RespuestaNoCacheable) return res.status(err.codigo).json(err.cuerpo);
      throw err;
    }
  };
}

/** Un cambio en el panel o la plataforma se ve de inmediato en la tienda. */
export function invalidarCacheAlEscribir(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !req.path.startsWith('/notificaciones')) {
    res.once('finish', () => {
      if (res.statusCode >= 400) return;
      cacheRespuestas.vaciar();
      cacheLecturasPublicas.vaciar();
    });
  }
  next();
}
