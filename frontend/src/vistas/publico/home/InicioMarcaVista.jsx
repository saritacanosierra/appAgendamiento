import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMarca } from '../../../aplicacion/proveedores/ProveedorMarca';
import PortafolioEquipo from '../../../componentes/publico/portafolio_equipo/PortafolioEquipo';
import {
  BotonPrincipal,
  CarruselMarca,
  Cargando,
  EncabezadoMarca,
  MensajeError,
} from '../../../compartido/componentes';
import IconoApp from '../../../compartido/componentes/icono_app/IconoApp';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { listarPortafolioPublico } from '../../../modulos/reservas/servicios/estilistasServicio';
import '../../../estilos/publico/home/home.css';

const ATAJOS = [
  { clave: 'mi-cita', etiqueta: 'Mi cita', icono: 'agenda', ruta: (slug) => RUTAS_PUBLICAS.miCita(slug) },
  { clave: 'galeria', etiqueta: 'Diseños', icono: 'galeria', ruta: (slug) => RUTAS_PUBLICAS.galeria(slug) },
  { clave: 'equipo', etiqueta: 'Equipo', icono: 'clientes', ruta: (slug) => RUTAS_PUBLICAS.equipo(slug) },
];

export default function InicioMarcaVista() {
  const { slug } = useParams();
  const { marca, cargando, error } = useMarca();
  const [equipo, setEquipo] = useState([]);

  useEffect(() => {
    if (!marca?.id) return undefined;
    let cancelado = false;
    listarPortafolioPublico(marca.id)
      .then((lista) => {
        if (!cancelado) setEquipo(lista);
      })
      .catch(() => {
        if (!cancelado) setEquipo([]);
      });
    return () => {
      cancelado = true;
    };
  }, [marca?.id]);

  if (cargando) return <Cargando />;
  if (error) return <MensajeError titulo="Marca no disponible" mensaje={error} />;
  if (!marca) return null;

  return (
    <div className="inicio-marca">
      <EncabezadoMarca marca={marca} compacto />

      <section className="inicio-marca__cta" aria-label="Agendar">
        <BotonPrincipal href={RUTAS_PUBLICAS.citas(slug)} anchoCompleto>
          Agendar
        </BotonPrincipal>
        <p className="inicio-marca__cta-nota">Servicio → hora → listo</p>
      </section>

      <nav className="inicio-marca__atajos" aria-label="Más opciones">
        {ATAJOS.map((atajo) => (
          <Link
            key={atajo.clave}
            className="inicio-marca__atajo"
            to={atajo.ruta(slug)}
          >
            <span className="inicio-marca__atajo-icono" aria-hidden="true">
              <IconoApp nombre={atajo.icono} />
            </span>
            <span>{atajo.etiqueta}</span>
          </Link>
        ))}
      </nav>

      <CarruselMarca marca={marca} slug={slug} />

      <PortafolioEquipo profesionales={equipo} slug={slug} compacto />
    </div>
  );
}
