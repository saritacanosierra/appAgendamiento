import { useEffect, useState } from 'react';
import {
  BotonPrincipal,
  BotonWhatsapp,
  EstadoCita,
  ModalConfirmacion,
  ModalMensaje,
  SelectorFecha,
  SelectorHora,
} from '../../../compartido/componentes';
import { mensajeConsultaCita } from '../../../compartido/utilidades/enlaceWhatsapp';
import { formatearPrecio } from '../../../compartido/utilidades/temaMarca';
import { limpiarCronometroSiEsCita } from '../../../modulos/atencion/hooks/useCronometro';
import {
  cancelarCitaPublica,
  obtenerDisponibilidad,
  solicitarReagendamiento,
} from '../../../modulos/reservas/servicios/reservasServicio';
import { formatearHoraLegible } from '../../../modulos/reservas/utilidades/calendarioCliente';

export default function TarjetaCitaCliente({
  cita,
  marcaId,
  telefono,
  onActualizar,
  whatsappMarca,
  codigoPais,
  nombreMarca,
  zonaHoraria,
}) {
  const [modoReagendar, setModoReagendar] = useState(false);
  const [fechaNueva, setFechaNueva] = useState('');
  const [horaNueva, setHoraNueva] = useState('');
  const [horarios, setHorarios] = useState([]);
  const [cargandoHorarios, setCargandoHorarios] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mostrarConfirmCancelar, setMostrarConfirmCancelar] = useState(false);
  const [modalMensaje, setModalMensaje] = useState(null);

  useEffect(() => {
    if (!modoReagendar || !fechaNueva || !cita.servicio?.id) {
      setHorarios([]);
      return;
    }

    let cancelado = false;
    setCargandoHorarios(true);
    setModalMensaje(null);

    obtenerDisponibilidad(marcaId, cita.servicio.id, fechaNueva)
      .then((datos) => {
        if (!cancelado) {
          setHorarios(datos.horarios ?? []);
          if (horaNueva && !(datos.horarios ?? []).includes(horaNueva)) {
            setHoraNueva('');
          }
        }
      })
      .catch((err) => {
        if (!cancelado) {
          setModalMensaje({
            titulo: 'Error',
            mensaje: err.message,
            variante: 'error',
          });
        }
      })
      .finally(() => {
        if (!cancelado) setCargandoHorarios(false);
      });

    return () => {
      cancelado = true;
    };
  }, [modoReagendar, fechaNueva, cita.servicio?.id, marcaId, horaNueva]);

  async function ejecutarCancelar() {
    setEnviando(true);
    try {
      await cancelarCitaPublica(marcaId, cita.codigo, telefono);
      limpiarCronometroSiEsCita(cita.id);
      setMostrarConfirmCancelar(false);
      setModalMensaje({
        titulo: 'Cita cancelada',
        mensaje: 'Tu cita fue cancelada correctamente.',
        variante: 'exito',
      });
      onActualizar();
    } catch (err) {
      setMostrarConfirmCancelar(false);
      setModalMensaje({
        titulo: 'No se pudo cancelar',
        mensaje: err.message,
        variante: 'error',
      });
    } finally {
      setEnviando(false);
    }
  }

  async function manejarReagendar(e) {
    e.preventDefault();
    if (!fechaNueva || !horaNueva) return;
    setEnviando(true);
    try {
      const resultado = await solicitarReagendamiento(
        marcaId,
        cita.codigo,
        telefono,
        fechaNueva,
        horaNueva
      );
      setModoReagendar(false);
      setModalMensaje({
        titulo: 'Solicitud enviada',
        mensaje: resultado.mensaje ?? 'El administrador confirmara tu nuevo horario pronto.',
        variante: 'exito',
      });
      onActualizar();
    } catch (err) {
      setModalMensaje({
        titulo: 'No se pudo reagendar',
        mensaje: err.message,
        variante: 'error',
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <ModalConfirmacion
        abierto={mostrarConfirmCancelar}
        titulo="Cancelar cita"
        mensaje="¿Seguro que deseas cancelar esta cita? Esta accion no se puede deshacer."
        textoConfirmar="Si, cancelar"
        textoCancelar="Volver"
        onConfirmar={ejecutarCancelar}
        onCancelar={() => setMostrarConfirmCancelar(false)}
      />

      <ModalMensaje
        abierto={Boolean(modalMensaje)}
        titulo={modalMensaje?.titulo ?? ''}
        mensaje={modalMensaje?.mensaje}
        variante={modalMensaje?.variante ?? 'exito'}
        onCerrar={() => setModalMensaje(null)}
      />

      <article className="mi-cita__tarjeta tarjeta-app">
        <header className="mi-cita__tarjeta-cabecera">
          <div>
            <h2>{cita.servicio.nombre}</h2>
            <p className="mi-cita__codigo">Codigo: {cita.codigo}</p>
          </div>
          <EstadoCita
            estado={cita.estado}
            canceladaPor={cita.canceladaPor}
            esperandoAbono={Boolean(cita.esperandoAbono)}
          />
        </header>

        <dl className="mi-cita__detalle">
          <dt>Fecha y hora</dt>
          <dd>{cita.fecha} · {formatearHoraLegible(cita.horaInicio)}</dd>
          <dt>Precio</dt>
          <dd>
            {cita.descuentoPremio
              ? `${formatearPrecio(cita.descuentoPremio.precio)} · ${cita.descuentoPremio.porcentaje}% de premio`
              : formatearPrecio(cita.servicio.precio)}
          </dd>
          <dt>Cliente</dt>
          <dd>{cita.cliente.nombre}</dd>
        </dl>

        {cita.solicitudReagendamiento && (
          <div className="mi-cita__pendiente">
            <strong>Reagendamiento pendiente de aprobacion</strong>
            <p>
              Solicitaste: {cita.solicitudReagendamiento.fechaSolicitada} a las{' '}
              {formatearHoraLegible(cita.solicitudReagendamiento.horaInicioSolicitada)}.
              El administrador confirmara pronto.
            </p>
          </div>
        )}

        {cita.mensajeRestriccion && cita.activa && (
          <p className="mi-cita__aviso">{cita.mensajeRestriccion}</p>
        )}

        {cita.activa && (
          <div className="mi-cita__acciones">
            {cita.puedeCancelar && (
              <BotonPrincipal
                type="button"
                variante="secundario"
                onClick={() => setMostrarConfirmCancelar(true)}
                deshabilitado={enviando}
              >
                Cancelar cita
              </BotonPrincipal>
            )}
            {cita.puedeReagendar && (
              <BotonPrincipal
                type="button"
                onClick={() => {
                  setModoReagendar((v) => !v);
                  setModalMensaje(null);
                }}
                deshabilitado={enviando}
              >
                {modoReagendar ? 'Cerrar reagendar' : 'Reagendar cita'}
              </BotonPrincipal>
            )}
          </div>
        )}

        {whatsappMarca && cita.activa && (
          <BotonWhatsapp
            telefono={whatsappMarca}
            codigoPais={codigoPais}
            anchoCompleto
            className="mi-cita__whatsapp-cita"
            mensaje={mensajeConsultaCita({
              nombreMarca,
              nombreCliente: cita.cliente?.nombre,
              telefonoCliente: telefono || cita.cliente?.telefono,
              servicio: cita.servicio.nombre,
              fecha: cita.fecha,
              hora: formatearHoraLegible(cita.horaInicio),
              codigo: cita.codigo,
            })}
          >
            Escribir por WhatsApp
          </BotonWhatsapp>
        )}

        {modoReagendar && cita.puedeReagendar && (
          <form className="mi-cita__reagendar" onSubmit={manejarReagendar}>
            <p className="mi-cita__reagendar-intro">
              Elige la nueva fecha y hora. El administrador debe aprobar el cambio.
            </p>
            <SelectorFecha valor={fechaNueva} onChange={setFechaNueva} zona={zonaHoraria} />
            {cargandoHorarios && <p className="mi-cita__hint">Cargando horarios...</p>}
            {!cargandoHorarios && fechaNueva && horarios.length === 0 && (
              <p className="mi-cita__hint">No hay horarios disponibles este dia.</p>
            )}
            <SelectorHora valor={horaNueva} onChange={setHoraNueva} opciones={horarios} />
            <BotonPrincipal tipo="submit" anchoCompleto deshabilitado={enviando || !fechaNueva || !horaNueva}>
              {enviando ? 'Enviando...' : 'Enviar solicitud de reagendamiento'}
            </BotonPrincipal>
          </form>
        )}
      </article>
    </>
  );
}
