import { useEffect, useState } from 'react';
import { listarPublicidadInicio } from '../../../modulos/blog/servicios/blogServicio';

export default function AnuncioInicio() {
  const [anuncio, setAnuncio] = useState(null);

  useEffect(() => {
    let vigente = true;
    listarPublicidadInicio()
      .then((dato) => {
        if (vigente) setAnuncio(dato);
      })
      .catch(() => {
        if (vigente) setAnuncio(null);
      });
    return () => {
      vigente = false;
    };
  }, []);

  if (!anuncio?.enlaceUrl) return null;

  const contenido = anuncio.tipo === 'imagen' && anuncio.imagen ? (
    <img src={anuncio.imagen} alt={anuncio.titulo} loading="lazy" />
  ) : (
    <span>
      <strong>{anuncio.titulo}</strong>
      {anuncio.texto ? <small>{anuncio.texto}</small> : null}
    </span>
  );

  return (
    <aside className="inicio-marca__anuncio" aria-label="Publicidad">
      <p>Publicidad</p>
      <a href={anuncio.enlaceUrl} target="_blank" rel="noreferrer">
        {contenido}
      </a>
    </aside>
  );
}
