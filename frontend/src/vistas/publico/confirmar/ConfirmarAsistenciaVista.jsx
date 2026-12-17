import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  BotonPrincipal,
  Cargando,
  EncabezadoMarca,
  MensajeError,
} from '../../../compartido/componentes';
import { useMarca } from '../../../aplicacion/proveedores/ProveedorMarca';
import {
  confirmarAsistencia,
  obtenerConfirmacion,
} from '../../../modulos/reservas/servicios/reservasServicio';
import { formatearHoraLegible } from '../../../modulos/reservas/utilidades/calendarioCliente';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import '../../../estilos/publico/confirmar/confirmar.css';

export default function ConfirmarAsistenciaVista() {
  const { codigoReserva, slug } = useParams();
  const { marca } = useMarca();
  const intentoRef = useRef(false);

  const [confirmacion, setConfirmacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [confirmadaAhora, setConfirmadaAhora] = useState(false);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError(null);
    setConfirmadaAhora(false);
    intentoRef.current = false;

    async function cargarYConfirmar() {
      try {
        const datos = await obtenerConfirmacion(codigoReserva, slug);
        if (!vigente) return;
        setConfirmacion(datos);

        if (datos?.cita?.estado !== 'pendiente' || intentoRef.current) {
          return;
        }

        intentoRef.current = true;
        setEnviando(true);
        try {
          const confirmada = await confirmarAsistencia(codigoReserva, slug);
          if (!vigente) return;
          setConfirmacion(confirmada);
          setConfirmadaAhora(true);
          setError(null);
        } catch (err) {
          if (!vigente) return;
          intentoRef.current = false;
          setError(err.message ?? 'No se pudo confirmar la asistencia.');
        } finally {
          if (vigente) setEnviando(false);
        }
      } catch (err) {
        if (vigente) setError(err.message);
      } finally {
        if (vigente) setCargando(false);
      }
    }

    cargarYConfirmar();
    return () => {
      vigente = false;
    };
  }, [codigoReserva, slug]);

  async function manejarConfirmar() {
    if (enviando || intentoRef.current) return;
    intentoRef.current = true;
    setEnviando(true);
    setError(null);
    try {
      const datos = await confirmarAsistencia(codigoReserva, slug);
      setConfirmacion(datos);
      setConfirmadaAhora(true);
    } catch (err) {
      intentoRef.current = false;
      setError(err.message ?? 'No se pudo confirmar la asistencia.');
    } finally {
      setEnviando(false);
    }
  }

  if (cargando || (enviando && !confirmacion)) {
    return <Cargando mensaje="Confirmando tu asistencia..." />;
  }
  if (error && !confirmacion) {
    return <MensajeError titulo="Reserva no encontrada" mensaje={error} />;
  }
  if (!confirmacion) return null;

  const { cita } = confirmacion;
  const nombreMarca = marca?.nombreComercial ?? cita.marca.nombreComercial;
  const slugMarca = marca?.slug ?? cita.marca.slug;
  const yaConfirmada = cita.estado === 'confirmada';
  const pendiente = cita.estado === 'pendiente';

  return (
    <div className="confirmar-asistencia">
      <EncabezadoMarca marca={marca} compacto />

      <div className="confirmar-asistencia__tarjeta tarjeta-app">
        <p className="confirmar-asistencia__tienda">{nombreMarca}</p>
        <h1>
          {enviando && pendiente
            ? 'Confirmando tu asistencia...'
            : yaConfirmada
              ? (confirmadaAhora ? 'Asistencia confirmada' : 'Tu asistencia ya estaba confirmada')
              : pendiente
                ? 'No pudimos confirmar automaticamente'
                : 'Esta cita ya no se puede confirmar'}
        </h1>
        <p>
          {enviando && pendiente
            ? `Avisando a ${nombreMarca} que si vas a asistir.`
            : yaConfirmada
              ? `${nombreMarca} ya sabe que vas a ir. El horario queda reservado para ti.`
              : pendiente
                ? `Pulsa el boton una vez para avisarle a ${nombreMarca} que si vas.`
                : 'Si necesitas otro horario, habla con la tienda o consulta tu cita.'}
        </p>
      </div>

      <dl className="confirmar-asistencia__detalle">
        <dt>Tienda</dt>
        <dd>{nombreMarca}</dd>
        <dt>Servicio</dt>
        <dd>{cita.servicio.nombre}</dd>
        <dt>Fecha y hora</dt>
        <dd>{cita.fecha} · {formatearHoraLegible(cita.horaInicio)}</dd>
        <dt>Codigo</dt>
        <dd className="confirmar-asistencia__codigo">{cita.codigo}</dd>
        {cita.marca.direccion && (
          <>
            <dt>Ubicacion</dt>
            <dd>{cita.marca.direccion}</dd>
          </>
        )}
      </dl>

      {error && confirmacion && <MensajeError mensaje={error} />}

      <div className="confirmar-asistencia__acciones">
        {pendiente && !enviando && (
          <BotonPrincipal onClick={manejarConfirmar} anchoCompleto>
            Confirmar asistencia
          </BotonPrincipal>
        )}
        <BotonPrincipal
          href={RUTAS_PUBLICAS.confirmacion(slugMarca, cita.codigo)}
          anchoCompleto
          variante={pendiente ? 'secundario' : 'principal'}
        >
          Ver detalle de la cita
        </BotonPrincipal>
        <BotonPrincipal href={RUTAS_PUBLICAS.miCita(slugMarca)} anchoCompleto variante="texto">
          Gestionar mi cita
        </BotonPrincipal>
      </div>
    </div>
  );
}
