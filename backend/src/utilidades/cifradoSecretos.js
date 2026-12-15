import crypto from 'crypto';

const PREFIJO = 'enc:v1:';
const ALGORITMO = 'aes-256-gcm';

/**
 * Cifrado AES-256-GCM para secretos de marca (SMTP, etc.).
 * Clave: CORREO_MARCA_CLAVE_CIFRADO o, en su defecto, CLAVE_SECRETA_SESION.
 */
function obtenerClave() {
  const semilla = String(
    process.env.CORREO_MARCA_CLAVE_CIFRADO
    || process.env.CLAVE_SECRETA_SESION
    || ''
  ).trim();
  if (!semilla) {
    throw new Error('Falta CORREO_MARCA_CLAVE_CIFRADO o CLAVE_SECRETA_SESION para cifrar secretos.');
  }
  return crypto.createHash('sha256').update(semilla, 'utf8').digest();
}

export function secretoEstaCifrado(valor) {
  return String(valor || '').startsWith(PREFIJO);
}

export function cifrarSecreto(textoPlano) {
  const plano = String(textoPlano ?? '');
  if (!plano) return '';
  if (secretoEstaCifrado(plano)) return plano;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITMO, obtenerClave(), iv);
  const cifrado = Buffer.concat([cipher.update(plano, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    PREFIJO.slice(0, -1), // "enc:v1"
    iv.toString('base64url'),
    tag.toString('base64url'),
    cifrado.toString('base64url'),
  ].join(':');
}

export function descifrarSecreto(valor) {
  const raw = String(valor ?? '');
  if (!raw) return '';
  if (!secretoEstaCifrado(raw)) return raw;

  const partes = raw.split(':');
  // enc:v1:iv:tag:ciphertext
  if (partes.length !== 5 || partes[0] !== 'enc' || partes[1] !== 'v1') {
    throw new Error('Formato de secreto cifrado invalido.');
  }
  const iv = Buffer.from(partes[2], 'base64url');
  const tag = Buffer.from(partes[3], 'base64url');
  const datos = Buffer.from(partes[4], 'base64url');
  const decipher = crypto.createDecipheriv(ALGORITMO, obtenerClave(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(datos), decipher.final()]).toString('utf8');
}
