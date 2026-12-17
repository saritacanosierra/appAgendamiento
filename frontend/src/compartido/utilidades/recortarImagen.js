function cargarImagen(fuente) {
  return new Promise((resolve, reject) => {
    const imagen = new Image();
    imagen.onload = () => resolve(imagen);
    imagen.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    imagen.src = fuente;
  });
}

/**
 * Recorta la zona visible del ajuste (zoom + centro) a un archivo listo para subir.
 * offsetX/offsetY van de -1 a 1 (centro = 0). zoom >= 1.
 */
export async function recortarImagenAArchivo({
  fuenteUrl,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  aspectRatio = 1,
  tamano = 1024,
  nombreArchivo = 'imagen.jpg',
  tipoMime = 'image/jpeg',
  calidad = 0.92,
}) {
  const imagen = await cargarImagen(fuenteUrl);
  const outW = Math.max(64, Math.round(tamano));
  const outH = Math.max(64, Math.round(tamano / aspectRatio));
  const zoomSeguro = Math.max(1, Number(zoom) || 1);

  const base = Math.max(outW / imagen.naturalWidth, outH / imagen.naturalHeight);
  const escala = base * zoomSeguro;
  const scaledW = imagen.naturalWidth * escala;
  const scaledH = imagen.naturalHeight * escala;
  const maxPanX = Math.max(0, (scaledW - outW) / 2);
  const maxPanY = Math.max(0, (scaledH - outH) / 2);
  const panX = Math.max(-1, Math.min(1, Number(offsetX) || 0)) * maxPanX;
  const panY = Math.max(-1, Math.min(1, Number(offsetY) || 0)) * maxPanY;
  const dx = (outW - scaledW) / 2 + panX;
  const dy = (outH - scaledH) / 2 + panY;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo preparar el recorte.');

  if (tipoMime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
  }
  ctx.drawImage(imagen, dx, dy, scaledW, scaledH);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (resultado) => (resultado ? resolve(resultado) : reject(new Error('No se pudo guardar el recorte.'))),
      tipoMime,
      calidad
    );
  });

  const baseNombre = String(nombreArchivo || 'imagen').replace(/\.[^.]+$/, '') || 'imagen';
  const extension = tipoMime === 'image/png' ? 'png' : 'jpg';
  return new File([blob], `${baseNombre}.${extension}`, { type: tipoMime });
}

export function esImagenAjustable(archivo) {
  if (!archivo?.type) return false;
  if (archivo.type === 'image/svg+xml') return false;
  return archivo.type.startsWith('image/');
}
