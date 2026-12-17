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
        <h2>Ella reserva sola con tu enlace.</h2>
        <p className="landing__bajada">
          Comparte el enlace de tu estudio. los clientes eligen servicio, hora y diseño. Tú recibes la cita en tu agenda y puedes confirmarla en WhatsApp, en el calendario y en la misma app. Cobras el servicio.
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
        <h2>Tu agenda lista en menos de 30 minutos.</h2>
        <p className="landing__bajada">
          Empiezas con 8 días gratis sin tarjeta. Si no te sirve, no pagas nada; después son $25.000 COP al mes.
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

function RespuestaFaq({ texto }) {
  const partes = texto.split(/(\*\*[^*]+\*\*)/g);

  return (
    <p>
      {partes.map((parte, indice) => {
        if (parte.startsWith('**') && parte.endsWith('**')) {
          return <strong key={indice}>{parte.slice(2, -2)}</strong>;
        }

        return <span key={indice}>{parte}</span>;
      })}
    </p>
  );
}

export function BloquePreguntas() {
  return (
    <section className="landing__bloque landing__bloque--violeta landing__entra" id="preguntas">
      <div className="landing__ancho landing__faq">
        <div>
          <p className="landing__etiqueta">Preguntas frecuentes</p>
          <h2>Todo lo que necesitas saber antes de crear tu agenda</h2>
          <p className="landing__bajada">
            Respuestas directas sobre precios, cómo reservan tus clientas, WhatsApp y qué pasa si pausas tu plan.
          </p>
        </div>
        <div className="landing__faq-lista">
          {PREGUNTAS.map((item) => (
            <details key={item.pregunta} name="faq-landing">
              <summary>{item.pregunta}</summary>
              <RespuestaFaq texto={item.respuesta} />
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
