const ID_MEDICION = import.meta.env.VITE_GA_MEDICION_ID?.trim() ?? '';

export function medicionDisponible() {
  return Boolean(ID_MEDICION);
}

export function iniciarAnalitica() {
  if (!ID_MEDICION || typeof window === 'undefined' || window.__agendaAnalitica) return;
  window.__agendaAnalitica = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', ID_MEDICION, { anonymize_ip: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID_MEDICION)}`;
  document.head.appendChild(script);
}

export function registrarEvento(nombre, params = {}) {
  if (!ID_MEDICION || typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', nombre, params);
}
