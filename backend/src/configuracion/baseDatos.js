import mysql from 'mysql2/promise';
import { baseDatos } from './entorno.js';

/** Pool de conexiones MySQL con prepared statements. */
export const pool = mysql.createPool(baseDatos);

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
