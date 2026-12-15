import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CampoContrasena, CampoFormulario, InputTexto } from '../../../compartido/componentes';
import { INDICATIVOS_PAIS, RUTAS_ADMIN, RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { useAuth } from '../../../aplicacion/proveedores/ProveedorAuth';
import { registrarSalon } from '../../../modulos/registro/servicios/registroServicio';
import '../../../estilos/publico/landing/landing.css';

const TITULO_SEO = 'Agenda en línea para uñas y estética';
const DESCRIPCION_SEO = 'Tus clientas reservan solas con tu enlace. 8 días gratis, sin tarjeta. Luego $25.000 al mes, sin comisión por cita.';

const VACIO = {
  nombre_comercial: '',
  codigo_pais: '',
  whatsapp: '',
  admin_correo: '',
  admin_contrasena: '',
};

const PASOS = [
  {
    numero: '1',
    titulo: 'Armas tu agenda hoy',
    texto: 'Tu marca, horarios y precios. Sin tarjeta.',
    imagen: 'Foto: panel de tu marca',
    ayuda: '1080×1080',
  },
  {
    numero: '2',
    titulo: 'Compartes un solo enlace',
    texto: 'WhatsApp, Instagram o tu bio. Ellas ya saben qué hacer.',
    imagen: 'Foto: enlace en el chat',
    ayuda: 'Story o captura',
  },
  {
    numero: '3',
    titulo: 'La cita te llega sola',
    texto: 'Nombre, servicio y hora. Tú solo atiendes.',
    imagen: 'Foto: WhatsApp con la cita',
    ayuda: 'Notificación real',
  },
];

const PROMESAS = [
  { cifra: '$0', detalle: 'de comisión por cita' },
  { cifra: '8 días', detalle: 'gratis, sin tarjeta' },
  { cifra: '$25.000', detalle: 'al mes, precio fijo' },
];

const GANANCIAS = [
  {
    titulo: 'Dejas de perder horas en chat',
    texto: 'Nadie más pregunta “¿qué horas tienes?” a las 11 de la noche.',
    imagen: 'Foto: noche libre',
    ayuda: 'Estudio cerrado / descanso',
  },
  {
    titulo: 'Tu marca, tu enlace',
    texto: 'Logo, colores y galería. Ella elige el diseño desde el celular.',
    imagen: 'Foto: tu marca en el celular',
    ayuda: 'Pantalla con tu logo',
  },
  {
    titulo: 'Lo que cobras es tuyo',
    texto: 'Sin comisión por cita. Un solo precio al mes.',
    imagen: 'Foto: caja / pagos del día',
    ayuda: 'Detalle de ingresos',
  },
];

const VOCES = [
  {
    cita: 'Recuperé las horas que perdía contestando chats.',
    quien: 'Andrea R. · uñas',
    imagen: 'Foto Andrea',
  },
  {
    cita: 'Por $25.000 dejé de pagar comisión por cada cita.',
    quien: 'Mariana G. · semipermanente',
    imagen: 'Foto Mariana',
  },
];

const PREGUNTAS = [
  {
    pregunta: '¿Para quién es?',
    respuesta: 'Para quien hoy agenda uñas o estética por WhatsApp y se le va el día en mensajes.',
  },
  {
    pregunta: '¿Cuánto cuesta de verdad?',
    respuesta: '8 días gratis. Luego $25.000 al mes. Sin comisión por cita. Si se acaba el tiempo, ellas pausan; tus citas siguen guardadas.',
  },
  {
    pregunta: '¿Ellas tienen que registrarse?',
    respuesta: 'No. Abren tu enlace, eligen y listo. Tú recibes la cita.',
  },
];

function fijarMeta(nombre, contenido, propiedad = false) {
  const atributo = propiedad ? 'property' : 'name';
  let etiqueta = document.head.querySelector(`meta[${atributo}="${nombre}"]`);
  const creada = !etiqueta;
  if (!etiqueta) {
    etiqueta = document.createElement('meta');
    etiqueta.setAttribute(atributo, nombre);
    document.head.appendChild(etiqueta);
  }
  const previo = etiqueta.getAttribute('content');
  etiqueta.setAttribute('content', contenido);
  return () => {
    if (creada) etiqueta.remove();
    else if (previo != null) etiqueta.setAttribute('content', previo);
  };
}

function useSeoLanding() {
  useEffect(() => {
    const tituloPrevio = document.title;
    const restaurar = [
      fijarMeta('description', DESCRIPCION_SEO),
      fijarMeta('og:title', TITULO_SEO, true),
      fijarMeta('og:description', DESCRIPCION_SEO, true),
      fijarMeta('og:type', 'website', true),
      fijarMeta('og:locale', 'es_CO', true),
    ];

    let canonico = document.head.querySelector('link[rel="canonical"]');
    const canonicoCreado = !canonico;
    const canonicoPrevio = canonico?.getAttribute('href') ?? null;
    if (!canonico) {
      canonico = document.createElement('link');
      canonico.setAttribute('rel', 'canonical');
      document.head.appendChild(canonico);
    }
    canonico.setAttribute('href', `${window.location.origin}/`);

    const script = document.createElement('script');
    script.id = 'seo-landing-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: 'Agenda',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          description: DESCRIPCION_SEO,
          offers: {
            '@type': 'Offer',
            price: '25000',
            priceCurrency: 'COP',
            description: 'Plan mensual después de 8 días gratis',
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: PREGUNTAS.map((item) => ({
            '@type': 'Question',
            name: item.pregunta,
            acceptedAnswer: { '@type': 'Answer', text: item.respuesta },
          })),
        },
      ],
    }).replace(/</g, '\\u003c');
    document.getElementById('seo-landing-jsonld')?.remove();
    document.head.appendChild(script);
    document.title = TITULO_SEO;

    return () => {
      document.title = tituloPrevio;
      restaurar.forEach((volver) => volver());
      if (canonicoCreado) canonico.remove();
      else if (canonicoPrevio) canonico.setAttribute('href', canonicoPrevio);
      script.remove();
    };
  }, []);
}

