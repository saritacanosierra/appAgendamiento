import { ConfiguracionRepositorio } from '../repositorios/configuracionRepositorio.js';
import { relojEnZona } from './horarios.js';
import { zonaHorariaDeFila } from './zonasPais.js';

export function corteDeFila(fila, ahora = new Date()) {
  const zona = zonaHorariaDeFila(fila);
  const reloj = relojEnZona(zona, ahora);
  return { zona, fecha: reloj.fecha, hora: reloj.hora };
}

export async function corteDeMarcaId(marcaId, ahora = new Date()) {
  if (!marcaId) return null;
  const repo = new ConfiguracionRepositorio();
  const json = await repo.obtenerConfiguracionJson(marcaId);
  return corteDeFila({ configuracion_json: json }, ahora);
}
