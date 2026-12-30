import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { useModalAbierto } from '../../../compartido/utilidades/modalPortal';
import { conBarraFinal } from '../../../compartido/utilidades/rutasApp';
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
  const { pathname, search } = useLocation();
  const dialogoRef = useRef(null);

  // En la política de privacidad el modal se aparta para dejar leerla.
  const abierto = !eleccion && conBarraFinal(pathname) !== RUTAS_PUBLICAS.usoDatos;
  useModalAbierto(abierto);

  useEffect(() => {
    if (eleccion === 'medida') iniciarAnalitica();
  }, [eleccion]);

  useEffect(() => {
    const dialogo = dialogoRef.current;
    if (!abierto || !dialogo) return undefined;
    if (!dialogo.open) dialogo.showModal();
    dialogo.focus();
    return () => dialogo.close();
  }, [abierto]);

  if (!abierto) return null;

  function guardar(valor) {
    try {
      localStorage.setItem(CLAVE, valor);
    } catch {
      /* El aviso no bloquea la página si el navegador niega el almacenamiento. */
    }
    setEleccion(valor);
  }

  // Cerrar sin elegir deja la medición apagada.
  const cerrar = () => guardar('esencial');
  const enlacePolitica = `${RUTAS_PUBLICAS.usoDatos}?volver=${encodeURIComponent(pathname + search)}`;

  return (
    <dialog
      ref={dialogoRef}
      className="aviso-almacenamiento"
      aria-labelledby="aviso-almacenamiento-titulo"
      aria-describedby="aviso-almacenamiento-texto"
      tabIndex={-1}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') {
          evento.preventDefault();
          cerrar();
        }
      }}
      onCancel={(evento) => {
        evento.preventDefault();
        cerrar();
      }}
      onClick={(evento) => {
        // El contenido llena el diálogo: un clic directo sobre él es un clic en el fondo.
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <div className="aviso-almacenamiento__contenido">
        <header className="aviso-almacenamiento__cabecera">
          <h2 id="aviso-almacenamiento-titulo">Tu privacidad</h2>
          <button
            type="button"
            className="aviso-almacenamiento__cerrar"
            onClick={cerrar}
            aria-label="Cerrar aviso"
          >
            ✕
          </button>
        </header>
        <p id="aviso-almacenamiento-texto">
          Esta página guarda la sesión del panel en este navegador.
          La medición de visitas solo se activa si la aceptas.
        </p>
        <Link className="aviso-almacenamiento__enlace" to={enlacePolitica}>
          Política de privacidad
        </Link>
        <div className="aviso-almacenamiento__acciones">
          <button type="button" className="aviso-almacenamiento__aceptar" onClick={() => guardar('medida')}>
            Aceptar medición
          </button>
          <button type="button" onClick={() => guardar('esencial')}>
            Solo lo necesario
          </button>
        </div>
      </div>
    </dialog>
  );
}
