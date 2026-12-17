import { useEffect, useMemo, useRef, useState } from 'react';
import { ModalPortal } from '../../utilidades/modalPortal';
import { recortarImagenAArchivo } from '../../utilidades/recortarImagen';
import BotonPrincipal from '../boton_principal/BotonPrincipal';
import IconoApp from '../icono_app/IconoApp';
import '../../../estilos/compartido/ajustar_imagen/ajustar_imagen.css';

const ZOOM_MIN = 1;
const ZOOM_MAX = 3;

function limitar(valor, min, max) {
  return Math.max(min, Math.min(max, valor));
}

export default function AjustarImagenModal({
  abierto,
  fuenteUrl,
  nombreArchivo = 'imagen.jpg',
  titulo = 'Ajustar imagen',
  ayuda = 'Arrastra para centrar y usa el zoom para encuadrar.',
  forma = 'cuadrado',
  aspectRatio = 1,
  tamanoSalida = 1024,
  onCancelar,
  onConfirmar,
}) {
  const escenarioRef = useRef(null);
  const arrastreRef = useRef(null);
  const estadoRef = useRef({ zoom: ZOOM_MIN, offsetX: 0, offsetY: 0, natural: { ancho: 0, alto: 0 }, vista: { ancho: 0, alto: 0 } });
  const [zoom, setZoom] = useState(ZOOM_MIN);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [tamanoNatural, setTamanoNatural] = useState({ ancho: 0, alto: 0 });
  const [tamanoVista, setTamanoVista] = useState({ ancho: 0, alto: 0 });
  const [arrastrando, setArrastrando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  estadoRef.current = {
    zoom,
    offsetX,
    offsetY,
    natural: tamanoNatural,
    vista: tamanoVista,
  };

  useEffect(() => {
    if (!abierto) return;
    setZoom(ZOOM_MIN);
    setOffsetX(0);
    setOffsetY(0);
    setError(null);
    setProcesando(false);
  }, [abierto, fuenteUrl]);

  useEffect(() => {
    if (!abierto || !fuenteUrl) return undefined;
    const imagen = new Image();
    imagen.onload = () => {
      setTamanoNatural({ ancho: imagen.naturalWidth, alto: imagen.naturalHeight });
    };
    imagen.src = fuenteUrl;
  }, [abierto, fuenteUrl]);

  useEffect(() => {
    if (!abierto) return undefined;
    const nodo = escenarioRef.current;
    if (!nodo) return undefined;

    const medir = () => {
      const rect = nodo.getBoundingClientRect();
      setTamanoVista({ ancho: rect.width, alto: rect.height });
    };
    medir();
    const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    observador?.observe(nodo);
    window.addEventListener('resize', medir);
    return () => {
      observador?.disconnect();
      window.removeEventListener('resize', medir);
    };
  }, [abierto]);

  const transformacion = useMemo(() => {
    if (!tamanoNatural.ancho || !tamanoVista.ancho) {
      return { width: 0, height: 0, transform: 'translate(-50%, -50%)' };
    }
    const base = Math.max(
      tamanoVista.ancho / tamanoNatural.ancho,
      tamanoVista.alto / tamanoNatural.alto
    );
    const escala = base * zoom;
    const width = tamanoNatural.ancho * escala;
    const height = tamanoNatural.alto * escala;
    const maxPanX = Math.max(0, (width - tamanoVista.ancho) / 2);
    const maxPanY = Math.max(0, (height - tamanoVista.alto) / 2);
    const x = offsetX * maxPanX;
    const y = offsetY * maxPanY;
    return {
      width,
      height,
      transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
    };
  }, [tamanoNatural, tamanoVista, zoom, offsetX, offsetY]);

  function iniciarArrastre(clienteX, clienteY) {
    arrastreRef.current = {
      x: clienteX,
      y: clienteY,
      offsetX: estadoRef.current.offsetX,
      offsetY: estadoRef.current.offsetY,
    };
    setArrastrando(true);
  }

  function moverArrastre(clienteX, clienteY) {
    const inicio = arrastreRef.current;
    const { zoom: zoomActual, natural, vista } = estadoRef.current;
    if (!inicio || !natural.ancho || !vista.ancho) return;

    const base = Math.max(vista.ancho / natural.ancho, vista.alto / natural.alto);
    const escala = base * zoomActual;
    const width = natural.ancho * escala;
    const height = natural.alto * escala;
    const maxPanX = Math.max(0, (width - vista.ancho) / 2);
    const maxPanY = Math.max(0, (height - vista.alto) / 2);
    if (maxPanX === 0 && maxPanY === 0) return;

    const dx = clienteX - inicio.x;
    const dy = clienteY - inicio.y;
    setOffsetX(limitar(inicio.offsetX + (maxPanX ? dx / maxPanX : 0), -1, 1));
    setOffsetY(limitar(inicio.offsetY + (maxPanY ? dy / maxPanY : 0), -1, 1));
  }

  function terminarArrastre() {
    arrastreRef.current = null;
    setArrastrando(false);
  }

  useEffect(() => {
    if (!arrastrando) return undefined;

    function onPointerMove(evento) {
      moverArrastre(evento.clientX, evento.clientY);
    }
    function onPointerUp() {
      terminarArrastre();
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [arrastrando]);

  async function confirmar() {
    if (!fuenteUrl || procesando) return;
    setProcesando(true);
    setError(null);
    try {
      const archivo = await recortarImagenAArchivo({
        fuenteUrl,
        zoom,
        offsetX,
        offsetY,
        aspectRatio,
        tamano: tamanoSalida,
        nombreArchivo,
        tipoMime: 'image/jpeg',
      });
      await onConfirmar?.(archivo);
    } catch (err) {
      setError(err.message ?? 'No se pudo ajustar la imagen.');
      setProcesando(false);
    }
  }

  if (!abierto || !fuenteUrl) return null;

  return (
    <ModalPortal abierto={abierto}>
      <div className="ajustar-imagen" role="dialog" aria-modal="true" aria-labelledby="ajustar-imagen-titulo">
        <button type="button" className="ajustar-imagen__fondo" onClick={onCancelar} aria-label="Cerrar" />
        <div className="ajustar-imagen__panel">
          <header className="ajustar-imagen__cabecera">
            <div>
              <h2 id="ajustar-imagen-titulo">{titulo}</h2>
              <p>{ayuda}</p>
            </div>
            <button type="button" className="ajustar-imagen__cerrar" onClick={onCancelar} aria-label="Cerrar">
              <IconoApp nombre="cerrar" tamano="sm" />
            </button>
          </header>

          <div
            ref={escenarioRef}
            className={[
              'ajustar-imagen__escenario',
              forma === 'circulo' ? 'ajustar-imagen__escenario--circulo' : '',
              arrastrando ? 'ajustar-imagen__escenario--arrastrando' : '',
            ].filter(Boolean).join(' ')}
            onPointerDown={(evento) => {
              evento.preventDefault();
              iniciarArrastre(evento.clientX, evento.clientY);
            }}
          >
            <img
              src={fuenteUrl}
              alt=""
              className="ajustar-imagen__imagen"
              draggable={false}
              style={{
                width: transformacion.width ? `${transformacion.width}px` : undefined,
                height: transformacion.height ? `${transformacion.height}px` : undefined,
                transform: transformacion.transform,
              }}
            />
          </div>

          <div className="ajustar-imagen__controles">
            <label htmlFor="ajustar-imagen-zoom">
              Zoom
              <input
                id="ajustar-imagen-zoom"
                type="range"
                min={ZOOM_MIN}
                max={ZOOM_MAX}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
            </label>
          </div>

          {error && <p className="ajustar-imagen__error" role="alert">{error}</p>}

          <div className="ajustar-imagen__acciones">
            <BotonPrincipal onClick={confirmar} deshabilitado={procesando} anchoCompleto>
              {procesando ? 'Guardando recorte…' : 'Usar este encuadre'}
            </BotonPrincipal>
            <BotonPrincipal onClick={onCancelar} deshabilitado={procesando} variante="secundario" anchoCompleto>
              Cancelar
            </BotonPrincipal>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
