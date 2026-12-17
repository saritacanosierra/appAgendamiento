import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { listarVitrinaInicio } from '../../../modulos/galeria/servicios/galeriaServicio';

export default function VitrinaInicio({ marcaId, slug }) {
  const [vitrina, setVitrina] = useState(null);

  useEffect(() => {
    if (!marcaId) return undefined;
    let vigente = true;
    listarVitrinaInicio(marcaId)
      .then((datos) => {
        if (vigente) setVitrina(datos);
      })
      .catch(() => {
        if (vigente) setVitrina(null);
      });
    return () => {
      vigente = false;
    };
  }, [marcaId]);

  const disenos = vitrina?.disenos ?? [];
  if (disenos.length === 0) return null;

  const titulo = vitrina.origen === 'temporada' ? 'Uñas de temporada' : 'Últimos diseños';

  return (
    <section className="inicio-marca__vitrina" aria-label={titulo}>
      <h2>{titulo}</h2>
      <div className="inicio-marca__vitrina-fotos">
        {disenos.map((diseno) => (
          <Link key={diseno.id} to={RUTAS_PUBLICAS.galeria(slug)} className="inicio-marca__vitrina-foto">
            <img src={diseno.imagenRuta} alt={diseno.titulo} loading="lazy" />
          </Link>
        ))}
      </div>
    </section>
  );
}
