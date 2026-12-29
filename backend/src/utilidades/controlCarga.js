/**
 * Piezas para que un pico de uso no agote las conexiones ni la memoria.
 */

const ESPERA_EXTERNA_MS = Number(process.env.ESPERA_SERVICIO_EXTERNO_MS ?? 10_000);

/** Corta llamadas a Google o WhatsApp que se quedan colgadas. */
export function senalEsperaExterna() {
  return AbortSignal.timeout(ESPERA_EXTERNA_MS);
}

export const ESPERA_SERVICIO_EXTERNO_MS = ESPERA_EXTERNA_MS;

/**
 * Permite devolver la conexion al pool apenas termina la transaccion.
 * Despues de liberarla, rollback y release no hacen nada: esa conexion
 * ya puede estar atendiendo otra peticion.
 */
export function conLiberacionTemprana(conexion) {
  let liberada = false;
  const liberar = () => {
    if (liberada) return;
    liberada = true;
    conexion.release();
  };

  return new Proxy(conexion, {
    get(destino, propiedad) {
      if (propiedad === 'release') return liberar;
      if (propiedad === 'rollback') {
        return (...args) => (liberada ? Promise.resolve() : destino.rollback(...args));
      }
      const valor = Reflect.get(destino, propiedad, destino);
      return typeof valor === 'function' ? valor.bind(destino) : valor;
    },
  });
}

/** Como Promise.all(lista.map(fn)), pero con pocas tareas a la vez. */
export async function mapearConLimite(lista, fn, limite = 4) {
  const resultados = Array.from({ length: lista.length });
  let siguiente = 0;

  async function trabajar() {
    while (siguiente < lista.length) {
      const indice = siguiente;
      siguiente += 1;
      resultados[indice] = await fn(lista[indice], indice);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limite, lista.length) }, trabajar));
  return resultados;
}

/** Ejecuta como maximo `limite` tareas a la vez; el resto espera su turno. */
export function crearTurnos(limite) {
  let activas = 0;
  const espera = [];

  return async function enTurno(tarea) {
    if (activas >= limite) {
      await new Promise((resolver) => espera.push(resolver));
    } else {
      activas += 1;
    }
    try {
      return await tarea();
    } finally {
      const siguiente = espera.shift();
      if (siguiente) siguiente();
      else activas -= 1;
    }
  };
}
