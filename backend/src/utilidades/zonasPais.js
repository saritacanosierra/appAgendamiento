export const ZONA_HORARIA_DEFECTO = 'America/Bogota';

const PAISES = [
  { codigo: '57', zonas: [{ id: 'America/Bogota', etiqueta: 'Colombia' }] },
  {
    codigo: '52',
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
    zonas: [
      { id: 'America/New_York', etiqueta: 'Este' },
      { id: 'America/Chicago', etiqueta: 'Centro' },
      { id: 'America/Denver', etiqueta: 'Montaña' },
      { id: 'America/Los_Angeles', etiqueta: 'Pacífico' },
      { id: 'America/Toronto', etiqueta: 'Toronto' },
      { id: 'America/Vancouver', etiqueta: 'Vancouver' },
    ],
  },
  { codigo: '54', zonas: [{ id: 'America/Argentina/Buenos_Aires', etiqueta: 'Argentina' }] },
  {
    codigo: '56',
    zonas: [
      { id: 'America/Santiago', etiqueta: 'Chile continental' },
      { id: 'Pacific/Easter', etiqueta: 'Isla de Pascua' },
    ],
  },
  { codigo: '51', zonas: [{ id: 'America/Lima', etiqueta: 'Perú' }] },
  { codigo: '58', zonas: [{ id: 'America/Caracas', etiqueta: 'Venezuela' }] },
  {
    codigo: '593',
    zonas: [
      { id: 'America/Guayaquil', etiqueta: 'Ecuador continental' },
      { id: 'Pacific/Galapagos', etiqueta: 'Galápagos' },
    ],
  },
  { codigo: '507', zonas: [{ id: 'America/Panama', etiqueta: 'Panamá' }] },
  { codigo: '506', zonas: [{ id: 'America/Costa_Rica', etiqueta: 'Costa Rica' }] },
  { codigo: '502', zonas: [{ id: 'America/Guatemala', etiqueta: 'Guatemala' }] },
  { codigo: '503', zonas: [{ id: 'America/El_Salvador', etiqueta: 'El Salvador' }] },
  { codigo: '504', zonas: [{ id: 'America/Tegucigalpa', etiqueta: 'Honduras' }] },
  { codigo: '505', zonas: [{ id: 'America/Managua', etiqueta: 'Nicaragua' }] },
  {
    codigo: '34',
    zonas: [
      { id: 'Europe/Madrid', etiqueta: 'Península' },
      { id: 'Atlantic/Canary', etiqueta: 'Canarias' },
    ],
  },
];

function leerJson(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function zonasDeCodigo(codigo) {
  const limpio = String(codigo ?? '').replace(/\D+/g, '');
  const pais = PAISES.find((item) => item.codigo === limpio);
  return pais?.zonas ?? [{ id: ZONA_HORARIA_DEFECTO, etiqueta: 'Colombia' }];
}

export function zonaPorDefecto(codigo) {
  return zonasDeCodigo(codigo)[0].id;
}

export function zonaValida(codigo, zona) {
  return zonasDeCodigo(codigo).some((item) => item.id === zona);
}

export function resolverZonaGuardada(codigo, zonaPedida, zonaActual) {
  const lista = zonasDeCodigo(codigo);
  if (zonaPedida) {
    if (lista.some((item) => item.id === zonaPedida)) return { zona: zonaPedida };
    return { error: 'Esa zona horaria no corresponde al pais elegido.' };
  }
  if (zonaActual && lista.some((item) => item.id === zonaActual)) return { zona: zonaActual };
  return { zona: lista[0].id };
}

export function zonaHorariaDeFila(fila) {
  const config = leerJson(fila?.configuracion_json);
  const codigo = String(config?.whatsapp_api?.codigo_pais ?? '').replace(/\D+/g, '');
  const guardada = typeof config.zona_horaria === 'string' ? config.zona_horaria : '';
  const lista = codigo ? zonasDeCodigo(codigo) : [{ id: ZONA_HORARIA_DEFECTO, etiqueta: 'Colombia' }];
  if (guardada && lista.some((item) => item.id === guardada)) return guardada;
  if (codigo) return lista[0].id;
  return ZONA_HORARIA_DEFECTO;
}
