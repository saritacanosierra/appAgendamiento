import { API_BASE_URL, EVENTO_TOKEN_CAMBIADO } from '../constantes';
import {
  guardarTokenMarca,
  guardarTokenPlataforma,
  obtenerTokenMarca,
  obtenerTokenPlataforma,
} from './tokenSesion';

type ContextoAuth = 'marca' | 'plataforma';

interface OpcionesPeticion extends RequestInit {
  autenticado?: boolean;
  contexto?: ContextoAuth;
  headers?: HeadersInit;
}

interface RespuestaApi<T = unknown> {
  exito: boolean;
  mensaje?: string;
  datos?: T;
  errores?: Record<string, string>;
}

export class ErrorApi extends Error {
  datos?: RespuestaApi;
  codigoHttp?: number;
  conflictoPlataforma?: boolean;
  causa?: unknown;

  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ErrorApi';
  }
}

function esConflictoSesionPlataforma(mensaje: unknown): boolean {
  const texto = String(mensaje ?? '').toLowerCase();
  return (
    texto.includes('superadministradores')
    || texto.includes('panel /plataforma')
    || texto.includes('sesion es de plataforma')
  );
}

function notificarConflictoSesionPlataforma(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(EVENTO_TOKEN_CAMBIADO, { detail: { conflictoPlataforma: true } })
  );
}

function crearRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `web-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function cabecerasRequestId(extra: Record<string, string> = {}): Record<string, string> {
  return {
    'X-Request-Id': crearRequestId(),
    ...extra,
  };
}

function aplicarTokenRotado(respuesta: Response, contexto: ContextoAuth = 'marca'): void {
  const nuevoToken = respuesta.headers.get('X-Nuevo-Token');
  if (!nuevoToken) return;

  if (contexto === 'plataforma') {
    guardarTokenPlataforma(nuevoToken);
  } else {
    guardarTokenMarca(nuevoToken);
  }
}

function errorDeRed(err: unknown): ErrorApi | null {
  const texto = String((err as Error)?.message || err || '');
  if (
    (err as Error)?.name === 'TypeError'
    || /failed to fetch|networkerror|load failed|network request failed/i.test(texto)
  ) {
    const error = new ErrorApi(
      'No hubo conexion con el servidor. Revisa tu internet, espera unos segundos '
      + '(el API en Render a veces despierta lento) y vuelve a intentar. '
      + 'Si el sitio muestra aviso de certificado SSL, espera a que Imagina termine el SSL.'
    );
    error.causa = err;
    error.codigoHttp = 0;
    return error;
  }
  return null;
}

const VIGENCIA_CATALOGO_MS = 15_000;
const MAX_CATALOGO = 50;
// Solo catalogo publico. Disponibilidad y confirmaciones siempre se piden de nuevo.
const RUTA_CATALOGO = /^\/(marcas\/slug\/[^/?]+|marcas\/\d+\/(servicios|estilistas|portafolio|blog|carrusel-inicio|galeria|galeria\/inicio|galeria\/catalogo)|publicidad\/(inicio|blog))(\?|$)/;

const lecturasEnCurso = new Map<string, Promise<RespuestaApi>>();
const catalogoGuardado = new Map<string, { vence: number; respuesta: RespuestaApi }>();

function copiar<T>(valor: T): T {
  return typeof structuredClone === 'function' ? structuredClone(valor) : JSON.parse(JSON.stringify(valor));
}

function olvidarLecturas(): void {
  lecturasEnCurso.clear();
  catalogoGuardado.clear();
}

export async function peticionApi<T = unknown>(
  ruta: string,
  opciones: OpcionesPeticion = {}
): Promise<RespuestaApi<T>> {
  const metodo = (opciones.method ?? 'GET').toUpperCase();
  if (metodo !== 'GET') {
    olvidarLecturas();
    return ejecutarPeticion<T>(ruta, opciones).finally(olvidarLecturas);
  }
  if (opciones.headers || opciones.signal) return ejecutarPeticion<T>(ruta, opciones);

  const publica = opciones.autenticado === false;
  const contexto = opciones.contexto ?? 'marca';
  // La clave incluye el token: dos sesiones nunca comparten una respuesta.
  const token = publica ? '' : (contexto === 'plataforma' ? obtenerTokenPlataforma() : obtenerTokenMarca()) ?? '';
  const clave = `${publica ? 'publica' : contexto}|${token}|${ruta}`;
  const esCatalogo = publica && RUTA_CATALOGO.test(ruta);

  if (esCatalogo) {
    const guardada = catalogoGuardado.get(clave);
    if (guardada && guardada.vence > Date.now()) return copiar(guardada.respuesta) as RespuestaApi<T>;
  }

  let enCurso = lecturasEnCurso.get(clave);
  if (!enCurso) {
    const nueva: Promise<RespuestaApi> = ejecutarPeticion(ruta, opciones)
      .then((respuesta) => {
        if (esCatalogo && lecturasEnCurso.get(clave) === nueva) {
          if (catalogoGuardado.size >= MAX_CATALOGO) catalogoGuardado.clear();
          catalogoGuardado.set(clave, { vence: Date.now() + VIGENCIA_CATALOGO_MS, respuesta });
        }
        return respuesta;
      })
      .finally(() => {
        if (lecturasEnCurso.get(clave) === nueva) lecturasEnCurso.delete(clave);
      });
    lecturasEnCurso.set(clave, nueva);
    enCurso = nueva;
  }
  return copiar(await enCurso) as RespuestaApi<T>;
}

async function ejecutarPeticion<T = unknown>(
  ruta: string,
  opciones: OpcionesPeticion = {}
): Promise<RespuestaApi<T>> {
  const contexto = opciones.contexto ?? 'marca';
  const url = ruta.startsWith('http') ? ruta : `${API_BASE_URL}${ruta}`;
  const requiereAuth = opciones.autenticado !== false;
  const token = contexto === 'plataforma' ? obtenerTokenPlataforma() : obtenerTokenMarca();

  const esLectura = (opciones.method ?? 'GET').toUpperCase() === 'GET' && opciones.body == null;
  const cabeceras: Record<string, string> = {
    Accept: 'application/json',
    ...(requiereAuth && token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opciones.headers as Record<string, string> | undefined),
  };

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      credentials: 'include',
      // En lecturas el servidor asigna el X-Request-Id. Sin cabeceras extra,
      // el navegador se ahorra la consulta previa de CORS.
      headers: esLectura
        ? cabeceras
        : cabecerasRequestId({ 'Content-Type': 'application/json', ...cabeceras }),
      ...opciones,
    });
  } catch (err) {
    throw errorDeRed(err) || err;
  }

  aplicarTokenRotado(respuesta, contexto);

  const datos = await respuesta.json().catch(() => ({
    exito: false,
    mensaje: [429, 502, 503, 504].includes(respuesta.status)
      ? 'El servidor esta ocupado. Intenta de nuevo en un momento.'
      : 'Respuesta invalida del servidor.',
  })) as RespuestaApi<T>;

  if (!respuesta.ok) {
    const error = new ErrorApi(datos.mensaje || 'Error en la peticion');
    error.datos = datos;
    error.codigoHttp = respuesta.status;
    if (respuesta.status === 403 && esConflictoSesionPlataforma(datos.mensaje)) {
      error.conflictoPlataforma = true;
      notificarConflictoSesionPlataforma();
    }
    throw error;
  }

  return datos;
}

export async function obtenerEstadoApi() {
  return peticionApi('/estado', { autenticado: false });
}

export async function peticionPublica<T = unknown>(ruta: string, opciones: OpcionesPeticion = {}) {
  return peticionApi<T>(ruta, { ...opciones, autenticado: false });
}

export async function peticionPublicaFormData(ruta: string, formData: FormData, method = 'POST') {
  const url = ruta.startsWith('http') ? ruta : `${API_BASE_URL}${ruta}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      method,
      credentials: 'include',
      headers: cabecerasRequestId({
        Accept: 'application/json',
      }),
      body: formData,
    });
  } catch (err) {
    throw errorDeRed(err) || err;
  }

  const datos = await respuesta.json().catch(() => ({
    exito: false,
    mensaje: 'Respuesta invalida del servidor.',
  })) as RespuestaApi;

  if (!respuesta.ok) {
    const error = new ErrorApi(datos.mensaje || 'Error en la peticion');
    error.datos = datos;
    error.codigoHttp = respuesta.status;
    throw error;
  }

  return datos;
}

