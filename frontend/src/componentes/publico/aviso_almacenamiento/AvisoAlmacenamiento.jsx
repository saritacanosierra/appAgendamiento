import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { iniciarAnalitica } from '../../../modulos/analitica/analitica';
import '../../../estilos/publico/aviso_almacenamiento/aviso_almacenamiento.css';

const CLAVE = 'agenda_aviso_almacenamiento';

function leerEleccion() {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return 'esencial';
  }
}

export default function AvisoAlmacenamiento() {
  const [eleccion, setEleccion] = useState(leerEleccion);

  useEffect(() => {
    if (eleccion === 'medida') iniciarAnalitica();
  }, [eleccion]);

  if (eleccion) return null;

  function guardar(valor) {
    try {
      localStorage.setItem(CLAVE, valor);
    } catch {
      /* El aviso no bloquea la página si el navegador niega el almacenamiento. */
    }
    setEleccion(valor);
  }

  return (
    <aside className="aviso-almacenamiento" role="region" aria-label="Almacenamiento en este navegador">
      <p>
        Esta página guarda la sesión del panel en este navegador.
        La medición de visitas solo se activa si la aceptas.
        {' '}
        <Link to={RUTAS_PUBLICAS.usoDatos}>Política de privacidad</Link>
      </p>
      <div className="aviso-almacenamiento__acciones">
        <button type="button" onClick={() => guardar('esencial')}>
          Solo lo necesario
        </button>
        <button type="button" className="aviso-almacenamiento__aceptar" onClick={() => guardar('medida')}>
          Aceptar medición
        </button>
      </div>
    </aside>
  );
}
