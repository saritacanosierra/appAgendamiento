import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { revisarAntispamRegistro } from '../../src/utilidades/antispamRegistro.js';

describe('revisarAntispamRegistro', () => {
  it('deja pasar un registro sin el campo trampa', () => {
    assert.equal(revisarAntispamRegistro({ nombre_comercial: 'Luna' }), null);
  });

  it('rechaza el registro si el campo oculto trae texto', () => {
    const resultado = revisarAntispamRegistro({ empresa_web: 'https://spam.test' });
    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.error, 'No se pudo completar el registro.');
  });

  it('no exige captcha si el servidor no tiene secreto', () => {
    assert.equal(revisarAntispamRegistro({ captcha_token: '' }, { secretoCaptcha: '' }), null);
  });

  it('exige el token cuando el secreto de captcha esta configurado', () => {
    const resultado = revisarAntispamRegistro({}, { secretoCaptcha: 'secreto' });
    assert.equal(resultado.codigoHttp, 422);
    assert.match(resultado.error, /persona/);
  });
});
