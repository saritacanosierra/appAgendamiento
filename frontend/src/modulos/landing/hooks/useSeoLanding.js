import { useEffect } from 'react';
import {
  DESCRIPCION_SEO,
  IMAGEN_COMPARTIR,
  ALT_COMPARTIR,
  PREGUNTAS,
  TITULO_SEO,
} from '../datos/contenidoLanding';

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

export function useSeoLanding() {
  useEffect(() => {
    const tituloPrevio = document.title;
    const restaurar = [
      fijarMeta('description', DESCRIPCION_SEO),
      fijarMeta('og:title', TITULO_SEO, true),
      fijarMeta('og:description', DESCRIPCION_SEO, true),
      fijarMeta('og:type', 'website', true),
      fijarMeta('og:locale', 'es_CO', true),
      fijarMeta('og:url', `${window.location.origin}/`, true),
      fijarMeta('og:image', IMAGEN_COMPARTIR, true),
      fijarMeta('og:image:alt', ALT_COMPARTIR, true),
      fijarMeta('twitter:card', 'summary_large_image'),
      fijarMeta('twitter:title', TITULO_SEO),
      fijarMeta('twitter:description', DESCRIPCION_SEO),
      fijarMeta('twitter:image', IMAGEN_COMPARTIR),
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
