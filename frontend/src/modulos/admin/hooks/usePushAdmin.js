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

async function registrarServiceWorker() {
  return navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' });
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
      const registro = await registrarServiceWorker();
      await navigator.serviceWorker.ready;

      const { clavePublica } = await obtenerClavePublicaPush();
      let suscripcion = await registro.pushManager.getSubscription();
      if (!suscripcion) {
        suscripcion = await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64AUint8Array(clavePublica),
        });
      }

      await suscribirPush(suscripcion.toJSON());
      setPermiso('granted');
      setEstado('activo');
      return true;
    } catch (err) {
      setError(err?.message || 'No se pudo activar el aviso en el celular.');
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
      const resultado = await Notification.requestPermission();
      setPermiso(resultado);
      if (resultado !== 'granted') {
        setEstado(resultado === 'denied' ? 'denegado' : 'pendiente');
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
