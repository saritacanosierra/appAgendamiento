import { CANCELADA_POR_ETIQUETAS, ESTADOS_CITA } from '../../constantes';
import '../../../estilos/compartido/estado_cita/estado_cita.css';

const CLASES_ESTADO = {
  pendiente: 'estado-cita--pendiente',
  confirmada: 'estado-cita--confirmada',
  cancelada: 'estado-cita--cancelada',
  completada: 'estado-cita--completada',
};

function etiquetaEstado(estado, canceladaPor) {
  if (estado !== 'cancelada') {
    return ESTADOS_CITA[estado] || estado;
  }

  const base = ESTADOS_CITA.cancelada;
  const origen = CANCELADA_POR_ETIQUETAS[canceladaPor];
  return origen ? `${base} · ${origen}` : base;
}

export default function EstadoCita({ estado, canceladaPor, yaPaso = false, esperandoAbono = false }) {
  const etiquetaBase = etiquetaEstado(estado, canceladaPor);
  const etiqueta = esperandoAbono && estado === 'pendiente'
    ? 'Pendiente de confirmacion'
    : etiquetaBase;
  const clase = CLASES_ESTADO[estado] || '';

  return (
    <span className="estado-cita-fila">
      <span className={`estado-cita ${clase}`} title={etiqueta}>
        {etiqueta}
      </span>
      {yaPaso && estado !== 'cancelada' && estado !== 'completada' && (
        <span className="estado-cita estado-cita--ya-paso" title="Ya paso">
          Ya paso
        </span>
      )}
    </span>
  );
}
