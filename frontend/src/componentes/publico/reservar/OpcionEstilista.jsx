import { useState } from 'react';
import { resolverUrlMedia } from '../../../compartido/utilidades/resolverUrlMedia';

export default function OpcionEstilista({ item, activa, onElegir }) {
  const [fotoRota, setFotoRota] = useState(false);
  const inicial = (item.nombre || '?').trim().charAt(0).toUpperCase();
  const habilidad = Array.isArray(item.habilidades) ? item.habilidades[0] : '';
  const foto = !fotoRota && item.foto ? resolverUrlMedia(item.foto) : '';

  return (
    <button
      type="button"
      className={activa ? 'reservar-vista__estilista reservar-vista__estilista--activa' : 'reservar-vista__estilista'}
      aria-pressed={activa}
      onClick={onElegir}
    >
      <span className="reservar-vista__avatar">
        {foto ? (
          <img src={foto} alt="" onError={() => setFotoRota(true)} />
        ) : (
          inicial
        )}
      </span>
      <span className="reservar-vista__estilista-texto">
        <strong>{item.nombre}</strong>
        {habilidad ? <em>{habilidad}</em> : null}
      </span>
      <span className="reservar-vista__marca" aria-hidden="true" />
    </button>
  );
}
