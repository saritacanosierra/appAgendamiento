import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  cifrarSecreto,
  descifrarSecreto,
  secretoEstaCifrado,
} from '../../src/utilidades/cifradoSecretos.js';

describe('cifradoSecretos', () => {
  const previa = process.env.CLAVE_SECRETA_SESION;

  before(() => {
    process.env.CLAVE_SECRETA_SESION = 'clave-test-unitaria-correo-marca';
  });

  after(() => {
    if (previa === undefined) delete process.env.CLAVE_SECRETA_SESION;
    else process.env.CLAVE_SECRETA_SESION = previa;
  });

  it('cifra y descifra una contraseña SMTP', () => {
    const cifrado = cifrarSecreto('app-password-gmail');
    assert.equal(secretoEstaCifrado(cifrado), true);
    assert.notEqual(cifrado, 'app-password-gmail');
    assert.equal(descifrarSecreto(cifrado), 'app-password-gmail');
  });

  it('no vuelve a cifrar un valor ya cifrado', () => {
    const uno = cifrarSecreto('secreto');
    const dos = cifrarSecreto(uno);
    assert.equal(uno, dos);
  });

  it('deja pasar texto plano al descifrar (migración)', () => {
    assert.equal(descifrarSecreto('plano-viejo'), 'plano-viejo');
  });
});
