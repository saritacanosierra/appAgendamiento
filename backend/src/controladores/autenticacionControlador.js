import { AutenticacionServicio } from '../servicios/index.js';
import { respuestaExito, respuestaError } from '../utilidades/respuestaJson.js';
import { texto } from '../utilidades/sanitizador.js';
import { requerido, email, telefono, validar } from '../utilidades/validador.js';
import { registrarAuditoria } from '../utilidades/auditoria.js';

const authServicio = new AutenticacionServicio();

export async function login(req, res) {
  const identificador = texto(req.body?.correo);
  let correo = identificador;
  if (correo && !correo.includes('@')) correo = correo.replace(/\D+/g, '');
  const contrasena = req.body?.contrasena ?? '';

  const errores = validar(
    { correo, contrasena },
    {
      correo: (v) => {
        if (!identificador) return 'El campo correo es obligatorio.';
        if (!v) {
          return 'Usa tu correo o WhatsApp (10 digitos), no el nombre de la marca.';
        }
        if (String(v).includes('@')) return email(v);
        return telefono(v);
      },
      contrasena: (v) => requerido(v, 'contrasena'),
    }
  );

  if (Object.keys(errores).length > 0) {
    return respuestaError(res, 'Datos invalidos.', 422, errores);
  }

  let resultado;
  try {
    resultado = await authServicio.iniciarSesion(correo, contrasena);
  } catch (err) {
    const detalle = String(err?.message || '');
    const esBd = /connection lost|econnrefused|etimedout|protocol_connection|access denied|too many connections/i.test(detalle);
    registrarAuditoria('login_fallido', { ip: req.ip, correo, errorBd: esBd });
    if (esBd) {
      return respuestaError(
        res,
        'No hay conexion con la base de datos. Revisa DB_HOST, DB_PUERTO, DB_SSL=0 y Acceso remoto (%) en Imagina.',
        503
      );
    }
    throw err;
  }

  if (resultado.error) {
    registrarAuditoria('login_fallido', { ip: req.ip, correo });
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 401);
  }

  registrarAuditoria('login_exitoso', {
    ip: req.ip,
    usuarioId: resultado.usuario.id,
    marcaId: resultado.usuario.marcaId,
  });

  return respuestaExito(res, {
    token: resultado.token,
    expiraEn: resultado.expiraEn,
    usuario: resultado.usuario,
    marca: resultado.marca,
  }, 'Sesion iniciada');
}

export async function recuperarContrasena(req, res) {
  const correo = texto(req.body?.correo);
  const celular = texto(req.body?.celular ?? req.body?.telefono);
  const contexto = req.body?.contexto === 'plataforma' ? 'plataforma' : 'marca';
  const errores = validar(
    { correo, celular },
    {
      correo: (v) => requerido(v, 'correo') ?? email(v),
      celular: (v) => requerido(v, 'celular') ?? telefono(v),
    }
  );

  if (Object.keys(errores).length > 0) {
    return respuestaError(res, 'Datos invalidos.', 422, errores);
  }

  const resultado = await authServicio.solicitarRecuperacion(correo, celular, contexto);
  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 400);
  }

  registrarAuditoria('recuperacion_solicitada', { ip: req.ip, contexto });
  return respuestaExito(res, null, resultado.mensaje);
}

export async function restablecerContrasena(req, res) {
  const token = texto(req.body?.token);
  const contrasena = req.body?.contrasena ?? '';
  const resultado = await authServicio.restablecerContrasena(token, contrasena);

  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 400);
  }

  registrarAuditoria('contrasena_restablecida', { ip: req.ip, destino: resultado.destino });
  return respuestaExito(res, { destino: resultado.destino }, resultado.mensaje);
}

export async function logout(req, res) {
  const token = extraerToken(req);
  await authServicio.cerrarSesion(token);
  return respuestaExito(res, null, 'Sesion cerrada');
}

export async function me(req, res) {
  return respuestaExito(res, {
    usuario: req.usuario,
    marca: req.marca,
  }, 'Sesion activa');
}

export async function obtenerPerfilAdmin(req, res) {
  const resultado = await authServicio.obtenerPerfil(req.usuario.id);
  if (resultado.error) {
    return respuestaError(res, resultado.error, resultado.codigoHttp ?? 404);
  }
  return respuestaExito(res, { usuario: resultado.usuario }, 'Perfil del administrador');
}

export async function actualizarPerfilAdmin(req, res) {
  const resultado = await authServicio.actualizarPerfil(
    req.usuario.id,
    req.body ?? {},
    req.token
  );

  if (resultado.error) {
    return respuestaError(
      res,
      resultado.error,
      resultado.codigoHttp ?? 400,
      resultado.errores ?? null
    );
  }

  registrarAuditoria('perfil_admin_marca_actualizado', {
    usuarioId: req.usuario.id,
    marcaId: req.usuario.marca_id ?? req.usuario.marcaId ?? null,
    contrasenaActualizada: resultado.contrasenaActualizada,
  });

  return respuestaExito(
    res,
    {
      usuario: resultado.usuario,
      contrasenaActualizada: Boolean(resultado.contrasenaActualizada),
    },
    resultado.mensaje
  );
}

export async function rotarToken(req, res) {
  const token = extraerToken(req);
  const resultado = await authServicio.rotarToken(token);

  if (resultado.error) {
    return respuestaError(res, resultado.error, 401);
  }

  res.setHeader('X-Nuevo-Token', resultado.token);
  res.setHeader('X-Token-Expira', resultado.expiraEn);

  return respuestaExito(res, {
    token: resultado.token,
    expiraEn: resultado.expiraEn,
  }, 'Token renovado');
}

export function extraerToken(req) {
  const cabecera = req.headers.authorization ?? '';
  if (cabecera.startsWith('Bearer ')) {
    return cabecera.slice(7).trim();
  }
  return null;
}

export { authServicio };
