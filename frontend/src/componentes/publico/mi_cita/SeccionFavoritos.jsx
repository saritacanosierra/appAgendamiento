import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconoApp, ImagenAmpliable } from '../../../compartido/componentes';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { formatearPrecio } from '../../../compartido/utilidades/temaMarca';
import { quitarFavorito } from '../../../modulos/reservas/servicios/clientePerfilServicio';

function claveFavorito(tipo, referenciaId) {
  return `${tipo}:${referenciaId}`;
}

function BotonFavorito({ activo, deshabilitado, onClick, etiqueta }) {
  return (
    <button
      type="button"
      className={`mi-cita__btn-favorito${activo ? ' mi-cita__btn-favorito--activo' : ''}`}
      onClick={onClick}
      disabled={deshabilitado}
      aria-label={activo ? `Quitar ${etiqueta} de favoritos` : `Agregar ${etiqueta} a favoritos`}
      aria-pressed={activo}
    >
      <IconoApp nombre="corazon" tamano="sm" />
    </button>
  );
}

export default function SeccionFavoritos({
  favoritos,
  credenciales,
  marcaId,
  slugMarca,
  onActualizarPerfil,
}) {
  const [procesando, setProcesando] = useState(null);

  async function toggleFavoritoGuardado(favorito) {
    const clave = claveFavorito(favorito.tipo, favorito.referenciaId);
    setProcesando(clave);
    try {
      const resultado = await quitarFavorito(
        marcaId,
        credenciales,
        favorito.tipo,
        favorito.referenciaId
      );
      onActualizarPerfil(resultado.perfil);
    } finally {
      setProcesando(null);
    }
  }

  return (
    <section className="mi-cita__favoritos tarjeta-app">
      <header className="mi-cita__favoritos-cabecera">
        <h3>Mis favoritos</h3>
        <span className="mi-cita__favoritos-contador">{favoritos.length}</span>
      </header>

      {favoritos.length === 0 ? (
        <p className="mi-cita__favoritos-vacio">
          Aun no tienes favoritos guardados.{' '}
          <Link to={RUTAS_PUBLICAS.galeria(slugMarca)}>Explora la galeria</Link>
          {' '}y guarda los disenos que te gusten.
        </p>
      ) : (
        <ul className="mi-cita__favoritos-lista">
          {favoritos.map((favorito) => {
            const clave = claveFavorito(favorito.tipo, favorito.referenciaId);
            return (
              <li key={favorito.id ?? clave} className="mi-cita__favorito-item">
                {favorito.imagenRuta ? (
                  <ImagenAmpliable
                    src={favorito.imagenRuta}
                    alt={favorito.titulo}
                    className="mi-cita__favorito-imagen"
                  />
                ) : (
                  <div className="mi-cita__favorito-imagen mi-cita__favorito-imagen--vacia">
                    <IconoApp nombre={favorito.tipo === 'servicio' ? 'servicios' : 'galeria'} />
                  </div>
                )}
                <div className="mi-cita__favorito-info">
                  <span className="mi-cita__favorito-tipo">
                    {favorito.tipo === 'servicio' ? 'Servicio' : 'Diseno'}
                  </span>
                  <strong>{favorito.titulo}</strong>
                  {favorito.precio != null && (
                    <span className="mi-cita__favorito-precio">{formatearPrecio(favorito.precio)}</span>
                  )}
                  {!favorito.activo && (
                    <span className="mi-cita__favorito-inactivo">Ya no esta disponible</span>
                  )}
                </div>
                <BotonFavorito
                  activo
                  deshabilitado={procesando === clave}
                  onClick={() => toggleFavoritoGuardado(favorito)}
                  etiqueta={favorito.titulo}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
