import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { registrarEvento } from '../../../modulos/analitica/analitica';
import '../../../estilos/publico/no_encontrada/no_encontrada.css';

export default function NoEncontradaVista() {
  useEffect(() => {
    const tituloPrevio = document.title;
    document.title = 'Página no encontrada — Agenda';
    return () => {
      document.title = tituloPrevio;
    };
  }, []);

  return (
    <main className="no-encontrada">
      <div className="no-encontrada__ancho">
        <p className="no-encontrada__etiqueta">Agenda</p>
        <h1>Esta página no está.</h1>
        <p>
          El enlace no corresponde a una sección de Agenda. Puedes volver al inicio
          o activar los 8 días gratis.
        </p>
        <div className="no-encontrada__acciones">
          <Link to="/">Volver al inicio</Link>
          <a
            className="no-encontrada__principal"
            href="/#registro"
            onClick={() => registrarEvento('cta_probar_gratis', { ubicacion: '404' })}
          >
            Probar 8 días gratis
          </a>
        </div>
      </div>
    </main>
  );
}
