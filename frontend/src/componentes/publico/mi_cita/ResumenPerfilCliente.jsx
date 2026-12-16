import { IconoApp } from '../../../compartido/componentes';

function primerNombre(nombre) {
  return (nombre ?? '').trim().split(/\s+/)[0] || 'Cliente';
}

function formatearPuntos(valor) {
  return Number(valor ?? 0).toLocaleString('es-MX');
}

export default function ResumenPerfilCliente({ cliente }) {
  return (
    <section className="mi-cita__perfil">
      <header className="mi-cita__saludo">
        <p className="mi-cita__saludo-etiqueta">Tu espacio personal</p>
        <h2>Hola, {primerNombre(cliente.nombre)}</h2>
        <p>Tu oasis de belleza te espera.</p>
      </header>

      <div className="mi-cita__stats">
        <article className="mi-cita__stat tarjeta-app">
          <IconoApp nombre="puntos" tamano="lg" className="mi-cita__stat-icono" />
          <span className="mi-cita__stat-etiqueta">Puntos de siempre</span>
          <strong className="mi-cita__stat-valor">{formatearPuntos(cliente.puntos)}</strong>
          {cliente.serviciosCompletados > 0 && (
            <span className="mi-cita__stat-detalle">
              {cliente.serviciosCompletados}{' '}
              {cliente.serviciosCompletados === 1
                ? 'servicio completado'
                : 'servicios completados'}
            </span>
          )}
          {cliente.premio?.activo && (
            <span className="mi-cita__stat-detalle">
              {cliente.premio.premioPendiente
                ? `${cliente.premio.premioPendiente.porcentaje}% en tu próxima cita. Al entregarlo, el conteo empieza de nuevo.`
                : cliente.premio.alcanza
                  ? `Ya puedes usar ${cliente.premio.porcentaje}% en tu próxima cita.`
                  : `${formatearPuntos(cliente.premio.puntosDisponibles)} de ${formatearPuntos(cliente.premio.puntosNecesarios)} para ${cliente.premio.porcentaje}% de descuento.`}
            </span>
          )}
        </article>

        <article className="mi-cita__stat tarjeta-app">
          <IconoApp nombre="corazon" tamano="lg" className="mi-cita__stat-icono" />
          <span className="mi-cita__stat-etiqueta">Favoritos</span>
          <strong className="mi-cita__stat-valor">{cliente.totalFavoritos ?? 0}</strong>
        </article>
      </div>

      {cliente.puntos === 0 && !cliente.premio?.activo && (
        <p className="mi-cita__puntos-info">
          Ganas 10 puntos por cada servicio que completes con nosotros.
        </p>
      )}
    </section>
  );
}
