import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarca } from '../../../aplicacion/proveedores/ProveedorMarca';
import {
  BotonPrincipal,
  CampoFormulario,
  Cargando,
  EncabezadoMarca,
  MensajeError,
} from '../../../compartido/componentes';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import ResumenPerfilCliente from '../../../componentes/publico/mi_cita/ResumenPerfilCliente';
import SeccionFavoritos from '../../../componentes/publico/mi_cita/SeccionFavoritos';
import TarjetaCitaCliente from '../../../componentes/publico/mi_cita/TarjetaCitaCliente';
import {
  actualizarCelular,
  consultarCitas,
} from '../../../modulos/reservas/servicios/reservasServicio';
import {
  guardarCredencialesMiCita,
  leerCredencialesMiCita,
  limpiarCredencialesMiCita,
} from '../../../modulos/reservas/utilidades/credencialesMiCita';
import '../../../estilos/publico/mi_cita/mi_cita.css';

export default function ConsultarCitaVista() {
  const { marca } = useMarca();
  const [telefono, setTelefono] = useState('');
  const [resultado, setResultado] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState(null);
  const [mostrarBusqueda, setMostrarBusqueda] = useState(true);
  const sesionRestauradaRef = useRef(false);

  const credenciales = useMemo(
    () => ({
      telefono: telefono.replace(/\D+/g, ''),
    }),
    [telefono]
  );

  useEffect(() => {
    sesionRestauradaRef.current = false;
  }, [marca?.id]);

  useEffect(() => {
    if (!marca?.id || sesionRestauradaRef.current) return;

    const guardadas = leerCredencialesMiCita(marca.id);
    if (!guardadas) return;

    sesionRestauradaRef.current = true;
    setTelefono(guardadas.telefono);
    setBuscando(true);
    setError(null);

    consultarCitas(marca.id, {
      telefono: guardadas.telefono.replace(/\D+/g, ''),
    })
      .then((datos) => {
        setResultado(datos);
        setMostrarBusqueda(false);
      })
      .catch((err) => {
        setError(err.message);
        setMostrarBusqueda(true);
      })
      .finally(() => setBuscando(false));
  }, [marca?.id]);

  async function buscar(e) {
    e.preventDefault();
    if (!marca?.id) return;
    const telNuevo = credenciales.telefono;
    const telActual = String(resultado?.cliente?.telefono ?? '').replace(/\D+/g, '');
    const cambiaCelular = Boolean(telActual) && telActual !== telNuevo;

    setBuscando(true);
    setError(null);
    if (!cambiaCelular) setResultado(null);
    try {
      const datos = cambiaCelular
        ? await actualizarCelular(marca.id, telActual, telNuevo)
        : await consultarCitas(marca.id, credenciales);
      guardarCredencialesMiCita(marca.id, { telefono: telNuevo });
      setResultado(datos);
      setMostrarBusqueda(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBuscando(false);
    }
  }

  async function recargar() {
    if (!marca?.id || !telefono) return;
    try {
      const datos = await consultarCitas(marca.id, credenciales);
      setResultado(datos);
    } catch (err) {
      setError(err.message);
    }
  }

  function actualizarPerfil(perfil) {
    setResultado((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        cliente: {
          ...prev.cliente,
          puntos: perfil.puntos,
          totalFavoritos: perfil.totalFavoritos,
          serviciosCompletados: perfil.serviciosCompletados,
        },
        favoritos: perfil.favoritos,
      };
    });
  }

  function cerrarSesion() {
    if (marca?.id) limpiarCredencialesMiCita(marca.id);
    sesionRestauradaRef.current = false;
    setTelefono('');
    setResultado(null);
    setMostrarBusqueda(true);
    setError(null);
  }

  return (
    <div className="mi-cita">
      <EncabezadoMarca marca={marca} compacto />

      <h1 className="mi-cita__titulo">Mi cita</h1>
      <p className="mi-cita__intro">
        {resultado
          ? 'Consulta tus citas, puntos y favoritos.'
          : 'Busca tu reserva con el celular que usaste al agendar.'}
      </p>

      {resultado && !mostrarBusqueda && (
        <button type="button" className="mi-cita__cambiar-datos" onClick={() => setMostrarBusqueda(true)}>
          Cambiar celular
        </button>
      )}

      {(mostrarBusqueda || !resultado) && (
        <form className="mi-cita__busqueda tarjeta-app" onSubmit={buscar}>
          <CampoFormulario etiqueta="Celular" id="mi-cita-tel" requerido>
            <input
              id="mi-cita-tel"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="10 digitos"
              required
            />
          </CampoFormulario>
          <BotonPrincipal tipo="submit" anchoCompleto deshabilitado={buscando}>
            {buscando ? 'Buscando...' : resultado ? 'Actualizar datos' : 'Buscar mi cita'}
          </BotonPrincipal>
        </form>
      )}

      {error && (
        <MensajeError
          suave
          titulo="No se pudo guardar"
          mensaje={error}
        />
      )}
      {buscando && <Cargando mensaje="Buscando..." />}

      {resultado && !buscando && (
        <>
          <ResumenPerfilCliente cliente={resultado.cliente} />

          <SeccionFavoritos
            favoritos={resultado.favoritos ?? []}
            credenciales={credenciales}
            marcaId={marca.id}
            slugMarca={marca.slug}
            onActualizarPerfil={actualizarPerfil}
          />

          <section className="mi-cita__resultados">
            <h3 className="mi-cita__seccion-titulo">Mis citas activas</h3>
            {resultado.citas.length === 0 ? (
              <p className="mi-cita__vacio">No tienes citas activas en este momento.</p>
            ) : (
              <>
                <p className="mi-cita__resumen">
                  {resultado.citas.length === 1 ? '1 cita activa' : `${resultado.citas.length} citas activas`}.
                  Puedes cancelar hasta la hora del servicio.
                  {resultado.antelacionReagendarHoras
                    ? ` Reagendar requiere al menos ${resultado.antelacionReagendarHoras} horas de anticipacion.`
                    : ''}
                </p>
                {resultado.citas.map((cita) => (
                  <TarjetaCitaCliente
                    key={cita.codigo}
                    cita={cita}
                    marcaId={marca.id}
                    telefono={credenciales.telefono}
                    whatsappMarca={marca.whatsapp}
                    codigoPais={marca.codigoPais}
                    zonaHoraria={marca.zonaHoraria}
                    nombreMarca={marca.nombreComercial}
                    onActualizar={recargar}
                  />
                ))}
              </>
            )}
          </section>

          <button type="button" className="mi-cita__cerrar-sesion" onClick={cerrarSesion}>
            Salir de mi cuenta
          </button>
        </>
      )}

      <p className="mi-cita__enlace-reservar">
        ¿Nueva cita? <Link to={RUTAS_PUBLICAS.reservar(marca?.slug)}>Reservar ahora</Link>
      </p>
      {marca?.slug && (
        <p className="mi-cita__enlace-reservar">
          <Link to={`${RUTAS_PUBLICAS.usoDatos}?volver=${encodeURIComponent(RUTAS_PUBLICAS.miCita(marca.slug))}`}>
            Uso de tus datos
          </Link>
        </p>
      )}
    </div>
  );
}
