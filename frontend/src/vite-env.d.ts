/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_MEDIA_ORIGIN?: string;
  readonly VITE_PLATAFORMA_HABILITADA?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_GA_MEDICION_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  __AGENDA_BUILD__?: string;
}
