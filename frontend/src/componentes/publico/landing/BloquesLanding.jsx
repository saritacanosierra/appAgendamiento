import MarcoFoto from './MarcoFoto';
import { DOLORES, ESCENAS, PASOS, PREGUNTAS } from '../../../modulos/landing/datos/contenidoLanding';

export function BloqueDolores() {
  return (
    <section className="landing__bloque landing__entra" id="problema">
      <div className="landing__ancho">
        <p className="landing__etiqueta">El día a día</p>
        <h2>La cita se pierde entre mensajes.</h2>
        <p className="landing__bajada">
          Mientras contestas horarios, se te va el tiempo de atender.
        </p>
        <ul className="landing__dolores">
          {DOLORES.map((dolor) => (
            <li key={dolor.titulo}>
              <MarcoFoto archivo={dolor.archivo} alt={dolor.alt} pista={dolor.pista} />
              <h3>{dolor.titulo}</h3>
              <p>{dolor.texto}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BloqueEscenas() {
  return (
    <section className="landing__bloque landing__bloque--violeta landing__entra" id="solucion">
      <div className="landing__ancho">
        <p className="landing__etiqueta">Tu enlace</p>
        <h2>Un enlace, tu marca y un precio fijo.</h2>
        <p className="landing__bajada">
          Ella reserva sola. Tú cobras el servicio. La app se queda en $25.000 al mes.
        </p>
        <div className="landing__escenas">
          {ESCENAS.map((escena) => (
            <figure className="landing__escena" key={escena.id}>
              <MarcoFoto archivo={escena.archivo} alt={escena.alt} pista={escena.pista} />
              <figcaption>
                <strong>{escena.titulo}</strong>
                <span>{escena.texto}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BloquePasos() {
  return (
    <section className="landing__bloque landing__entra" id="metodo">
      <div className="landing__ancho">
        <p className="landing__etiqueta">Cómo empezar</p>
        <h2>Cuatro pasos. El mismo día.</h2>
        <p className="landing__bajada">
          Empiezas sin tarjeta. Si a los 8 días no te sirve, no hay cobro.
        </p>
        <ol className="landing__pasos">
          {PASOS.map((paso, indice) => (
            <li key={paso.titulo}>
              <span>{indice + 1}</span>
              <div>
                <h3>{paso.titulo}</h3>
                <p>{paso.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function BloquePreguntas() {
  return (
    <section className="landing__bloque landing__bloque--violeta landing__entra" id="preguntas">
      <div className="landing__ancho landing__faq">
        <div>
          <p className="landing__etiqueta">Preguntas frecuentes</p>
          <h2>Lo que conviene saber antes de empezar</h2>
          <p className="landing__bajada">
            Precio, clientas, fotos, WhatsApp y qué pasa si no renuevas.
          </p>
        </div>
        <div className="landing__faq-lista">
          {PREGUNTAS.map((item) => (
            <details key={item.pregunta}>
              <summary>{item.pregunta}</summary>
              <p>{item.respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
