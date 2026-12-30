import { useCallback, useEffect, useState } from 'react';
import {
  desuscribirPush,
  obtenerClavePublicaPush,
  suscribirPush,
} from '../servicios/pushAdminServicio';

function urlBase64AUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const salida = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    salida[i] = raw.charCodeAt(i);
  }
  return salida;
}

function pushSoportado() {
  return (
    typeof window !== 'undefined'
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window
  );
}

const ESPERA_MAXIMA_MS = 20_000;

function conEsperaMaxima(promesa, mensaje) {
  let temporizador;
  const limite = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error(mensaje)), ESPERA_MAXIMA_MS);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
}

/**
 * Espera a que este registro quede activo. navigator.serviceWorker.ready no sirve:
 * nunca responde si la pagina se abrio fuera de /admin/ (por ejemplo desde la portada).
 */
function esperarActivacion(registro) {
  if (registro.active) return Promise.resolve();
  const trabajador = registro.installing || registro.waiting;
  const fallo = () => new Error('El navegador no pudo preparar los avisos. Recarga la página e intenta de nuevo.');
  if (!trabajador) return Promise.reject(fallo());

  return new Promise((resolver, rechazar) => {
    const revisar = () => {
      if (trabajador.state === 'activated') {
        trabajador.removeEventListener('statechange', revisar);
        resolver();
      } else if (trabajador.state === 'redundant') {
        trabajador.removeEventListener('statechange', revisar);
        rechazar(fallo());
      }
    };
    trabajador.addEventListener('statechange', revisar);
    revisar();
  });
}

async function registrarServiceWorker() {
  const registro = await navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' });
  await esperarActivacion(registro);
  return registro;
}

function usaOtraClave(suscripcion, clave) {
  const actual = suscripcion.options?.applicationServerKey;
  if (!actual) return false;
  const bytes = new Uint8Array(actual);
  return bytes.length !== clave.length || bytes.some((b, i) => b !== clave[i]);
}

function mensajeError(err) {
  if (err?.name === 'AbortError' || err?.name === 'NotAllowedError') {
    return 'Este navegador no permitió activar los avisos. Prueba en Chrome, sin modo incógnito.';
  }
  return err?.message || 'No se pudo activar el aviso en el celular.';
}

let sincronizacionEnCurso = null;

async function sincronizar() {
  const demora = 'La activación tardó demasiado. Revisa tu conexión e intenta de nuevo.';
  const registro = await conEsperaMaxima(registrarServiceWorker(), demora);
  const { clavePublica } = await conEsperaMaxima(obtenerClavePublicaPush(), demora);
  const clave = urlBase64AUint8Array(clavePublica);

  let suscripcion = await conEsperaMaxima(registro.pushManager.getSubscription(), demora);
  if (suscripcion && usaOtraClave(suscripcion, clave)) {
    await conEsperaMaxima(suscripcion.unsubscribe(), demora);
    suscripcion = null;
  }
  if (!suscripcion) {
    suscripcion = await conEsperaMaxima(
      registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave }),
      demora
    );
  }

  await conEsperaMaxima(suscribirPush(suscripcion.toJSON()), demora);
}

export function usePushAdmin({ habilitado = true } = {}) {
  const [estado, setEstado] = useState('idle');
  const [permiso, setPermiso] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied'
  );
  const [error, setError] = useState(null);

  const sincronizarSuscripcion = useCallback(async () => {
    if (!habilitado || !pushSoportado()) {
      setEstado('no_soportado');
      return false;
    }

    if (Notification.permission !== 'granted') {
      setPermiso(Notification.permission);
      setEstado(Notification.permission === 'denied' ? 'denegado' : 'pendiente');
      return false;
    }

    try {
      setError(null);
      setEstado('sincronizando');
      sincronizacionEnCurso ??= sincronizar().finally(() => {
        sincronizacionEnCurso = null;
      });
      await sincronizacionEnCurso;
      setPermiso('granted');
      setEstado('activo');
      return true;
    } catch (err) {
      setError(mensajeError(err));
      setEstado('error');
      return false;
    }
  }, [habilitado]);

  const activar = useCallback(async () => {
    if (!pushSoportado()) {
      setEstado('no_soportado');
      return false;
    }

    try {
      setError(null);
      const resultado = await Notification.requestPermission();
      setPermiso(resultado);
      if (resultado !== 'granted') {
        setEstado(resultado === 'denied' ? 'denegado' : 'pendiente');
        if (resultado !== 'denied') {
          setError('Falta dar permiso. Toca de nuevo y elige «Permitir» en el aviso del navegador.');
        }
        return false;
      }
      return sincronizarSuscripcion();
    } catch (err) {
      setError(err?.message || 'No se pudo pedir permiso de notificaciones.');
      setEstado('error');
      return false;
    }
  }, [sincronizarSuscripcion]);

  const desactivar = useCallback(async () => {
    if (!pushSoportado()) return false;
    try {
      const registro = await navigator.serviceWorker.getRegistration('/admin/');
      const suscripcion = await registro?.pushManager?.getSubscription();
      if (suscripcion) {
        await desuscribirPush(suscripcion.endpoint);
        await suscripcion.unsubscribe();
      }
      setEstado('pendiente');
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!habilitado || !pushSoportado()) return undefined;
    if (Notification.permission === 'granted') {
      sincronizarSuscripcion();
    } else {
      setPermiso(Notification.permission);
      setEstado(Notification.permission === 'denied' ? 'denegado' : 'pendiente');
    }
    return undefined;
  }, [habilitado, sincronizarSuscripcion]);

  return {
    soportado: pushSoportado(),
    estado,
    permiso,
    error,
    activar,
    desactivar,
    sincronizar: sincronizarSuscripcion,
  };
}
