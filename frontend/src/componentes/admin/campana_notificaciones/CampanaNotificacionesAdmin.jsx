import { useCallback, useEffect, useRef, useState } from 'react';
import { BotonPrincipal } from '../../../compartido/componentes';
import IconoApp from '../../../compartido/componentes/icono_app/IconoApp';
import { ModalPortal } from '../../../compartido/utilidades/modalPortal';
import {
  limpiarNotificaciones,
  marcarNotificacionLeida,
  marcarTodasNotificacionesLeidas,
  obtenerResumenNotificaciones,
} from '../../../modulos/agenda/servicios/notificacionesServicio';
import '../../../estilos/componentes/campana_notificaciones/campana_notificaciones.css';

const EVENTO_ACTUALIZAR = 'spa-unas:notificaciones';

export function emitirActualizacionNotificaciones() {
  window.dispatchEvent(new Event(EVENTO_ACTUALIZAR));
}

function formatearHora(fechaIso) {
  if (!fechaIso) return '';
  return new Date(fechaIso).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CampanaNotificacionesAdmin({ pushAdmin = null }) {
  const [abierto, setAbierto] = useState(false);
  const [resumen, setResumen] = useState({ noLeidas: 0, recientes: [] });
  const [cargando, setCargando] = useState(false);
  const [limpiando, setLimpiando] = useState(false);
  const [activandoPush, setActivandoPush] = useState(false);

  const sondeoRef = useRef({ ultimo: 0, fallos: 0 });

  const cargar = useCallback(async ({ silencioso = false } = {}) => {
    if (!silencioso) setCargando(true);
    sondeoRef.current.ultimo = Date.now();
    try {
      setResumen(await obtenerResumenNotificaciones());
      sondeoRef.current.fallos = 0;
    } catch {
      sondeoRef.current.fallos += 1;
      if (!silencioso) setResumen({ noLeidas: 0, recientes: [] });
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  useEffect(() => {
    let intervalo;
    function programar() {
      clearInterval(intervalo);
      if (document.hidden) return;
      const sondeo = sondeoRef.current;
      if (Date.now() - sondeo.ultimo > 15_000) cargar({ silencioso: true });
      intervalo = setInterval(() => {
        if (document.hidden) return;
        // Si el servidor falla, espacia las consultas hasta 5 minutos.
        const espera = 60_000 * Math.min(5, 2 ** sondeo.fallos);
        if (sondeo.fallos > 0 && Date.now() - sondeo.ultimo < espera - 1_000) return;
        cargar({ silencioso: true });
      }, 60_000);
    }
    programar();
    const escuchar = () => cargar({ silencioso: true });
    window.addEventListener(EVENTO_ACTUALIZAR, escuchar);
    document.addEventListener('visibilitychange', programar);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener(EVENTO_ACTUALIZAR, escuchar);
      document.removeEventListener('visibilitychange', programar);
    };
  }, [cargar]);

  useEffect(() => {
    if (abierto) cargar();
  }, [abierto, cargar]);

  async function marcarLeida(id) {
    await marcarNotificacionLeida(id);
    cargar();
  }

  async function marcarTodas() {
    await marcarTodasNotificacionesLeidas();
    cargar();
  }

  async function limpiar() {
    if (limpiando) return;
    setLimpiando(true);
    try {
      await limpiarNotificaciones();
      await cargar({ silencioso: true });
    } finally {
      setLimpiando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="campana-notificaciones"
        onClick={() => setAbierto(true)}
        aria-label={`Notificaciones${resumen.noLeidas ? `, ${resumen.noLeidas} sin leer` : ''}`}
      >
        <span className="campana-notificaciones__icono" aria-hidden="true">
          <IconoApp nombre="campana" tamano="md" />
        </span>
        {resumen.noLeidas > 0 && (
          <span className="campana-notificaciones__badge">{resumen.noLeidas}</span>
        )}
      </button>

      <ModalPortal abierto={abierto}>
        <div
          className="campana-notificaciones__modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-notificaciones-titulo"
        >
          <button
            type="button"
            className="campana-notificaciones__fondo"
            onClick={() => setAbierto(false)}
            aria-label="Cerrar"
          />
          <div className="campana-notificaciones__panel">
            <header className="campana-notificaciones__cabecera">
              <h2 id="modal-notificaciones-titulo">Notificaciones</h2>
              <button
                type="button"
                className="campana-notificaciones__cerrar"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar"
              >
                ✕
              </button>
            </header>

            {(resumen.noLeidas > 0 || resumen.recientes.length > 0) && (
              <div className="campana-notificaciones__acciones-top">
                {resumen.noLeidas > 0 && (
                  <BotonPrincipal variante="texto" onClick={marcarTodas}>
                    Marcar todas leidas
                  </BotonPrincipal>
                )}
                {resumen.recientes.length > 0 && (
                  <BotonPrincipal
                    variante="texto"
                    className="campana-notificaciones__limpiar"
                    onClick={limpiar}
                    deshabilitado={limpiando}
                  >
                    {limpiando ? 'Limpiando...' : 'Limpiar'}
                  </BotonPrincipal>
                )}
              </div>
            )}

            {pushAdmin?.soportado && pushAdmin.estado !== 'activo' && pushAdmin.estado !== 'no_soportado' && (
              <div className="campana-notificaciones__push">
                <p>
                  Activa los avisos en este celular para enterarte al instante cuando llegue una cita nueva.
                </p>
                {pushAdmin.estado !== 'denegado' ? (
                  <BotonPrincipal
                    onClick={async () => {
                      setActivandoPush(true);
                      try {
                        await pushAdmin.activar();
                      } finally {
                        setActivandoPush(false);
                      }
                    }}
                    deshabilitado={activandoPush}
                    anchoCompleto
                  >
                    {activandoPush ? 'Activando...' : 'Activar avisos en el celular'}
                  </BotonPrincipal>
                ) : (
                  <p className="campana-notificaciones__push-ayuda">
                    Los avisos estan bloqueados en el navegador. Activalos en ajustes del sitio.
                  </p>
                )}
                {pushAdmin.error && (
                  <p className="campana-notificaciones__push-error">{pushAdmin.error}</p>
                )}
              </div>
            )}

            {cargando && (
              <p className="campana-notificaciones__vacio">Cargando...</p>
            )}

            {!cargando && resumen.recientes.length === 0 && (
              <p className="campana-notificaciones__vacio">No hay notificaciones recientes.</p>
            )}

            <ul className="campana-notificaciones__lista">
              {resumen.recientes.map((n) => (
                <li
                  key={n.id}
                  className={`campana-notificaciones__item ${n.leida ? '' : 'campana-notificaciones__item--nueva'}`}
                >
                  <div className="campana-notificaciones__item-cuerpo">
                    <strong>{n.titulo}</strong>
                    <p>{n.mensaje}</p>
                    <time>{formatearHora(n.createdAt)}</time>
                  </div>
                  {!n.leida && (
                    <button
                      type="button"
                      className="campana-notificaciones__marcar"
                      onClick={() => marcarLeida(n.id)}
                    >
                      Leída
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </ModalPortal>
    </>
  );
}
