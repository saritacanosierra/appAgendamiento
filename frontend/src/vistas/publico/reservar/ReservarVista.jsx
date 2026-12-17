import PruebaSocialGaleria from '../../../componentes/publico/prueba_social_galeria/PruebaSocialGaleria';
import ModalAbonoReserva from '../../../componentes/publico/modal_abono_reserva/ModalAbonoReserva';
import OpcionEstilista from '../../../componentes/publico/reservar/OpcionEstilista';
import ResumenCita from '../../../componentes/publico/reservar/ResumenCita';
import { useReservar } from '../../../modulos/reservas/hooks/useReservar';
import { formatearFechaLegible } from '../../../modulos/reservas/utilidades/calendarioCliente';
import {
  BotonPrincipal,
  CampoFormulario,
  Cargando,
  EncabezadoMarca,
  FiltroServicios,
  HorariosDisponiblesDia,
  InputTexto,
  MensajeError,
  ModalMensaje,
  TarjetaServicio,
  filtrarServiciosPorTexto,
} from '../../../compartido/componentes';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import '../../../estilos/publico/reservar/reservar.css';

const PASOS = ['Servicio', 'Profesional', 'Datos'];
export default function ReservarVista() {
  const {
    slug,
    navigate,
    searchParams,
    marca,
    cargandoMarca,
    paso,
    setPaso,
    servicios,
    filtroServicios,
    setFiltroServicios,
    estilistas,
    disenos,
    servicio,
    estilista,
    setEstilista,
    fecha,
    setFecha,
    hora,
    setHora,
    nombre,
    setNombre,
    telefono,
    setTelefono,
    correo,
    setCorreo,
    horaConfirmada,
    setHoraConfirmada,
    cambiandoHora,
    setCambiandoHora,
    cargandoServicios,
    cargandoHorarios,
    enviando,
    error,
    erroresCampo,
    modalSinHorarios,
    setModalSinHorarios,
    modalAbonoAbierto,
    setModalAbonoAbierto,
    requiereEstilista,
    requiereAbono,
    limpiarErrorCampo,
    seleccionarServicio,
    avanzarDesdeFechaHora,
    confirmarReserva,
    finalizarReservaConAbono,
  } = useReservar();
  if (cargandoMarca) return <Cargando />;

  const serviciosVisibles = filtrarServiciosPorTexto(servicios, filtroServicios);

  return (
    <div className="reservar-vista">
      <ModalMensaje
        abierto={modalSinHorarios}
        titulo="Sin horarios disponibles"
        mensaje={
          fecha
            ? `No hay horarios disponibles para ${formatearFechaLegible(fecha)}. Elige otro dia en el calendario.`
            : 'No hay horarios disponibles este dia. Elige otro dia en el calendario.'
        }
        variante="info"
        onCerrar={() => setModalSinHorarios(false)}
        textoCerrar="Entendido"
      />

      <ModalAbonoReserva
        abierto={modalAbonoAbierto}
        marca={marca}
        servicio={servicio}
        fecha={fecha}
        hora={hora}
        estilista={estilista}
        nombre={nombre}
        telefono={telefono}
        correo={correo}
        enviando={enviando}
        error={error}
        onCambiarNombre={(valor) => {
          setNombre(valor);
          limpiarErrorCampo('nombre');
        }}
        onCambiarTelefono={(valor) => {
          setTelefono(valor);
          limpiarErrorCampo('telefono');
        }}
        onCambiarCorreo={(valor) => {
          setCorreo(valor);
          limpiarErrorCampo('correo');
        }}
        onCancelar={() => {
          if (!enviando) setModalAbonoAbierto(false);
        }}
        onConfirmar={finalizarReservaConAbono}
      />

      <EncabezadoMarca marca={marca} compacto />

      <p className="reservar-vista__titulo">Agendar cita</p>
      <ol className="reservar-vista__pasos-visuales" aria-label="Pasos de la reserva">
        {PASOS.map((nombrePaso, indice) => (
          <li
            key={nombrePaso}
            className={[
              'reservar-vista__paso',
              indice === paso ? 'reservar-vista__paso--activo' : '',
              indice < paso ? 'reservar-vista__paso--hecho' : '',
            ].filter(Boolean).join(' ')}
          >
            <span>{indice + 1}</span>
            {nombrePaso}
          </li>
        ))}
      </ol>

      {error && paso !== 2 && <MensajeError mensaje={error} />}

      {paso === 0 && (
        <section className="reservar-vista__seccion tarjeta-app">
          <h2>Elige un servicio</h2>
          {cargandoServicios && <Cargando mensaje="Cargando servicios..." />}
          {!cargandoServicios && servicios.length > 0 && (
            <FiltroServicios
              id="reservar-filtro-servicios"
              valor={filtroServicios}
              onChange={setFiltroServicios}
            />
          )}
          {!cargandoServicios && servicios.length > 0 && serviciosVisibles.length === 0 ? (
            <p className="reservar-vista__sin-servicios">Ningún servicio coincide con «{filtroServicios.trim()}».</p>
          ) : (
            <div className="reservar-vista__lista">
              {serviciosVisibles.map((s) => (
                <TarjetaServicio key={s.id} servicio={s} onSeleccionar={seleccionarServicio} />
              ))}
            </div>
          )}
          <PruebaSocialGaleria disenos={disenos} titulo="Trabajos reales del salon" />
        </section>
      )}

      {paso === 1 && servicio && (
        <section className="reservar-vista__seccion tarjeta-app">
          <h2>
            {cambiandoHora
              ? 'Elige otra hora'
              : horaConfirmada && hora && requiereEstilista
                ? '¿Con quién?'
                : 'Elige la hora'}
          </h2>
          <ResumenCita
            servicio={servicio}
            fecha={fecha}
            hora={hora}
            estilista={estilista}
            onCambiarHora={horaConfirmada && hora && !cambiandoHora ? () => setCambiandoHora(true) : null}
          />

          {cambiandoHora || !(horaConfirmada && hora) ? (
            <div className="reservar-vista__cambio-hora">
              <HorariosDisponiblesDia
                marcaId={marca.id}
                servicios={[servicio]}
                ocultarServicio
                fechaInicial={fecha}
                estilistaId={estilista?.id ?? null}
                zona={marca.zonaHoraria}
                onElegirHorario={(_servicio, nuevaFecha, nuevaHora) => {
                  setFecha(nuevaFecha);
                  setHora(nuevaHora);
                  setHoraConfirmada(true);
                  setCambiandoHora(false);
                  limpiarErrorCampo('fecha');
                  limpiarErrorCampo('hora_inicio');
                }}
              />
              {cambiandoHora && hora ? (
                <BotonPrincipal variante="texto" onClick={() => setCambiandoHora(false)}>
                  Mantener esta hora
                </BotonPrincipal>
              ) : null}
            </div>
          ) : requiereEstilista ? (
            <div className="reservar-vista__estilistas" role="listbox" aria-label="Estilistas">
              {estilistas.map((item) => (
                <OpcionEstilista
                  key={item.id}
                  item={item}
                  activa={estilista?.id === item.id}
                  onElegir={() => {
                    setEstilista(item);
                    limpiarErrorCampo('estilista_id');
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="reservar-vista__equipo">El equipo del salon atiende este horario. Elige el dia y la hora.</p>
          )}
          {erroresCampo.estilista_id && !cambiandoHora && horaConfirmada && hora && (
            <p className="reservar-vista__error-campo">{erroresCampo.estilista_id}</p>
          )}

          {horaConfirmada && hora && !cambiandoHora && (
          <div className="reservar-vista__acciones">
            <BotonPrincipal
              variante="texto"
              onClick={() => {
                if (searchParams.get('servicio')) {
                  navigate(RUTAS_PUBLICAS.citas(slug));
                  return;
                }
                setPaso(0);
              }}
            >
              Atras
            </BotonPrincipal>
            <BotonPrincipal
              onClick={avanzarDesdeFechaHora}
              anchoCompleto
              deshabilitado={cargandoHorarios}
            >
              Continuar
            </BotonPrincipal>
          </div>
          )}
        </section>
      )}

      {paso === 2 && servicio && (
        <section className="reservar-vista__seccion tarjeta-app">
          <h2>Tus datos</h2>
          <ResumenCita servicio={servicio} fecha={fecha} hora={hora} estilista={estilista} />
          <div className="reservar-vista__datos">
            <CampoFormulario
              etiqueta="Nombre completo"
              id="nombre"
              requerido
              error={erroresCampo.nombre}
            >
              <InputTexto
                id="nombre"
                capitalizar="palabras"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  limpiarErrorCampo('nombre');
                }}
                autoComplete="name"
                placeholder="Maria Lopez"
                required
                maxLength={120}
              />
            </CampoFormulario>
            <CampoFormulario
              etiqueta="Celular"
              id="telefono"
              requerido
              error={erroresCampo.telefono}
            >
              <input
                id="telefono"
                type="tel"
                inputMode="tel"
                value={telefono}
                onChange={(e) => {
                  setTelefono(e.target.value);
                  limpiarErrorCampo('telefono');
                }}
                autoComplete="tel"
                placeholder="300 123 4567"
                required
              />
            </CampoFormulario>
            <CampoFormulario
              etiqueta="Correo"
              id="correo"
              requerido
              error={erroresCampo.correo}
            >
              <InputTexto
                id="correo"
                type="email"
                value={correo}
                onChange={(e) => {
                  setCorreo(e.target.value);
                  limpiarErrorCampo('correo');
                }}
                autoComplete="email"
                placeholder="tu@correo.com"
                required
                maxLength={180}
              />
            </CampoFormulario>
            <p className="reservar-vista__nota">
              {requiereAbono
                ? 'En el siguiente paso veras los datos de transferencia y subiras el comprobante del abono.'
                : 'Te enviamos la confirmacion a este correo, con el nombre de la tienda y el boton para confirmar que si vas.'}
            </p>
          </div>
          {error && !modalAbonoAbierto && <MensajeError mensaje={error} />}
          <div className="reservar-vista__acciones">
            <BotonPrincipal variante="texto" onClick={() => setPaso(1)}>Atras</BotonPrincipal>
            <BotonPrincipal onClick={confirmarReserva} anchoCompleto deshabilitado={enviando}>
              {enviando
                ? 'Reservando...'
                : requiereAbono
                  ? 'Continuar al abono'
                  : 'Confirmar reserva'}
            </BotonPrincipal>
          </div>
        </section>
      )}
    </div>
  );
}
