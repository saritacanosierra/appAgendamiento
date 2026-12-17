import { peticionAdmin, peticionPublica } from '../../../compartido/utilidades/apiCliente';

export async function listarVitrinaInicio(marcaId) {
  const respuesta = await peticionPublica(`/marcas/${marcaId}/galeria/inicio`);
  return respuesta.datos;
}

export async function listarGaleriaPublica(marcaId, opciones = {}) {
  const limite = Number(opciones.limite);
  const consulta = Number.isInteger(limite) && limite > 0 ? `?limite=${limite}` : '';
  const respuesta = await peticionPublica(`/marcas/${marcaId}/galeria${consulta}`);
  return respuesta.datos;
}

export async function listarCatalogoGaleriaPublica(marcaId) {
  const respuesta = await peticionPublica(`/marcas/${marcaId}/galeria/catalogo`);
  return respuesta.datos;
}

export async function listarGaleriaAdmin() {
  const respuesta = await peticionAdmin('/admin/galeria');
  return respuesta.datos;
}

export async function listarCatalogoGaleriaAdmin() {
  const respuesta = await peticionAdmin('/admin/galeria/catalogo');
  return respuesta.datos;
}

export async function crearOpcionCatalogoGaleria(datos) {
  const respuesta = await peticionAdmin('/admin/galeria/catalogo', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
  return respuesta.datos;
}

export async function actualizarOpcionCatalogoGaleria(id, datos) {
  const respuesta = await peticionAdmin(`/admin/galeria/catalogo/${id}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
  return respuesta.datos;
}

export async function eliminarOpcionCatalogoGaleria(id) {
  await peticionAdmin(`/admin/galeria/catalogo/${id}`, {
    method: 'DELETE',
  });
}

export async function crearDiseno(datos) {
  const respuesta = await peticionAdmin('/admin/galeria', {
    method: 'POST',
    body: JSON.stringify(datos),
  });
  return respuesta.datos;
}

export async function actualizarDiseno(id, datos) {
  const respuesta = await peticionAdmin(`/admin/galeria/${id}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  });
  return respuesta.datos;
}

export async function eliminarDiseno(id) {
  await peticionAdmin(`/admin/galeria/${id}`, {
    method: 'DELETE',
  });
}
