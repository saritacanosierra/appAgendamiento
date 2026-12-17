import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
  type TouchEvent,
  type WheelEvent,
} from 'react';
import { BotonPrincipal as BotonPrincipalJs } from '../../../compartido/componentes';
import { ModalPortal as ModalPortalJs } from '../../../compartido/utilidades/modalPortal';
import { resolverUrlMedia as resolverUrlMediaJs } from '../../../compartido/utilidades/resolverUrlMedia';
import '../../../estilos/componentes/modal_comprobante_abono/modal_comprobante_abono.css';

type PropsSueltos = Record<string, unknown> & { children?: ReactNode };
const BotonPrincipal = BotonPrincipalJs as unknown as ComponentType<PropsSueltos>;
const ModalPortal = ModalPortalJs as unknown as ComponentType<PropsSueltos>;
const resolverUrlMedia = resolverUrlMediaJs as (ruta: string) => string;

const ESCALA_MIN = 1;
const ESCALA_MAX = 4;
const ESCALA_PASO = 0.35;

interface ModalComprobanteAbonoProps {
  abierto: boolean;
  titulo?: string | null;
  ruta?: string | null;
  onCerrar: () => void;
  onValidar?: () => void;
  onRechazar?: () => void;
  puedeNotificarCorreo?: boolean;
  notificarCorreo?: boolean;
  onCambiarNotificarCorreo?: (valor: boolean) => void;
  procesando?: boolean;
}

function esPdf(ruta: string | null | undefined): boolean {
  return /\.pdf($|\?)/i.test(String(ruta || ''));
}

