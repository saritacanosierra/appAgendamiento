import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RegistroMarcaServicio } from '../../src/servicios/registroMarcaServicio.js';

function reposQueNoGuardan() {
  return {
    marcaRepo: {
      slugExiste: async () => {
        throw new Error('No debe buscar el slug');
      },
      crear: async () => {
        throw new Error('No debe crear la marca');
      },
    },
    usuarioRepo: {
      buscarPorCorreo: async () => {
        throw new Error('No debe buscar el correo');
      },
    },
    configRepo: {
      actualizarConfiguracionJson: async () => {
        throw new Error('No debe guardar configuracion');
      },
    },
    suscripcion: {
      iniciarPrueba: async () => {
        throw new Error('No debe iniciar la prueba');
      },
    },
  };
}

describe('RegistroMarcaServicio', () => {
  it('rechaza un registro vacio', async () => {
    const servicio = new RegistroMarcaServicio(reposQueNoGuardan());
    const resultado = await servicio.registrar({});

    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.error, 'Revisa los datos del registro.');
    assert.ok(resultado.errores.nombreComercial);
    assert.ok(resultado.errores.adminCorreo);
    assert.ok(resultado.errores.adminContrasena);
    assert.ok(resultado.errores.whatsapp);
    assert.ok(resultado.errores.codigoPais);
  });

  it('rechaza una contrasena corta y un correo invalido', async () => {
    const servicio = new RegistroMarcaServicio(reposQueNoGuardan());
    const resultado = await servicio.registrar({
      nombre_comercial: 'Luna Nails',
      admin_correo: 'no-es-correo',
      admin_contrasena: '123',
      whatsapp: '3001234567',
      codigo_pais: '57',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.errores.adminCorreo, 'El correo electronico no es valido.');
    assert.equal(resultado.errores.adminContrasena, 'Minimo 8 caracteres.');
  });

  it('rechaza una zona horaria de otro pais', async () => {
    const servicio = new RegistroMarcaServicio({
      ...reposQueNoGuardan(),
      usuarioRepo: {
        buscarPorCorreo: async () => {
          throw new Error('No debe buscar el correo');
        },
      },
    });

    const resultado = await servicio.registrar({
      nombre_comercial: 'Luna Nails',
      admin_correo: 'ana@luna.com',
      admin_contrasena: 'secreto123',
      whatsapp: '3001234567',
      codigo_pais: '57',
      zona_horaria: 'America/Mexico_City',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.match(resultado.error, /no corresponde al pais/);
  });

  it('no crea otra marca si el correo ya tiene cuenta', async () => {
    const servicio = new RegistroMarcaServicio({
      ...reposQueNoGuardan(),
      usuarioRepo: {
        buscarPorCorreo: async (correo) => {
          assert.equal(correo, 'ana@luna.com');
          return { id: 4 };
        },
      },
    });

    const resultado = await servicio.registrar({
      nombre_comercial: 'Luna Nails',
      admin_correo: 'Ana@Luna.com',
      admin_contrasena: 'secreto123',
      whatsapp: '3001234567',
      codigo_pais: '57',
    });

    assert.equal(resultado.codigoHttp, 409);
    assert.equal(resultado.error, 'Ya existe una cuenta con ese correo.');
  });

  it('abre 8 dias de prueba y evita un slug repetido', async () => {
    const slugs = [];
    let configGuardada;
    const servicio = new RegistroMarcaServicio({
      marcaRepo: {
        slugExiste: async (slug) => {
          slugs.push(slug);
          return slug === 'luna-nails';
        },
        crear: async (datos) => {
          assert.equal(datos.slug, 'luna-nails-2');
          assert.equal(datos.whatsapp, '3001234567');
          return 15;
        },
        crearConfiguracionVisual: async (marcaId) => {
          assert.equal(marcaId, 15);
        },
      },
      usuarioRepo: {
        buscarPorCorreo: async () => null,
        crear: async (usuario) => {
          assert.equal(usuario.marcaId, 15);
          assert.equal(usuario.correo, 'ana@luna.com');
          assert.equal(usuario.rol, 'admin');
          assert.ok(usuario.contrasenaHash);
        },
      },
      configRepo: {
        actualizarConfiguracionJson: async (marcaId, json) => {
          assert.equal(marcaId, 15);
          configGuardada = json;
        },
      },
      suscripcion: {
        iniciarPrueba: async (marcaId, dias) => {
          assert.equal(marcaId, 15);
          assert.equal(dias, 8);
          return { venceEn: '2030-01-01' };
        },
      },
    });

    const resultado = await servicio.registrar({
      nombreComercial: 'Luna Nails',
      adminCorreo: 'ana@luna.com',
      adminContrasena: 'secreto123',
      whatsapp: '300 123 4567',
      codigoPais: '57',
    });

    assert.equal(resultado.marca.id, 15);
    assert.equal(resultado.marca.slug, 'luna-nails-2');
    assert.equal(resultado.prueba.dias, 8);
    assert.equal(resultado.prueba.venceEn, '2030-01-01');
    assert.equal(configGuardada.zona_horaria, 'America/Bogota');
    assert.equal(configGuardada.whatsapp_api.codigo_pais, '57');
    assert.deepEqual(slugs, ['luna-nails', 'luna-nails-2']);
  });
});
