import mysql from 'mysql2/promise';
import { baseDatos } from './entorno.js';

/** Pool de conexiones MySQL con prepared statements. */
export const pool = mysql.createPool(baseDatos);

const ESPERA_COLA_MS = Number(process.env.DB_ESPERA_COLA_MS ?? 10_000);

/** Si el pool esta lleno, nadie espera una conexion indefinidamente. */
export function limitarEsperaEnCola(poolBase, esperaMs = ESPERA_COLA_MS) {
  const original = poolBase.getConnection.bind(poolBase);
  poolBase.getConnection = (cb) => {
    const lleno = poolBase._freeConnections.length === 0
      && poolBase._allConnections.length >= poolBase.config.connectionLimit;
    if (!lleno) return original(cb);

    let vencida = false;
    const temporizador = setTimeout(() => {
      vencida = true;
      cb(new Error('Queue limit: espera agotada por una conexion.'));
    }, esperaMs);

    return original((err, conexion) => {
      clearTimeout(temporizador);
      if (vencida) {
        conexion?.release();
        return;
      }
      cb(err, conexion);
    });
  };
}

limitarEsperaEnCola(pool.pool);

async function intentarPing() {
  const conexion = await pool.getConnection();
  try {
    await conexion.query('SELECT 1');
    return { conectada: true, mensaje: 'Conexion exitosa' };
  } finally {
    conexion.release();
  }
}

export async function verificarConexion() {
  const intentos = 3;
  let ultimoError;
  for (let i = 1; i <= intentos; i += 1) {
    try {
      return await intentarPing();
    } catch (err) {
      ultimoError = err;
      if (i < intentos) {
        await new Promise((r) => setTimeout(r, 400 * i));
      }
    }
  }
  const codigo = ultimoError?.code || ultimoError?.errno || '';
  throw new Error(
    `${ultimoError?.message || 'Error de conexion'}${codigo ? ` [${codigo}]` : ''}`
  );
}