export default function ModalComprobanteAbono({
  abierto,
  titulo,
  ruta,
  onCerrar,
  onValidar,
  onRechazar,
  puedeNotificarCorreo = false,
  notificarCorreo = true,
  onCambiarNotificarCorreo,
  procesando = false,
}: ModalComprobanteAbonoProps) {
  const [escala, setEscala] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const arrastrando = useRef(false);
  const ultimoPunto = useRef<{ x: number; y: number } | null>(null);

  const url = abierto && ruta ? resolverUrlMedia(ruta) : '';
  const pdf = esPdf(url);
  const tituloVisible = titulo || 'Comprobante de abono';
  const conAcciones = Boolean(onValidar || onRechazar);

  const reiniciarVista = useCallback(() => {
    setEscala(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (abierto) reiniciarVista();
  }, [abierto, url, reiniciarVista]);

  useEffect(() => {
    if (!abierto) return undefined;

    function manejarTecla(e: KeyboardEvent) {
      if (e.key === 'Escape' && !procesando) onCerrar();
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', manejarTecla);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', manejarTecla);
    };
  }, [abierto, onCerrar, procesando]);

  if (!abierto || !ruta) return null;

  function acercar() {
    setEscala((prev) => Math.min(ESCALA_MAX, prev + ESCALA_PASO));
  }

  function alejar() {
    setEscala((prev) => {
      const siguiente = Math.max(ESCALA_MIN, prev - ESCALA_PASO);
      if (siguiente <= ESCALA_MIN) setOffset({ x: 0, y: 0 });
      return siguiente;
    });
  }

  function manejarRueda(e: WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    if (e.deltaY < 0) acercar();
    else alejar();
  }

  function iniciarArrastre(clientX: number, clientY: number) {
    if (escala <= 1) return;
    arrastrando.current = true;
    ultimoPunto.current = { x: clientX, y: clientY };
  }

  function moverArrastre(clientX: number, clientY: number) {
    if (!arrastrando.current || !ultimoPunto.current) return;
    const dx = clientX - ultimoPunto.current.x;
    const dy = clientY - ultimoPunto.current.y;
    ultimoPunto.current = { x: clientX, y: clientY };
    setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  }

  function terminarArrastre() {
    arrastrando.current = false;
    ultimoPunto.current = null;
  }

  function manejarDobleClick() {
    if (escala > 1) reiniciarVista();
    else setEscala(2);
  }

  return (
    <ModalPortal abierto={abierto}>
      <div
        className="modal-comprobante-abono"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-comprobante-titulo"
      >
        <button
          type="button"
          className="modal-comprobante-abono__fondo"
          onClick={() => !procesando && onCerrar()}
          aria-label="Cerrar"
          disabled={procesando}
        />
        <div className="modal-comprobante-abono__panel">
          <header className="modal-comprobante-abono__cabecera">
            <h2 id="modal-comprobante-titulo">{tituloVisible}</h2>
            {!pdf && (
              <div className="modal-comprobante-abono__zoom">
                <button type="button" onClick={alejar} aria-label="Alejar" disabled={escala <= ESCALA_MIN}>
                  −
                </button>
                <span className="modal-comprobante-abono__escala">{Math.round(escala * 100)}%</span>
                <button type="button" onClick={acercar} aria-label="Acercar" disabled={escala >= ESCALA_MAX}>
                  +
                </button>
                <button
                  type="button"
                  onClick={reiniciarVista}
                  aria-label="Restablecer zoom"
                  disabled={escala <= 1}
                >
                  ⟲
                </button>
              </div>
            )}
            <button
              type="button"
              className="modal-comprobante-abono__cerrar"
              onClick={onCerrar}
              aria-label="Cerrar"
              disabled={procesando}
            >
              ×
            </button>
          </header>

          <div className="modal-comprobante-abono__cuerpo">
            {pdf ? (
              <>
                <iframe
                  className="modal-comprobante-abono__pdf"
                  src={url}
                  title={tituloVisible}
                />
                <a
                  className="modal-comprobante-abono__enlace"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir PDF en otra pestaña
                </a>
              </>
            ) : (
              <div
                className={`modal-comprobante-abono__viewport${escala > 1 ? ' modal-comprobante-abono__viewport--zoom' : ''}`}
                onWheel={manejarRueda}
                onMouseDown={(e: MouseEvent<HTMLDivElement>) => iniciarArrastre(e.clientX, e.clientY)}
                onMouseMove={(e: MouseEvent<HTMLDivElement>) => moverArrastre(e.clientX, e.clientY)}
                onMouseUp={terminarArrastre}
                onMouseLeave={terminarArrastre}
                onTouchStart={(e: TouchEvent<HTMLDivElement>) => {
                  if (e.touches.length === 1) {
                    iniciarArrastre(e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
                onTouchMove={(e: TouchEvent<HTMLDivElement>) => {
                  if (e.touches.length === 1) {
                    moverArrastre(e.touches[0].clientX, e.touches[0].clientY);
                  }
                }}
                onTouchEnd={terminarArrastre}
                onDoubleClick={manejarDobleClick}
              >
                <img
                  className="modal-comprobante-abono__imagen"
                  src={url}
                  alt={tituloVisible}
                  draggable={false}
                  style={{
                    transform: `translate(${offset.x}px, ${offset.y}px) scale(${escala})`,
                  }}
                />
              </div>
            )}
          </div>

          {conAcciones && (
            <footer className="modal-comprobante-abono__acciones">
              {puedeNotificarCorreo && onRechazar && (
                <label className="modal-comprobante-abono__opcion">
                  <input
                    type="checkbox"
                    checked={notificarCorreo}
                    disabled={procesando}
                    onChange={(e) => onCambiarNotificarCorreo?.(e.target.checked)}
                  />
                  <span>
                    Al rechazar, avisar por correo que no se valido el abono
                  </span>
                </label>
              )}
              <div className="modal-comprobante-abono__botones">
                {onRechazar && (
                  <BotonPrincipal
                    variante="secundario"
                    onClick={onRechazar}
                    deshabilitado={procesando}
                    anchoCompleto
                  >
                    {procesando ? 'Procesando...' : 'Rechazar abono'}
                  </BotonPrincipal>
                )}
                {onValidar && (
                  <BotonPrincipal
                    onClick={onValidar}
                    deshabilitado={procesando}
                    anchoCompleto
                  >
                    {procesando ? 'Procesando...' : 'Validar abono'}
                  </BotonPrincipal>
                )}
              </div>
            </footer>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}

export { esPdf };
