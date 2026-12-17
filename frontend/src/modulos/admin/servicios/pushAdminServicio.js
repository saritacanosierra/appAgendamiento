import { peticionAdmin } from '../../../compartido/utilidades/apiCliente';

export async function obtenerClavePublicaPush() {
  const respuesta = await peticionAdmin('/admin/push/clave-publica');
  return respuesta.datos;
}

export async function suscribirPush(suscripcion) {
  const respuesta = await peticionAdmin('/admin/push/suscribir', {
    method: 'POST',
    body: JSON.stringify({ suscripcion }),
  });
  return respuesta.datos;
}

export async function desuscribirPush(endpoint) {
  const respuesta = await peticionAdmin('/admin/push/suscribir', {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
  });
  return respuesta.datos;
}
