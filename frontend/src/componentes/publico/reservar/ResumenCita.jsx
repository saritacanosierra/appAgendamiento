import { formatearPrecio } from '../../../compartido/utilidades/temaMarca';
import { formatearFechaLegible, formatearHoraLegible } from '../../../modulos/reservas/utilidades/calendarioCliente';

export default function ResumenCita({ servicio, fecha, hora, estilista, onCambiarHora }) {
  return (
    <dl className="reservar-vista__cita">
      <div>
        <dt>Servicio</dt>
        <dd>
          <strong>{servicio.nombre}</strong>
          <span>{servicio.duracionMinutos} min · {formatearPrecio(servicio.precio)}</span>
        </dd>
      </div>
      {hora ? (
        <div>
          <dt>Cuando</dt>
          <dd>
            <strong>{formatearHoraLegible(hora)}</strong>
            <span>{formatearFechaLegible(fecha)}</span>
            {onCambiarHora ? (
              <button type="button" className="reservar-vista__cambiar" onClick={onCambiarHora}>
                Cambiar
              </button>
            ) : null}
          </dd>
        </div>
      ) : null}
      {estilista ? (
        <div>
          <dt>Con</dt>
          <dd>
            <strong>{estilista.nombre}</strong>
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
