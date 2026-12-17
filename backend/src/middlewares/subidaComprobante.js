import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { entero } from '../utilidades/sanitizador.js';
import { respuestaError } from '../utilidades/respuestaJson.js';
import { optimizarImagenSubida } from '../utilidades/optimizarImagen.js';
import { publicarImagenSubida } from '../servicios/almacenamientoArchivosServicio.js';
import { directorioSubidas } from './subidaArchivos.js';

const CARPETA = 'comprobantes';
const TAMANO_MAXIMO = 5 * 1024 * 1024;

const MIME_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MIME_POR_EXTENSION = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
};

const rutaCarpeta = path.join(directorioSubidas, CARPETA);
if (!fs.existsSync(rutaCarpeta)) {
  fs.mkdirSync(rutaCarpeta, { recursive: true });
}

function resolverMime(file) {
  if (MIME_PERMITIDOS.has(file.mimetype)) return file.mimetype;
  const ext = path.extname(file.originalname).toLowerCase();
  return MIME_POR_EXTENSION[ext] ?? null;
}

const almacenamiento = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, rutaCarpeta);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const base = path.basename(file.originalname, ext)
      .replace(/[^a-z0-9]+/gi, '-')
      .slice(0, 40) || 'comprobante';
    const marcaId = entero(req.params.marca_id ?? req.params.marcaId) || '0';
    cb(null, `${base}-${marcaId}-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage: almacenamiento,
  limits: { fileSize: TAMANO_MAXIMO },
  fileFilter: (_req, file, cb) => {
    const mime = resolverMime(file);
    if (!mime) {
      cb(new Error('Tipo de archivo no permitido. Usa JPG, PNG, WEBP o PDF.'));
      return;
    }
    file.mimetype = mime;
    cb(null, true);
  },
}).single('archivo');

export function subidaComprobanteMiddleware(req, res, next) {
  const marcaId = entero(req.params.marca_id ?? req.params.marcaId);
  if (!marcaId) {
    return respuestaError(res, 'Marca invalida.', 422);
  }
  req.marcaId = marcaId;

  upload(req, res, async (err) => {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return respuestaError(res, 'El comprobante supera el tamano maximo de 5 MB.', 422);
    }
    if (err) {
      return respuestaError(res, err.message || 'Error al subir el comprobante.', 422);
    }
    if (!req.file) {
      return respuestaError(res, 'Adjunta el comprobante de transferencia.', 422);
    }

    try {
      if (req.file.mimetype === 'application/pdf') {
        req.rutaSubida = await publicarImagenSubida({
          rutaLocal: req.file.path,
          carpeta: CARPETA,
          nombreArchivo: req.file.filename,
          contentType: 'application/pdf',
        });
        return next();
      }

      const resultado = await optimizarImagenSubida(req.file.path, req.file.mimetype);
      req.file.filename = resultado.nombreArchivo;
      req.file.path = resultado.ruta;
      req.rutaSubida = await publicarImagenSubida({
        rutaLocal: resultado.ruta,
        carpeta: CARPETA,
        nombreArchivo: resultado.nombreArchivo,
        contentType: req.file.mimetype,
      });
      return next();
    } catch (errorOpt) {
      return respuestaError(res, errorOpt.message || 'Error al procesar el comprobante.', 422);
    }
  });
}
