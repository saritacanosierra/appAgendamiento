import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolverZonaGuardada,
  zonaHorariaDeFila,
  zonaPorDefecto,
} from '../../src/utilidades/zonasPais.js';
import {
  fechaEsPasada,
  filtrarHorasPasadas,
  minutosHastaInicioCita,
} from '../../src/utilidades/horarios.js';

describe('zona horaria por pais', () => {
  it('usa Colombia cuando no hay pais guardado', () => {
    assert.equal(zonaPorDefecto('57'), 'America/Bogota');
    assert.equal(zonaHorariaDeFila(null), 'America/Bogota');
    assert.equal(zonaHorariaDeFila({ configuracion_json: {} }), 'America/Bogota');
  });

  it('respeta la zona guardada si pertenece al pais', () => {
    const fila = {
      configuracion_json: {
        whatsapp_api: { codigo_pais: '52' },
        zona_horaria: 'America/Tijuana',
      },
    };
    assert.equal(zonaHorariaDeFila(fila), 'America/Tijuana');
  });

  it('ignora una zona de otro pais y cae al indicativo', () => {
    const fila = {
      configuracion_json: {
        whatsapp_api: { codigo_pais: '57' },
        zona_horaria: 'America/Mexico_City',
      },
    };
    assert.equal(zonaHorariaDeFila(fila), 'America/Bogota');
  });

  it('rechaza guardar una zona que no es del pais', () => {
    const resultado = resolverZonaGuardada('57', 'America/Mexico_City', null);
    assert.equal(resultado.error, 'Esa zona horaria no corresponde al pais elegido.');
  });

  it('interpreta el reloj de Bogota y no el del servidor', () => {
    const instante = new Date('2026-12-17T02:30:00Z');
    assert.equal(fechaEsPasada('2026-12-16', 'America/Bogota', instante), false);
    assert.equal(fechaEsPasada('2026-12-15', 'America/Bogota', instante), true);
    assert.equal(
      minutosHastaInicioCita('2026-12-16', '21:30', 'America/Bogota', instante),
      0
    );
    assert.deepEqual(
      filtrarHorasPasadas('2026-12-16', ['21:00', '22:00'], 'America/Bogota', instante),
      ['22:00']
    );
  });
});
