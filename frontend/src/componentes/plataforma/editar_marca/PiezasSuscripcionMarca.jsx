import { formatearFecha } from '../../../compartido/utilidades/temaMarca';
import { textoDiasDesdeFacturacion, textoDiasParaVencer } from '../../../modulos/plataforma/utilidades/suscripcionMarca';

export function ItemHistorial({ item }) {
  const esManual = item.origen === 'manual' || item.accion === 'cortesia';
  const titulo = esManual
    ? 'Renovación manual'
    : (item.accion === 'activacion' ? 'Activación por pago' : 'Renovación por pago');
  const diasTxt = item.diasOtorgados != null
    ? (item.diasOtorgados === 1 ? '1 día' : `${item.diasOtorgados} días`)
    : null;
  const costoTxt = esManual
    ? (item.conCosto
      ? `Con costo · $${Number(item.monto).toLocaleString('es-CO')}`
      : 'Sin costo')
    : (item.monto != null
      ? `$${Number(item.monto).toLocaleString('es-CO')}`
      : null);

  return (
    <li className={esManual ? 'editar-marca-plataforma__hist-item editar-marca-plataforma__hist-item--manual' : 'editar-marca-plataforma__hist-item editar-marca-plataforma__hist-item--pago'}>
      <div className="editar-marca-plataforma__hist-cabecera">
        <strong>{titulo}</strong>
        <span className={esManual ? 'editar-marca-plataforma__chip editar-marca-plataforma__chip--manual' : 'editar-marca-plataforma__chip editar-marca-plataforma__chip--pago'}>
          {esManual ? 'Manual' : 'Pago'}
        </span>
      </div>
      <p>
        {formatearFecha(item.inicioEn)} → {formatearFecha(item.venceEn)}
        {item.planTipo ? ` · ${item.planTipo}` : ''}
      </p>
      <p className="editar-marca-plataforma__hist-meta">
        {diasTxt && <span>{diasTxt} de uso</span>}
        {costoTxt && <span>{costoTxt}</span>}
      </p>
    </li>
  );
}

export function ResumenSuscripcion({ suscripcion }) {
  if (!suscripcion?.configurado) {
    return <p className="editar-marca-plataforma__hint">Sin plan configurado. Activa uno para contar la vigencia.</p>;
  }

  return (
    <dl className="editar-marca-plataforma__suscripcion-resumen">
      <div>
        <dt>Plan</dt>
        <dd>{suscripcion.tipoEtiqueta}</dd>
      </div>
      <div>
        <dt>Activado el</dt>
        <dd>{suscripcion.inicioEn ? formatearFecha(suscripcion.inicioEn) : '—'}</dd>
      </div>
      <div>
        <dt>Vence</dt>
        <dd>{formatearFecha(suscripcion.venceEn)}</dd>
      </div>
      <div>
        <dt>Dias desde facturacion</dt>
        <dd>{textoDiasDesdeFacturacion(suscripcion) ?? '—'}</dd>
      </div>
      <div>
        <dt>Faltan para vencer</dt>
        <dd className={suscripcion.vencido ? 'editar-marca-plataforma__vencido' : ''}>
          {textoDiasParaVencer(suscripcion) ?? '—'}
        </dd>
      </div>
      {suscripcion.monto != null && (
        <div>
          <dt>Monto</dt>
          <dd>${Number(suscripcion.monto).toLocaleString('es-CO')}</dd>
        </div>
      )}
    </dl>
  );
}

