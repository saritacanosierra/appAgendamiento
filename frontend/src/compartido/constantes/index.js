import { conBarraFinal } from '../utilidades/rutasApp';

function resolverApiBaseUrl() {
  const configurada = import.meta.env.VITE_API_URL?.trim();
  if (configurada) return configurada.replace(/\/$/, '');
  if (import.meta.env.DEV) return '/api';
  return '/_/backend/api';
}

export const API_BASE_URL = resolverApiBaseUrl();

export const CLAVE_TOKEN_SESION = 'spa_unas_token';
export const CLAVE_TOKEN_MARCA = 'spa_unas_token_marca';
export const CLAVE_TOKEN_PLATAFORMA = 'spa_unas_token_plataforma';
export const CLAVE_IMPERSONACION = 'spa_unas_impersonando';
export const EVENTO_TOKEN_CAMBIADO = 'spa-unas:token-cambiado';

export const RUTAS_PUBLICAS = {
  condiciones: conBarraFinal('/condiciones'),
  usoDatos: conBarraFinal('/uso-de-datos'),
  inicioMarca: (slug) => conBarraFinal(`/m/${slug}`),
  citas: (slug) => conBarraFinal(`/m/${slug}/citas`),
  reservar: (slug) => conBarraFinal(`/m/${slug}/reservar`),
  galeria: (slug) => conBarraFinal(`/m/${slug}/galeria`),
  equipo: (slug) => conBarraFinal(`/m/${slug}/equipo`),
  blog: (slug) => conBarraFinal(`/m/${slug}/blog`),
  blogPublicacion: (slug, slugPublicacion) => conBarraFinal(`/m/${slug}/blog/${slugPublicacion}`),
  confirmacion: (slug, codigo) => conBarraFinal(`/m/${slug}/confirmacion/${codigo}`),
  confirmar: (slug, codigo) => conBarraFinal(`/m/${slug}/confirmar/${codigo}`),
  miCita: (slug) => conBarraFinal(`/m/${slug}/mi-cita`),
};

export const RUTAS_ADMIN = {
  login: conBarraFinal('/admin'),
  panel: conBarraFinal('/admin/panel'),
  agenda: conBarraFinal('/admin/agenda'),
  atencion: conBarraFinal('/admin/atencion'),
  reportes: conBarraFinal('/admin/reportes'),
  clientes: conBarraFinal('/admin/clientes'),
  servicios: conBarraFinal('/admin/servicios'),
  blog: conBarraFinal('/admin/blog'),
  galeria: conBarraFinal('/admin/galeria'),
  equipo: conBarraFinal('/admin/equipo'),
  carruselInicio: conBarraFinal('/admin/carrusel-inicio'),
  configuracionMarca: conBarraFinal('/admin/configuracion-marca'),
  configuracionGoogleCalendar: `${conBarraFinal('/admin/configuracion-marca')}#google-calendar`,
  atencionCita: (citaId, fecha) => {
    const params = new URLSearchParams();
    if (fecha) params.set('fecha', fecha);
    if (citaId != null) params.set('cita', String(citaId));
    const query = params.toString();
    return query ? `${conBarraFinal('/admin/atencion')}?${query}` : conBarraFinal('/admin/atencion');
  },
};

export const RUTAS_PLATAFORMA = {
  login: conBarraFinal('/plataforma'),
  panel: conBarraFinal('/plataforma/panel'),
  marcas: conBarraFinal('/plataforma/marcas'),
  reportes: conBarraFinal('/plataforma/reportes'),
  publicidad: conBarraFinal('/plataforma/publicidad'),
  blog: conBarraFinal('/plataforma/blog'),
  cobros: conBarraFinal('/plataforma/cobros'),
  correo: conBarraFinal('/plataforma/correo'),
  perfil: conBarraFinal('/plataforma/perfil'),
  editarMarca: (id) => conBarraFinal(`/plataforma/marcas/${id}`),
};

export const ESTADOS_CITA = {
  pendiente: 'Pendiente',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
  completada: 'Completada',
};

