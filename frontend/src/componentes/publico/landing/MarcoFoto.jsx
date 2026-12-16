import { useState } from 'react';

export default function MarcoFoto({ archivo, alt, pista, retrato = false }) {
  const [lista, setLista] = useState(false);
  const [fallo, setFallo] = useState(false);

  return (
    <div className={retrato ? 'landing__marco landing__marco--retrato' : 'landing__marco'}>
      {!lista && (
        <div className="landing__marco-vacio" aria-hidden="true">
          <span className="landing__marco-cruz">+</span>
          <span className="landing__marco-pista">{pista}</span>
        </div>
      )}
      {!fallo && (
        <img
          className={lista ? 'landing__marco-lista' : undefined}
          src={`/imagenes/${archivo}`}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLista(true)}
          onError={() => setFallo(true)}
        />
      )}
    </div>
  );
}