function HuecoImagen({
  etiqueta,
  ayuda,
  variante = 'ancha',
  src = '',
  alt = '',
}) {
  return (
    <figure className={`landing__imagen landing__imagen--${variante}`}>
      {src ? (
        <img src={src} alt={alt || etiqueta} loading="lazy" decoding="async" />
      ) : (
        <div className="landing__imagen-vacio" role="img" aria-label={etiqueta}>
          <span className="landing__imagen-marca" aria-hidden="true">◇</span>
          <span className="landing__imagen-titulo">{etiqueta}</span>
          {ayuda ? <span className="landing__imagen-ayuda">{ayuda}</span> : null}
        </div>
      )}
    </figure>
  );
}

export default function LandingVista() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(VACIO);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [creado, setCreado] = useState(null);
  useSeoLanding();

  function actualizar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  async function registrar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const datos = await registrarSalon({
        nombre_comercial: form.nombre_comercial,
        codigo_pais: form.codigo_pais,
        whatsapp: form.whatsapp,
        admin_correo: form.admin_correo.trim().toLowerCase(),
        admin_contrasena: form.admin_contrasena,
        admin_nombre: form.nombre_comercial,
      });
      setCreado(datos);
      await iniciarSesion(
        form.admin_correo.trim().toLowerCase(),
        form.admin_contrasena,
        'marca'
      );
      navigate(RUTAS_ADMIN.panel);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="landing">
      <header className="landing__barra">
        <div className="landing__ancho landing__barra-interior">
          <a className="landing__marca" href="#inicio">
            <span className="landing__logo" aria-hidden="true">A</span>
            Agenda
          </a>
          <a className="landing__cta" href="#registro">Probar 8 días gratis</a>
        </div>
      </header>

      <main>
        <section className="landing__hero" id="inicio">
          <div className="landing__ancho landing__hero-stack">
            <p className="landing__marca-hero">Agenda</p>
            <p className="landing__gancho">Para estudios de uñas y estética</p>
            <h1>Llena tus días de citas, no de mensajes.</h1>
            <p className="landing__bajada">
              Pegas tu enlace. Ellas eligen la hora. Tú recibes la cita en WhatsApp
              — sin perseguir chats a medianoche.
            </p>
            <div className="landing__hero-acciones">
              <a className="landing__cta" href="#registro">Crear mi agenda gratis</a>
              <a className="landing__cta landing__cta--ghost" href="#precio">Ver el precio</a>
            </div>
            <p className="landing__nota landing__nota--hero">
              8 días sin tarjeta. La configuras el mismo día.
            </p>
            <HuecoImagen
              variante="hero"
              etiqueta="Imagen hero: clienta reservando"
              ayuda="Celular + estudio · 1600×900"
            />
          </div>
        </section>

        <section className="landing__promesas" aria-label="La oferta">
          <ul className="landing__ancho landing__promesas-lista">
            {PROMESAS.map((item) => (
              <li key={item.cifra}>
                <strong>{item.cifra}</strong>
                <span>{item.detalle}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing__bloque" id="cambio">
          <div className="landing__ancho">
            <p className="landing__etiqueta">El cambio</p>
            <h2>Menos chat. Más citas cobradas.</h2>
            <div className="landing__cambio">
              <article className="landing__cambio-lado">
                <HuecoImagen
                  variante="paso"
                  etiqueta="Antes: WhatsApp sin fin"
                  ayuda="Chat lleno de “¿hay cupo?”"
                />
                <p className="landing__cambio-etiqueta">Antes</p>
                <h3>«¿Qué horas tienes?»</h3>
                <p>Libreta abierta a las 11 pm. Citas que se escapan.</p>
              </article>
              <article className="landing__cambio-lado landing__cambio-lado--despues">
                <HuecoImagen
                  variante="paso"
                  etiqueta="Después: cita confirmada"
                  ayuda="Notificación clara"
                />
                <p className="landing__cambio-etiqueta">Después</p>
                <h3>Un enlace. Ellas reservan.</h3>
                <p>Tú atiendes. El día se llena solo.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="landing__bloque landing__bloque--suave" id="como">
          <div className="landing__ancho">
            <p className="landing__etiqueta">Cómo funciona</p>
            <h2>Tres pasos. Hoy mismo.</h2>
            <ol className="landing__historia">
              {PASOS.map((paso) => (
                <li key={paso.numero} className="landing__historia-paso">
                  <HuecoImagen
                    variante="paso"
                    etiqueta={paso.imagen}
                    ayuda={paso.ayuda}
                  />
                  <div className="landing__historia-copia">
                    <span className="landing__historia-numero" aria-hidden="true">
                      {paso.numero}
                    </span>
                    <h3>{paso.titulo}</h3>
                    <p>{paso.texto}</p>
                  </div>
                </li>
              ))}
            </ol>
            <a className="landing__cta landing__cta--bloque" href="#registro">
              Quiero empezar ahora
            </a>
          </div>
        </section>

        <section className="landing__bloque" id="ventajas">
          <div className="landing__ancho">
            <p className="landing__etiqueta">Por qué conviene</p>
            <h2>Lo que recuperas al usarla.</h2>
            <ul className="landing__ganancias">
              {GANANCIAS.map((item) => (
                <li key={item.titulo} className="landing__ganancia">
                  <HuecoImagen
                    variante="paso"
                    etiqueta={item.imagen}
                    ayuda={item.ayuda}
                  />
                  <h3>{item.titulo}</h3>
                  <p>{item.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing__bloque landing__bloque--suave" id="voces">
          <div className="landing__ancho">
            <p className="landing__etiqueta">Quienes ya agendan así</p>
            <h2>No es teoría. Es el día a día.</h2>
            <ul className="landing__voces-visual">
              {VOCES.map((voz) => (
                <li key={voz.quien}>
                  <HuecoImagen
                    variante="avatar"
                    etiqueta={voz.imagen}
                    ayuda="Retrato cuadrado"
                  />
                  <blockquote>
                    <p>«{voz.cita}»</p>
                    <footer>{voz.quien}</footer>
                  </blockquote>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing__bloque" id="precio">
          <div className="landing__ancho landing__precio-caja">
            <p className="landing__etiqueta">Precio claro</p>
            <h2>Un solo precio. Sin sorpresas.</h2>
            <HuecoImagen
              variante="precio"
              etiqueta="Foto: día lleno de citas"
              ayuda="Agenda del día · horizontal"
            />
            <p className="landing__precio-grande">
              $25.000
              <span>/mes</span>
            </p>
            <p className="landing__bajada">
              Sin comisión. Trimestre $90.000 · semestre $180.000 · año $360.000.
            </p>
            <p className="landing__nota">
              Prueba 8 días gratis. Si no te convence, no pagas nada.
            </p>
            <a className="landing__cta" href="#registro">Probar 8 días gratis</a>
          </div>
        </section>

        <section className="landing__bloque landing__bloque--suave" id="preguntas">
          <div className="landing__ancho landing__faq landing__faq--simple">
            <p className="landing__etiqueta">Antes de decidir</p>
            <h2>Preguntas que todos hacen</h2>
            {PREGUNTAS.map((item) => (
              <details key={item.pregunta}>
                <summary>{item.pregunta}</summary>
                <p>{item.respuesta}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="landing__registro" id="registro">
          <div className="landing__ancho landing__registro-stack">
            <div>
              <p className="landing__etiqueta">Empieza hoy</p>
              <h2>Activa tus 8 días gratis.</h2>
              <p className="landing__bajada">
                Negocio, correo, WhatsApp y contraseña. En minutos tienes tu enlace.
              </p>
              <p className="landing__entrar">
                ¿Ya tienes cuenta? <Link to={RUTAS_ADMIN.login}>Entrar al panel</Link>
              </p>
            </div>

            {creado ? (
              <div className="landing__listo">
                <h3>Listo. Sigue con tu marca.</h3>
                <p>
                  {creado.marca.nombreComercial} tiene {creado.prueba.dias} días gratis,
                  hasta {creado.prueba.venceEn}.
                </p>
                <Link className="landing__cta landing__cta--ancho" to={RUTAS_ADMIN.configuracionMarca}>
                  Ir al paso 2: tu marca
                </Link>
              </div>
            ) : (
              <form className="landing__form" onSubmit={registrar}>
                <h3 className="landing__form-titulo">Tu prueba empieza ahora</h3>
                <CampoFormulario etiqueta="Nombre de tu negocio" id="reg-nombre" requerido>
                  <InputTexto
                    id="reg-nombre"
                    capitalizar="palabras"
                    value={form.nombre_comercial}
                    placeholder="Luna Studio"
                    onChange={(e) => actualizar('nombre_comercial', e.target.value)}
                    required
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Tu correo" id="reg-correo" requerido>
                  <input
                    id="reg-correo"
                    type="email"
                    autoComplete="email"
                    value={form.admin_correo}
                    placeholder="tu@correo.com"
                    onChange={(e) => actualizar('admin_correo', e.target.value)}
                    required
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="País" id="reg-indicativo" requerido>
                  <select
                    id="reg-indicativo"
                    value={form.codigo_pais}
                    onChange={(e) => actualizar('codigo_pais', e.target.value)}
                    required
                  >
                    <option value="">Elige el país</option>
                    {INDICATIVOS_PAIS.map((pais) => (
                      <option key={pais.codigo} value={pais.codigo}>
                        {pais.nombre} +{pais.codigo}
                      </option>
                    ))}
                  </select>
                </CampoFormulario>
                <CampoFormulario etiqueta="WhatsApp (ahí te llegan las citas)" id="reg-whatsapp" requerido>
                  <input
                    id="reg-whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.whatsapp}
                    placeholder="3001234567"
                    onChange={(e) => actualizar('whatsapp', e.target.value)}
                    required
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Contraseña (mín. 8)" id="reg-pass" requerido>
                  <CampoContrasena
                    id="reg-pass"
                    autoComplete="new-password"
                    minLength={8}
                    value={form.admin_contrasena}
                    onChange={(e) => actualizar('admin_contrasena', e.target.value)}
                    placeholder="Crea tu contraseña"
                    required
                  />
                </CampoFormulario>
                {error && <p className="landing__error" role="alert">{error}</p>}
                <button type="submit" className="landing__cta landing__cta--ancho" disabled={enviando}>
                  {enviando ? 'Creando…' : 'Activar mis 8 días gratis'}
                </button>
                <p className="landing__nota">
                  Sin tarjeta.
                  {' '}
                  <Link to={RUTAS_PUBLICAS.condiciones}>Condiciones</Link>
                </p>
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className="landing__pie">
        <div className="landing__ancho">
          <strong>Agenda</strong>
          <p>8 días gratis. Luego $25.000 al mes · sin comisión.</p>
          <Link to={RUTAS_PUBLICAS.condiciones}>Condiciones y acceso</Link>
        </div>
      </footer>
    </div>
  );
}
