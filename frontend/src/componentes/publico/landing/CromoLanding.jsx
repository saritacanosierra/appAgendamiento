import { Link } from 'react-router-dom';
import { LogoRitual } from '../../../compartido/componentes';
import { RUTAS_ADMIN, RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { registrarEvento } from '../../../modulos/analitica/analitica';
import { ALT_COMPARTIR, WHATSAPP_SOPORTE } from '../../../modulos/landing/datos/contenidoLanding';

const HERO_WEBP = '/imagenes/Menos chats, más citas.webp';
const HERO_PNG = '/imagenes/Menos chats, más citas.png';

function respaldoHero(evento) {
  const img = evento.currentTarget;
  if (img.dataset.respaldo === '1') return;
  img.dataset.respaldo = '1';
  img.src = HERO_PNG;
}

export function BarraLanding() {
  return (
    <header className="landing__barra">
      <div className="landing__ancho landing__barra-interior">
        <LogoRitual variante="completo" a="#inicio" className="landing__marca logo-ritual--barra" />
        <nav className="landing__nav" aria-label="Secciones">
          <a href="#inicio" aria-current="true">Tu agenda</a>
          <a href="#problema">Beneficios</a>
          <a href="#solucion">Tu enlace</a>
          <a href="#metodo">Cómo funciona</a>
          <a href="#preguntas">Preguntas</a>
        </nav>
        <a className="landing__cta" href="#registro" onClick={() => registrarEvento('cta_probar_gratis', { ubicacion: 'barra' })}>Empezar gratis</a>
      </div>
    </header>
  );
}

export function HeroLanding() {
  return (
    <section className="landing__hero" id="inicio">
      <div className="landing__ancho landing__hero-lienzo">
        <div className="landing__hero-marco">
          <div className="landing__hero-foto">
            <h1 className="landing__hero-titulo">Menos chats, más citas</h1>
            <img
              className="landing__hero-fondo"
              src={HERO_WEBP}
              alt={ALT_COMPARTIR}
              decoding="async"
              fetchPriority="high"
              onError={respaldoHero}
            />
          </div>
          <a className="landing__cta landing__hero-cta" href="#registro" onClick={() => registrarEvento('cta_probar_gratis', { ubicacion: 'hero' })}>
            Probar 8 días gratis
            <span aria-hidden="true"> →</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function PieLanding() {
  return (
    <footer className="landing__pie">
      <div className="landing__ancho landing__pie-cuenta">
        <p>¿Ya tienes cuenta?</p>
        <Link className="landing__pie-panel" to={RUTAS_ADMIN.login}>Entra al panel</Link>
      </div>
      <div className="landing__ancho landing__pie-grid">
        <div className="landing__pie-marca">
          <LogoRitual variante="completo" a="#inicio" className="landing__marca landing__marca--pie logo-ritual--pie" />
          <p>Tus clientas reservan con tu enlace. 8 días gratis. Luego $25.000 al mes.</p>
        </div>
        <div>
          <h2>Menú</h2>
          <ul>
            <li><a href="#inicio">Tu agenda</a></li>
            <li><a href="#problema">Beneficios</a></li>
            <li><a href="#solucion">Tu enlace</a></li>
            <li><a href="#metodo">Cómo funciona</a></li>
            <li><a href="#preguntas">Preguntas</a></li>
            <li><a href="#registro">Empezar gratis</a></li>
          </ul>
        </div>
        <div>
          <h2>Información de contacto</h2>
          <p className="landing__pie-dato">
            <span>WhatsApp</span>
            <a href={WHATSAPP_SOPORTE} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>
          </p>
        </div>
        <div>
          <h2>Legal</h2>
          <ul>
            <li><Link to={RUTAS_PUBLICAS.condiciones}>Condiciones y acceso</Link></li>
            <li><Link to={RUTAS_PUBLICAS.usoDatos}>Política de privacidad</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