export const CANCELADA_POR_ETIQUETAS = {
  admin: 'Admin',
  cliente: 'Cliente',
  inasistencia: 'No asistio',
};

export const INDICATIVOS_PAIS = [
  { codigo: '57', nombre: 'Colombia', zonas: [{ id: 'America/Bogota', etiqueta: 'Colombia' }] },
  {
    codigo: '52',
    nombre: 'México',
    zonas: [
      { id: 'America/Mexico_City', etiqueta: 'Centro' },
      { id: 'America/Cancun', etiqueta: 'Quintana Roo' },
      { id: 'America/Mazatlan', etiqueta: 'Pacífico' },
      { id: 'America/Tijuana', etiqueta: 'Pacífico norte' },
      { id: 'America/Hermosillo', etiqueta: 'Sonora' },
      { id: 'America/Chihuahua', etiqueta: 'Chihuahua' },
    ],
  },
  {
    codigo: '1',
    nombre: 'Estados Unidos y Canadá',
    zonas: [
      { id: 'America/New_York', etiqueta: 'Este' },
      { id: 'America/Chicago', etiqueta: 'Centro' },
      { id: 'America/Denver', etiqueta: 'Montaña' },
      { id: 'America/Los_Angeles', etiqueta: 'Pacífico' },
      { id: 'America/Toronto', etiqueta: 'Toronto' },
      { id: 'America/Vancouver', etiqueta: 'Vancouver' },
    ],
  },
  { codigo: '54', nombre: 'Argentina', zonas: [{ id: 'America/Argentina/Buenos_Aires', etiqueta: 'Argentina' }] },
  {
    codigo: '56',
    nombre: 'Chile',
    zonas: [
      { id: 'America/Santiago', etiqueta: 'Chile continental' },
      { id: 'Pacific/Easter', etiqueta: 'Isla de Pascua' },
    ],
  },
  { codigo: '51', nombre: 'Perú', zonas: [{ id: 'America/Lima', etiqueta: 'Perú' }] },
  { codigo: '58', nombre: 'Venezuela', zonas: [{ id: 'America/Caracas', etiqueta: 'Venezuela' }] },
  {
    codigo: '593',
    nombre: 'Ecuador',
    zonas: [
      { id: 'America/Guayaquil', etiqueta: 'Ecuador continental' },
      { id: 'Pacific/Galapagos', etiqueta: 'Galápagos' },
    ],
  },
  { codigo: '507', nombre: 'Panamá', zonas: [{ id: 'America/Panama', etiqueta: 'Panamá' }] },
  { codigo: '506', nombre: 'Costa Rica', zonas: [{ id: 'America/Costa_Rica', etiqueta: 'Costa Rica' }] },
  { codigo: '502', nombre: 'Guatemala', zonas: [{ id: 'America/Guatemala', etiqueta: 'Guatemala' }] },
  { codigo: '503', nombre: 'El Salvador', zonas: [{ id: 'America/El_Salvador', etiqueta: 'El Salvador' }] },
  { codigo: '504', nombre: 'Honduras', zonas: [{ id: 'America/Tegucigalpa', etiqueta: 'Honduras' }] },
  { codigo: '505', nombre: 'Nicaragua', zonas: [{ id: 'America/Managua', etiqueta: 'Nicaragua' }] },
  {
    codigo: '34',
    nombre: 'España',
    zonas: [
      { id: 'Europe/Madrid', etiqueta: 'Península' },
      { id: 'Atlantic/Canary', etiqueta: 'Canarias' },
    ],
  },
];

export function zonasDePais(codigo) {
  const pais = INDICATIVOS_PAIS.find((item) => item.codigo === String(codigo ?? ''));
  return pais?.zonas ?? [];
}

export function zonaPorDefecto(codigo) {
  return zonasDePais(codigo)[0]?.id ?? 'America/Bogota';
}

export const VARIABLES_MARCA_DEFECTO = {
  colorPrincipal: '#FF93AD',
  colorSecundario: '#E8DCC8',
  colorAcento: '#5E6B4E',
  colorFondo: '#FFFFFF',
  colorTexto: '#1A1A1A',
};