export async function peticionAdmin<T = unknown>(ruta: string, opciones: OpcionesPeticion = {}) {
  return peticionApi<T>(ruta, { ...opciones, autenticado: true, contexto: 'marca' });
}

export async function peticionPlataforma<T = unknown>(ruta: string, opciones: OpcionesPeticion = {}) {
  return peticionApi<T>(ruta, { ...opciones, autenticado: true, contexto: 'plataforma' });
}

export async function peticionAdminFormData(ruta: string, formData: FormData, method = 'POST') {
  const url = ruta.startsWith('http') ? ruta : `${API_BASE_URL}${ruta}`;
  const token = obtenerTokenMarca();

  const respuesta = await fetch(url, {
    method,
    credentials: 'include',
    headers: cabecerasRequestId({
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    body: formData,
  });

  aplicarTokenRotado(respuesta, 'marca');

  const datos = await respuesta.json().catch(() => ({
    exito: false,
    mensaje: 'Respuesta invalida del servidor.',
  })) as RespuestaApi;

  if (!respuesta.ok) {
    const error = new ErrorApi(datos.mensaje || 'Error en la peticion');
    error.datos = datos;
    error.codigoHttp = respuesta.status;
    if (respuesta.status === 403 && esConflictoSesionPlataforma(datos.mensaje)) {
      error.conflictoPlataforma = true;
      notificarConflictoSesionPlataforma();
    }
    throw error;
  }

  return datos;
}

export async function peticionPlataformaFormData(ruta: string, formData: FormData, method = 'POST') {
  const url = ruta.startsWith('http') ? ruta : `${API_BASE_URL}${ruta}`;
  const token = obtenerTokenPlataforma();

  const respuesta = await fetch(url, {
    method,
    credentials: 'include',
    headers: cabecerasRequestId({
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    body: formData,
  });

  aplicarTokenRotado(respuesta, 'plataforma');

  const datos = await respuesta.json().catch(() => ({
    exito: false,
    mensaje: 'Respuesta invalida del servidor.',
  })) as RespuestaApi;

  if (!respuesta.ok) {
    const error = new ErrorApi(datos.mensaje || 'Error en la peticion');
    error.datos = datos;
    error.codigoHttp = respuesta.status;
    throw error;
  }

  return datos;
}

export async function subirImagenAdmin(carpeta: string, archivo: Blob) {
  const formData = new FormData();
  formData.append('archivo', archivo);
  const respuesta = await peticionAdminFormData(`/admin/subidas/${carpeta}`, formData);
  return respuesta.datos;
}
