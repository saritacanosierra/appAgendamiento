// @ts-check
import { authServicio, extraerToken } from '../controladores/autenticacionControlador.js';
import { MarcaRepositorio, UsuarioRepositorio } from '../repositorios/index.js';
import { mapearMarcaPublica } from '../servicios/marcaServicio.js';
import { planSePuedePagar, verificarMarcaOperativa } from '../utilidades/marcaOperativa.js';
import { mapearEstadoSuscripcion } from '../utilidades/suscripcionMarca.js';
import { respuestaError } from '../utilidades/respuestaJson.js';
import { entorno } from '../configuracion/entorno.js';

/** @typedef {import('../tipos/dominio.js').UsuarioSesion} UsuarioSesion */
/** @typedef {import('../tipos/dominio.js').RolUsuario} RolUsuario */

const marcaRepo = new MarcaRepositorio();
const usuarioRepo = new UsuarioRepositorio();

/** @type {ReadonlySet<RolUsuario>} */
const ROLES_MARCA = new Set(/** @type {RolUsuario[]} */ (['admin', 'staff']));

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export async function autenticacionMiddleware(req, res, next) {
  try {
    const token = extraerToken(req);
    const sesion = await authServicio.validarToken(token);

    if (!sesion) {
      return respuestaError(res, 'Autenticacion requerida o sesion expirada.', 401);
    }

    const usuarioDb = await usuarioRepo.buscarPorId(sesion.usuarioId);
    if (!usuarioDb?.activo) {
      return respuestaError(res, 'Autenticacion requerida o sesion expirada.', 401);
    }

    if (usuarioDb.rol === 'superadmin') {
      if (!entorno.plataformaHabilitada) {
        const esLogout = req.originalUrl?.includes('/auth/logout');
        if (!esLogout) {
          return respuestaError(res, 'Autenticacion requerida o sesion expirada.', 401);
        }
      }

      req.usuario = {
        id: usuarioDb.id,
        marcaId: null,
        nombre: usuarioDb.nombre,
        correo: usuarioDb.correo,
        rol: usuarioDb.rol,
      };
      req.marcaId = null;
      req.marca = null;
      req.token = token;

      const esRotacionExplicita = req.originalUrl?.includes('/auth/rotar');
      if (!esRotacionExplicita) {
        const rotacion = await authServicio.rotarTokenSiNecesario(token);
        if (rotacion?.token) {
          res.setHeader('X-Nuevo-Token', String(rotacion.token));
          if (rotacion.expiraEn != null) {
            res.setHeader('X-Token-Expira', String(rotacion.expiraEn));
          }
          req.token = rotacion.token;
        }
      }

      return next();
    }

    const rolMarca = /** @type {RolUsuario} */ (usuarioDb.rol);
    if (!ROLES_MARCA.has(rolMarca)) {
      return respuestaError(res, 'Acceso denegado.', 403);
    }

    if (Number(usuarioDb.marca_id) !== Number(sesion.marcaId)) {
      return respuestaError(res, 'Autenticacion requerida o sesion expirada.', 401);
    }

    req.usuario = {
      id: usuarioDb.id,
      marcaId: usuarioDb.marca_id,
      nombre: usuarioDb.nombre,
      correo: usuarioDb.correo,
      rol: rolMarca,
    };
    req.marcaId = usuarioDb.marca_id;

    const marcaFila = await marcaRepo.buscarPorIdCompleto(usuarioDb.marca_id);
    const operativa = verificarMarcaOperativa(marcaFila);
    const url = req.originalUrl ?? '';
    const rutaDePago = url.includes('/admin/suscripcion')
      || url.includes('/auth/logout')
      || url.includes('/auth/me');
    if (!operativa.ok && !(planSePuedePagar(marcaFila, operativa) && rutaDePago) && !url.includes('/auth/logout')) {
      return respuestaError(
        res,
        String(operativa.error || 'Marca no operativa.'),
        Number(operativa.codigoHttp) || 403
      );
    }

    req.marca = {
      ...mapearMarcaPublica(marcaFila),
      plan: mapearEstadoSuscripcion(marcaFila),
    };
    req.token = token;

    const esRotacionExplicita = req.originalUrl?.includes('/auth/rotar');
    if (!esRotacionExplicita) {
      const rotacion = await authServicio.rotarTokenSiNecesario(token);
      if (rotacion?.token) {
        res.setHeader('X-Nuevo-Token', String(rotacion.token));
        if (rotacion.expiraEn != null) {
          res.setHeader('X-Token-Expira', String(rotacion.expiraEn));
        }
        req.token = rotacion.token;
      }
    }

    next();
  } catch (err) {
    next(err);
  }
}

/**
 * @param {import('express').Request} req
 * @returns {number}
 */
export function obtenerMarcaIdAutenticada(req) {
  return req.marcaId ?? 0;
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {number} marcaId
 * @returns {boolean}
 */
export function verificarAccesoMarca(req, res, marcaId) {
  const marcaAutenticada = obtenerMarcaIdAutenticada(req);
  if (marcaAutenticada === 0 || marcaAutenticada !== marcaId) {
    respuestaError(res, 'Acceso denegado.', 403);
    return false;
  }
  return true;
}
