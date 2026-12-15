import { useEffect, useState } from 'react';
import {
  BotonPrincipal,
  CampoContrasena,
  CampoFormulario,
  InputTexto,
  MensajeError,
} from '../../../compartido/componentes';
import {
  actualizarPerfilAdminMarca,
  obtenerPerfilAdminMarca,
} from '../../../modulos/configuracion_marca/servicios/configuracionServicio';
import AcordeonSeccion from './AcordeonSeccion';

const VACIO = {
  nombre: '',
  correo: '',
  contrasenaActual: '',
  contrasenaNueva: '',
  contrasenaNueva2: '',
};

export default function SeccionCuentaAdmin({
  abierta,
  onAbrir,
  onGuardado,
  onMensaje,
}) {
  const [formulario, setFormulario] = useState(VACIO);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [erroresCampo, setErroresCampo] = useState({});

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const datos = await obtenerPerfilAdminMarca();
      setFormulario({
        ...VACIO,
        nombre: datos.usuario?.nombre ?? '',
        correo: datos.usuario?.correo ?? '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  function cambiar(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  }

  async function guardar(evento) {
    evento.preventDefault();
    setGuardando(true);
    setError(null);
    setErroresCampo({});

    const cambiaClave = Boolean(
      formulario.contrasenaNueva.trim() || formulario.contrasenaActual.trim()
    );
    if (cambiaClave && formulario.contrasenaNueva !== formulario.contrasenaNueva2) {
      setErroresCampo({ contrasena_nueva: 'Las contraseñas no coinciden.' });
      setGuardando(false);
      return;
    }

    try {
      const payload = {
        nombre: formulario.nombre.trim(),
        correo: formulario.correo.trim().toLowerCase(),
      };
      if (cambiaClave) {
        payload.contrasena_actual = formulario.contrasenaActual;
        payload.contrasena_nueva = formulario.contrasenaNueva;
      }

      const datos = await actualizarPerfilAdminMarca(payload);
      setFormulario({
        ...VACIO,
        nombre: datos.usuario?.nombre ?? '',
        correo: datos.usuario?.correo ?? '',
      });
      if (onGuardado) await onGuardado();
      if (onMensaje) {
        onMensaje({
          titulo: 'Listo',
          mensaje: datos.contrasenaActualizada
            ? 'Cuenta y contraseña guardadas.'
            : 'Cuenta guardada.',
          variante: 'exito',
        });
      }
    } catch (err) {
      setError(err.message);
      if (err.datos?.errores) setErroresCampo(err.datos.errores);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <AcordeonSeccion
      id="cuenta-admin"
      titulo="Mi cuenta"
      resumen="Nombre · correo · clave"
      abierta={abierta}
      onAbrir={onAbrir}
    >
      {cargando ? (
        <p className="configuracion-marca__hint">Cargando…</p>
      ) : (
        <form className="configuracion-marca__cuenta" onSubmit={guardar}>
          {error && <MensajeError mensaje={error} />}

          <CampoFormulario
            etiqueta="Nombre"
            id="cuenta-nombre"
            requerido
            error={erroresCampo.nombre}
          >
            <InputTexto
              id="cuenta-nombre"
              capitalizar="palabras"
              value={formulario.nombre}
              onChange={(e) => cambiar('nombre', e.target.value)}
              required
            />
          </CampoFormulario>

          <CampoFormulario
            etiqueta="Correo (para entrar)"
            id="cuenta-correo"
            requerido
            error={erroresCampo.correo}
          >
            <input
              id="cuenta-correo"
              type="email"
              autoComplete="email"
              value={formulario.correo}
              onChange={(e) => cambiar('correo', e.target.value)}
              placeholder="tu@correo.com"
              required
            />
          </CampoFormulario>

          <div className="configuracion-marca__bloque-clave">
            <h3 className="configuracion-marca__subtitulo">Nueva contraseña</h3>
            <p className="configuracion-marca__hint">Solo si quieres cambiarla.</p>

            <CampoFormulario
              etiqueta="Actual"
              id="cuenta-clave-actual"
              error={erroresCampo.contrasena_actual}
            >
              <CampoContrasena
                id="cuenta-clave-actual"
                value={formulario.contrasenaActual}
                onChange={(e) => cambiar('contrasenaActual', e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </CampoFormulario>

            <CampoFormulario
              etiqueta="Nueva (mín. 8)"
              id="cuenta-clave-nueva"
              error={erroresCampo.contrasena_nueva}
            >
              <CampoContrasena
                id="cuenta-clave-nueva"
                value={formulario.contrasenaNueva}
                onChange={(e) => cambiar('contrasenaNueva', e.target.value)}
                autoComplete="new-password"
                minLength={8}
                placeholder="••••••••"
              />
            </CampoFormulario>

            <CampoFormulario
              etiqueta="Repetir nueva"
              id="cuenta-clave-nueva-2"
            >
              <CampoContrasena
                id="cuenta-clave-nueva-2"
                value={formulario.contrasenaNueva2}
                onChange={(e) => cambiar('contrasenaNueva2', e.target.value)}
                autoComplete="new-password"
                placeholder="••••••••"
              />
            </CampoFormulario>
          </div>

          <BotonPrincipal tipo="submit" anchoCompleto deshabilitado={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </BotonPrincipal>
        </form>
      )}
    </AcordeonSeccion>
  );
}
