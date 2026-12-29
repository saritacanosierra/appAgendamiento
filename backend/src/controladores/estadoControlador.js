import { entorno, baseDatos as cfgBd, almacenamientoImagenes } from '../configuracion/entorno.js';
import { verificarConexion } from '../configuracion/baseDatos.js';
import { almacenamientoS3Habilitado } from '../servicios/almacenamientoArchivosServicio.js';
import { respuestaExito } from '../utilidades/respuestaJson.js';
import { formatear, ahora } from '../utilidades/fechaHora.js';
import { crearCache } from '../utilidades/cacheLecturas.js';

// Muchas consultas de salud seguidas comparten una sola verificacion.
const cacheEstado = crearCache({ ttlMs: 5_000, max: 1, prefijo: 'cache:estado' });

function diagnosticoBd() {
  return {
    host: cfgBd.host,
    puerto: cfgBd.port,
    nombre: cfgBd.database,
    usuario: cfgBd.user,
    ssl: Boolean(cfgBd.ssl),
  };
}

function diagnosticoAlmacenamiento() {
  const s3 = almacenamientoS3Habilitado();
  return {
    modo: s3 ? 's3' : 'local',
    pedido: almacenamientoImagenes.modo,
    bucket: almacenamientoImagenes.bucket || null,
    endpoint: almacenamientoImagenes.endpoint || null,
    publico: almacenamientoImagenes.publicUrlBase || null,
    tieneLlaves: Boolean(
      almacenamientoImagenes.accessKeyId && almacenamientoImagenes.secretAccessKey
    ),
  };
}

export async function estado(req, res) {
  const esProduccion = entorno.nodeEnv === 'produccion';

  const baseDatos = await cacheEstado.obtener('bd', async () => {
    try {
      return await verificarConexion();
    } catch (err) {
      return { conectada: false, mensaje: `No conectada: ${err.message}` };
    }
  });

  const operativa = Boolean(baseDatos.conectada);

  if (esProduccion) {
    return respuestaExito(res, {
      aplicacion: 'Spa Unas API',
      version: '1.0.0-fase2-node',
      operativa,
      // Sin secretos: ayuda a validar que Render tiene host/puerto/ssl correctos.
      base_datos: {
        ...baseDatos,
        config: diagnosticoBd(),
      },
      almacenamiento: diagnosticoAlmacenamiento(),
    }, operativa ? 'API operativa' : 'API con problemas');
  }

  return respuestaExito(res, {
    aplicacion: 'Spa Unas API',
    version: '1.0.0-fase2-node',
    entorno: entorno.nodeEnv,
    runtime: 'Node.js',
    fecha_servidor: formatear(ahora()),
    base_datos: {
      ...baseDatos,
      config: diagnosticoBd(),
    },
    almacenamiento: diagnosticoAlmacenamiento(),
  }, 'API operativa');
}
