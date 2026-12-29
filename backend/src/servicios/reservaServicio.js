import { pool } from '../configuracion/baseDatos.js';
import { conLiberacionTemprana, mapearConLimite } from '../utilidades/controlCarga.js';
import {
  MarcaRepositorio,
  ServicioRepositorio,
  ClienteRepositorio,
  ReservaRepositorio,
  SolicitudReagendamientoRepositorio,
  generarCodigoConfirmacion,
  parsearJsonCampo,
} from '../repositorios/index.js';
import { ClientePerfilServicio } from './clientePerfilServicio.js';
import { premioPuntosServicio } from './premioPuntosServicio.js';
import { CalendarioServicio } from './calendarioServicio.js';
import { mapearMarcaPublica } from './marcaServicio.js';
import { sincronizarFavoritosDesdeDisenosCita } from '../utilidades/sincronizarFavoritoDisenoGaleria.js';
import { verificarMarcaOperativa } from '../utilidades/marcaOperativa.js';
import { esFechaValida, esHoraValida } from '../utilidades/fechaHora.js';
import { email, requerido, telefono, validar, whatsappCliente } from '../utilidades/validador.js';
import { EstilistaRepositorio } from '../repositorios/estilistaRepositorio.js';
import { CitaDisenosGaleriaRepositorio } from '../repositorios/citaDisenosGaleriaRepositorio.js';
import { SeleccionesGaleriaTelefonoRepositorio } from '../repositorios/seleccionesGaleriaTelefonoRepositorio.js';
import { texto, entero } from '../utilidades/sanitizador.js';
import {
  calcularHorariosDisponibles,
  nombreDiaDesdeFecha,
  sumarMinutosAHora,
  normalizarHora,
  normalizarHorariosMarca,
  construirFechaHoraLocal,
  fechaEsPasada,
  filtrarHorasPasadas,
  cumpleAntelacionMinimaCliente,
  puedeCancelarCitaPublica,
  ANTELACION_MINIMA_CLIENTE_HORAS,
} from '../utilidades/horarios.js';
import { adquirirCandadoAgendaDia } from '../utilidades/candadoAgenda.js';
import { corteDeFila, corteDeMarcaId } from '../utilidades/relojMarca.js';
import { zonaHorariaDeFila } from '../utilidades/zonasPais.js';
import {
  esRutaComprobanteValida,
  leerAbonoDesdeJson,
} from '../utilidades/abonoReserva.js';
import { resolverRutaMedia } from '../utilidades/resolverRutaMedia.js';
import { normalizarRutaMediaAlmacenamiento } from '../utilidades/resolverRutaMedia.js';

export class ReservaServicio {
  constructor(deps = {}) {
    this.marcaRepo = deps.marcaRepo ?? new MarcaRepositorio();
    this.servicioRepo = deps.servicioRepo ?? new ServicioRepositorio();
    this.clienteRepo = deps.clienteRepo ?? new ClienteRepositorio();
    this.reservaRepo = deps.reservaRepo ?? new ReservaRepositorio();
    this.solicitudRepo = deps.solicitudRepo ?? new SolicitudReagendamientoRepositorio();
    this.calendario = deps.calendario ?? new CalendarioServicio();
    this.clientePerfil = deps.clientePerfil ?? new ClientePerfilServicio();
    this.estilistaRepo = deps.estilistaRepo ?? new EstilistaRepositorio();
    this.seleccionRepo = deps.seleccionRepo ?? new CitaDisenosGaleriaRepositorio();
    this.seleccionTelefonoRepo = deps.seleccionTelefonoRepo ?? new SeleccionesGaleriaTelefonoRepositorio();
  }

  async resolverEstilistaReserva(marcaId, estilistaIdEntrada) {
    const activas = await this.estilistaRepo.listarActivos(marcaId);
    if (activas.length === 0) return { estilistaId: null, estilista: null };

    const estilistaId = entero(estilistaIdEntrada);
    if (!estilistaId) {
      return {
        error: 'Elige una estilista.',
        errores: { estilista_id: 'Elige una estilista para continuar.' },
        codigoHttp: 422,
      };
    }

    const estilista = activas.find((fila) => fila.id === estilistaId);
    if (!estilista) {
      return {
        error: 'La estilista no esta disponible en esta marca.',
        errores: { estilista_id: 'Elige una estilista de la lista.' },
        codigoHttp: 422,
      };
    }

    return { estilistaId, estilista };
  }

  async obtenerDisponibilidad(marcaId, servicioId, fecha, estilistaIdEntrada = null) {
    if (!esFechaValida(fecha)) {
      return { error: 'Fecha invalida.', codigoHttp: 422 };
    }

    const [marca, servicio] = await Promise.all([
      this.marcaRepo.buscarPorIdCompleto(marcaId),
      this.servicioRepo.buscarActivoPorId(marcaId, servicioId),
    ]);

    if (!marca) return { error: 'Marca no encontrada.', codigoHttp: 404 };
    const operativa = verificarMarcaOperativa(marca);
    if (!operativa.ok) return { error: operativa.error, codigoHttp: operativa.codigoHttp };
    if (!servicio) return { error: 'Servicio no encontrado.', codigoHttp: 404 };

    const zona = zonaHorariaDeFila(marca);
    if (fechaEsPasada(fecha, zona)) {
      return { error: 'No puedes reservar en fechas pasadas.', codigoHttp: 422 };
    }

    const horarios = normalizarHorariosMarca(parsearJsonCampo(marca.horarios_json, {}));
    const dia = nombreDiaDesdeFecha(fecha);
    const horarioDia = horarios[dia];

    if (!horarioDia) {
      return { horarios: [], mensaje: 'La marca no atiende este dia.' };
    }

    const estilistaResuelto = await this.resolverEstilistaReserva(marcaId, estilistaIdEntrada);
    if (estilistaResuelto.error && estilistaIdEntrada) return estilistaResuelto;
    const estilistaId = estilistaResuelto.estilistaId ?? null;

    const citasOcupadas = await this.reservaRepo.listarOcupadasPorFecha(marcaId, fecha, estilistaId);
    let horariosDisponibles = calcularHorariosDisponibles({
      horarioDia,
      duracionMinutos: servicio.duracion_minutos,
      citasOcupadas,
    });

    horariosDisponibles = filtrarHorasPasadas(fecha, horariosDisponibles, zona);

    return {
      fecha,
      servicioId,
      duracionMinutos: servicio.duracion_minutos,
      horarios: horariosDisponibles,
    };
  }

  /**
   * @param {import('../tipos/dominio.js').ReservaEntradaPublica} datosEntrada
   * @returns {Promise<object | import('../tipos/dominio.js').ReservaErrorValidacion>}
   */
  async crearReservaPublica(datosEntrada) {
    const marcaId = entero(datosEntrada.marca_id ?? datosEntrada.marcaId);
    const servicioId = entero(datosEntrada.servicio_id ?? datosEntrada.servicioId);
    const fecha = texto(datosEntrada.fecha);
    const horaInicioRaw = texto(datosEntrada.hora_inicio ?? datosEntrada.horaInicio);
    const horaInicio = horaInicioRaw ? normalizarHora(horaInicioRaw) : '';
    const nombre = texto(datosEntrada.nombre, { capitalizar: 'palabras' });
    const telefonoOriginal = texto(datosEntrada.telefono);
    const telefonoCliente = telefonoOriginal.replace(/\D+/g, '');
    const correo = texto(datosEntrada.correo).trim().toLowerCase();

    const errores = validar(
      {
        marca_id: marcaId,
        servicio_id: servicioId,
        fecha,
        hora_inicio: horaInicio,
        nombre,
        telefono: telefonoCliente,
        correo,
      },
      {
        marca_id: (v) => (v ? null : 'La marca es obligatoria.'),
        servicio_id: (v) => (v ? null : 'El servicio es obligatorio.'),
        fecha: (v) => {
          if (!v) return 'Selecciona una fecha en el calendario.';
          return esFechaValida(v) ? null : 'Fecha invalida. Usa el formato AAAA-MM-DD.';
        },
        hora_inicio: (v) => {
          if (!v) return 'Selecciona un horario disponible.';
          return esHoraValida(v) ? null : 'Hora invalida. Usa el formato HH:MM (24 h).';
        },
        nombre: (v) => {
          if (!v || String(v).trim() === '') return 'Escribe tu nombre completo.';
          if (String(v).trim().length < 2) return 'El nombre debe tener al menos 2 caracteres.';
          if (String(v).trim().length > 120) return 'El nombre no puede superar 120 caracteres.';
          return null;
        },
        telefono: () => whatsappCliente(telefonoOriginal),
        correo: (v) => {
          if (!v || String(v).trim() === '') return 'Escribe tu correo para enviarte la confirmacion.';
          const err = email(v);
          return err ? 'Formato invalido. Ejemplo: tu@correo.com' : null;
        },
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Revisa los campos indicados.', errores, codigoHttp: 422 };
    }

    const marcaReloj = await this.marcaRepo.buscarPorIdCompleto(marcaId);
    if (!marcaReloj) return { error: 'Marca no encontrada.', codigoHttp: 404 };
    if (fechaEsPasada(fecha, zonaHorariaDeFila(marcaReloj))) {
      return { error: 'No puedes reservar en fechas pasadas.', codigoHttp: 422 };
    }

    const abonoConfig = leerAbonoDesdeJson(parsearJsonCampo(marcaReloj.configuracion_json, {}));
    const requiereAbono = Boolean(abonoConfig.requiereAbono);
    let comprobanteAbonoRuta = null;
    let abonoMonto = null;

    if (requiereAbono) {
      const rutaRaw = texto(
        datosEntrada.comprobante_abono_ruta ?? datosEntrada.comprobanteAbonoRuta
      )?.trim();
      const rutaNormalizada = normalizarRutaMediaAlmacenamiento(rutaRaw) || rutaRaw;
      if (!esRutaComprobanteValida(rutaNormalizada, marcaId)) {
        return {
          error: 'Debes subir el comprobante de transferencia del abono.',
          errores: { comprobante_abono: 'Adjunta el comprobante (JPG, PNG, WEBP o PDF, max. 5 MB).' },
          codigoHttp: 422,
        };
      }
      comprobanteAbonoRuta = rutaNormalizada;
      abonoMonto = abonoConfig.monto;
    }

    const estilistaResuelto = await this.resolverEstilistaReserva(
      marcaId,
      datosEntrada.estilista_id ?? datosEntrada.estilistaId
    );
    if (estilistaResuelto.error) return estilistaResuelto;

    const disponibilidad = await this.obtenerDisponibilidad(
      marcaId,
      servicioId,
      fecha,
      estilistaResuelto.estilistaId
    );
    if (disponibilidad.error) {
      return disponibilidad;
    }

    if (!disponibilidad.horarios.includes(horaInicio)) {
      return { error: 'El horario seleccionado ya no esta disponible.', codigoHttp: 409 };
    }

    const [marca, servicio] = await Promise.all([
      this.marcaRepo.buscarPorId(marcaId),
      this.servicioRepo.buscarActivoPorId(marcaId, servicioId),
    ]);

    const horaFin = sumarMinutosAHora(horaInicio, servicio.duracion_minutos);
    const codigoConfirmacion = generarCodigoConfirmacion();
    // Sin abono: confirmada al instante. Con abono: pendiente hasta que la marca valide el pago.
    const estadoCita = requiereAbono ? 'pendiente' : 'confirmada';

    if (requiereAbono) {
      try {
        await this.reservaRepo.asegurarColumnasAbono();
      } catch (err) {
        console.error('[abono] Faltan las columnas de abono. Ejecuta la migracion 029.', err.message);
        return {
          error: 'No pudimos registrar el abono en este momento. Escribe a la tienda para reservar.',
          codigoHttp: 503,
        };
      }
    }

    const conexion = conLiberacionTemprana(await pool.getConnection());

    try {
      await conexion.beginTransaction();

      await adquirirCandadoAgendaDia(conexion, {
        marcaId,
        fecha,
        estilistaId: estilistaResuelto.estilistaId,
      });

      const haySolapamiento = await this.reservaRepo.existeSolapamiento(
        conexion,
        marcaId,
        fecha,
        horaInicio,
        horaFin,
        null,
        estilistaResuelto.estilistaId
      );

      if (haySolapamiento) {
        await conexion.rollback();
        return { error: 'Ese horario acaba de ser reservado. Elige otro.', codigoHttp: 409 };
      }

      const cliente = await this.clienteRepo.buscarPorTelefono(marcaId, telefonoCliente, conexion);
      let clienteId;

      if (cliente) {
        clienteId = cliente.id;
        await this.clienteRepo.actualizarDatos(conexion, clienteId, { nombre, correo });
      } else {
        clienteId = await this.clienteRepo.crear(conexion, {
          marcaId,
          nombre,
          telefono: telefonoCliente,
          correo: correo || null,
        });
      }

      const citaId = await this.reservaRepo.crear(conexion, {
        marcaId,
        clienteId,
        servicioId,
        estilistaId: estilistaResuelto.estilistaId,
        codigoConfirmacion,
        fecha,
        horaInicio,
        horaFin,
        estado: estadoCita,
        comprobanteAbonoRuta,
        abonoMonto,
      });

      await conexion.commit();
      conexion.release(); // Avisos y lecturas posteriores no retienen la conexion.

      try {
        await this.seleccionTelefonoRepo.copiarACita(marcaId, telefonoCliente, citaId);
        await sincronizarFavoritosDesdeDisenosCita(marcaId, clienteId, [citaId], {
          seleccionRepo: this.seleccionRepo,
        });
      } catch (err) {
        console.error('[galeria] No se asociaron los disenos a la cita', citaId, err.message);
      }

      try {
        const { notificacionServicio } = await import('./notificacionServicio.js');
        await notificacionServicio.registrarNuevaCita({
          marcaId,
          citaId,
          origen: 'publica',
          clienteNombre: nombre,
          servicioNombre: servicio.nombre,
          fecha,
          horaInicio,
          esperandoAbono: requiereAbono,
        });
      } catch {
        // Notificacion no bloquea la reserva
      }

      try {
        const { googleCalendarServicio } = await import('./googleCalendarServicio.js');
        await googleCalendarServicio.sincronizarCita(marcaId, {
          fecha,
          horaInicio,
          horaFin,
          titulo: `${servicio.nombre} — ${nombre}`,
          descripcion: requiereAbono
            ? `Reserva con abono pendiente · ${codigoConfirmacion}`
            : `Reserva publica · ${codigoConfirmacion}`,
          clienteNombre: nombre,
        });
      } catch {
        // Sync opcional
      }

      const confirmacion = this.armarConfirmacion({
        id: citaId,
        codigoConfirmacion,
        fecha,
        horaInicio,
        horaFin,
        estado: estadoCita,
        servicio,
        marca,
        zonaHoraria: zonaHorariaDeFila(marca),
        cliente: { nombre, telefono: telefonoCliente, correo: correo || null },
        estilistaNombre: estilistaResuelto.estilista?.nombre ?? null,
        comprobanteAbonoRuta,
        abonoMonto,
        esperandoAbono: requiereAbono,
      });

      let avisos = null;
      if (!requiereAbono) {
        try {
          const { avisosConfirmacionServicio } = await import('./avisosConfirmacionServicio.js');
          const frontendUrl = (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
          const slug = marca.slug ?? '';
          const urlConfirmacion = `${frontendUrl}/m/${slug}/confirmacion/${codigoConfirmacion}`;
          const urlConfirmar = `${frontendUrl}/m/${slug}/confirmar/${codigoConfirmacion}`;
          avisos = await avisosConfirmacionServicio.enviarTrasReserva({
            marcaId,
            confirmacion,
            urlConfirmacion,
            urlConfirmar,
          });
        } catch {
          avisos = {
            resultados: [],
            contactarDirecto: true,
            contacto: {
              whatsapp: marca.whatsapp ?? null,
              telefono: marca.telefono ?? null,
              nombreComercial: marca.nombre_comercial ?? marca.nombreComercial ?? null,
              mensaje: 'Tu cita sigue activa. Comunícate directamente con la marca para confirmar los detalles.',
            },
          };
        }
      } else {
        avisos = {
          resultados: [],
          contactarDirecto: false,
          contacto: {
            whatsapp: marca.whatsapp ?? null,
            telefono: marca.telefono ?? null,
            nombreComercial: marca.nombre_comercial ?? marca.nombreComercial ?? null,
            mensaje: 'Tu cita quedo en espera de verificacion del abono. La tienda te confirmara cuando valide el comprobante.',
          },
        };
      }

      const premio = await premioPuntosServicio.reservarSiAlcanza(marcaId, clienteId, citaId);
      if (premio) {
        confirmacion.cita.descuentoPremio = premioPuntosServicio.descuentoDe(servicio.precio, premio);
      }

      return { confirmacion, avisos };
    } catch (err) {
      await conexion.rollback();
      if (err?.codigoHttp) {
        return { error: err.message, codigoHttp: err.codigoHttp };
      }
      throw err;
    } finally {
      conexion.release();
    }
  }

  async obtenerPorCodigo(codigo, slug) {
    const fila = await this.reservaRepo.buscarPorCodigo(codigo);
    if (!fila || !slug || String(fila.marca_slug) !== String(slug)) return null;

    const corte = await corteDeMarcaId(fila.marca_id);
    const confirmacion = this.armarConfirmacion({
      id: fila.id,
      codigoConfirmacion: fila.codigo_confirmacion,
      fecha: fila.fecha instanceof Date
        ? fila.fecha.toISOString().slice(0, 10)
        : String(fila.fecha).slice(0, 10),
      horaInicio: normalizarHora(String(fila.hora_inicio).slice(0, 5)),
      horaFin: normalizarHora(String(fila.hora_fin).slice(0, 5)),
      estado: fila.estado,
      zonaHoraria: corte?.zona,
      servicio: {
        id: fila.servicio_id,
        nombre: fila.servicio_nombre,
        duracion_minutos: fila.duracion_minutos,
        precio: fila.precio,
      },
      marca: {
        id: fila.marca_id,
        nombre_comercial: fila.nombre_comercial,
        slug: fila.marca_slug,
        direccion: fila.marca_direccion,
        color_principal: fila.color_principal,
        color_fondo: fila.color_fondo,
        color_texto: fila.color_texto,
      },
      cliente: {
        nombre: fila.cliente_nombre,
        telefono: fila.cliente_telefono,
        correo: fila.cliente_correo,
      },
      estilistaNombre: fila.estilista_nombre ?? null,
      comprobanteAbonoRuta: fila.comprobante_abono_ruta ?? null,
      abonoMonto: fila.abono_monto != null ? Number(fila.abono_monto) : null,
      esperandoAbono: Boolean(fila.comprobante_abono_ruta) && fila.estado === 'pendiente',
    });
    const premio = await premioPuntosServicio.porCita(fila.marca_id, fila.id);
    if (premio) {
      confirmacion.cita.descuentoPremio = premioPuntosServicio.descuentoDe(fila.precio, premio);
    }
    return confirmacion;
  }

  armarConfirmacion({
    id,
    codigoConfirmacion,
    fecha,
    horaInicio,
    horaFin,
    estado,
    servicio,
    marca,
    cliente,
    estilistaNombre = null,
    zonaHoraria = null,
    comprobanteAbonoRuta = null,
    abonoMonto = null,
    esperandoAbono = false,
  }) {
    const marcaPublica = mapearMarcaPublica(marca) ?? {
      nombreComercial: marca.nombre_comercial,
      slug: marca.slug,
      direccion: marca.direccion,
    };
    const zona = zonaHoraria || marcaPublica.zonaHoraria || zonaHorariaDeFila(marca);

    const titulo = `${servicio.nombre} — ${marcaPublica.nombreComercial}`;
    const fechaInicio = construirFechaHoraLocal(fecha, horaInicio);
    const fechaFin = construirFechaHoraLocal(fecha, horaFin);

    const descripcion = [
      `Servicio: ${servicio.nombre}`,
      `Cliente: ${cliente.nombre}`,
      `Codigo: ${codigoConfirmacion}`,
    ].join('\n');

    const datosCalendario = {
      codigo: codigoConfirmacion,
      titulo,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
      descripcion,
      ubicacion: marcaPublica.direccion ?? '',
      zona_horaria: zona,
    };

    const mensajeConfirmacion = esperandoAbono
      ? `Tu solicitud en ${marcaPublica.nombreComercial} quedo registrada para el ${fecha} a las ${horaInicio}. `
        + `Queda pendiente de confirmacion hasta que la tienda verifique el abono. Codigo: ${codigoConfirmacion}.`
      : `Tu cita en ${marcaPublica.nombreComercial} quedo registrada para el ${fecha} a las ${horaInicio}. `
        + `Servicio: ${servicio.nombre}. Codigo: ${codigoConfirmacion}.`;

    return {
      cita: {
        id,
        codigo: codigoConfirmacion,
        fecha,
        horaInicio,
        horaFin,
        estado,
        comprobanteAbono: comprobanteAbonoRuta ? resolverRutaMedia(comprobanteAbonoRuta) : null,
        abonoMonto: abonoMonto != null ? Number(abonoMonto) : null,
        esperandoAbono: Boolean(esperandoAbono),
        servicio: {
          id: servicio.id ?? servicio.servicio_id ?? null,
          nombre: servicio.nombre,
          duracionMinutos: servicio.duracion_minutos,
          precio: Number(servicio.precio),
        },
        marca: {
          nombreComercial: marcaPublica.nombreComercial,
          slug: marcaPublica.slug,
          direccion: marcaPublica.direccion,
          colorPrincipal: marcaPublica.colorPrincipal,
          colorFondo: marcaPublica.colorFondo,
          colorTexto: marcaPublica.colorTexto,
        },
        cliente: {
          nombre: cliente.nombre,
          telefono: cliente.telefono,
          correo: cliente.correo,
        },
        estilista: estilistaNombre ? { nombre: estilistaNombre } : null,
      },
      calendario: {
        enlaceGoogle: this.calendario.generarEnlaceGoogleCalendar(datosCalendario),
        icsContenido: this.calendario.generarArchivoIcs(datosCalendario),
        nombreArchivoIcs: `cita-${marcaPublica.slug ?? 'spa'}.ics`,
      },
      mensajeConfirmacion,
    };
  }

  formatearFechaCita(valor) {
    if (valor instanceof Date) return valor.toISOString().slice(0, 10);
    return String(valor).slice(0, 10);
  }

  async mapearCitaPublicaGestion(fila, zona = null) {
    const fecha = this.formatearFechaCita(fila.fecha);
    const horaInicio = normalizarHora(String(fila.hora_inicio).slice(0, 5));
    const horaFin = normalizarHora(String(fila.hora_fin).slice(0, 5));
    const zonaCita = zona || zonaHorariaDeFila(fila);
    const activa = ['pendiente', 'confirmada'].includes(fila.estado);
    const cumpleAntelacionReagendar = cumpleAntelacionMinimaCliente(
      fecha,
      horaInicio,
      ANTELACION_MINIMA_CLIENTE_HORAS,
      zonaCita
    );
    const puedeCancelar = activa && puedeCancelarCitaPublica(fecha, horaInicio, zonaCita);
    const solicitudPendiente = activa
      ? await this.solicitudRepo.buscarPendientePorCita(fila.id)
      : null;

    let mensajeRestriccion = null;
    if (activa && !puedeCancelar && !cumpleAntelacionReagendar) {
      mensajeRestriccion = 'La cita ya comenzo o finalizo. Ya no puedes cancelar ni reagendar en linea.';
    } else if (activa && !puedeCancelar) {
      mensajeRestriccion = 'La cita ya comenzo. Ya no puedes cancelar en linea.';
    } else if (activa && !cumpleAntelacionReagendar) {
      mensajeRestriccion = `Para reagendar necesitas al menos ${ANTELACION_MINIMA_CLIENTE_HORAS} horas de anticipacion. Aun puedes cancelar hasta la hora del servicio.`;
    }

    const comprobanteAbono = fila.comprobante_abono_ruta
      ? resolverRutaMedia(fila.comprobante_abono_ruta)
      : null;

    return {
      id: fila.id,
      codigo: fila.codigo_confirmacion,
      fecha,
      horaInicio,
      horaFin,
      estado: fila.estado,
      canceladaPor: fila.cancelada_por ?? null,
      comprobanteAbono,
      abonoMonto: fila.abono_monto != null ? Number(fila.abono_monto) : null,
      esperandoAbono: Boolean(comprobanteAbono) && fila.estado === 'pendiente',
      servicio: {
        id: fila.servicio_id,
        nombre: fila.servicio_nombre,
        duracionMinutos: fila.duracion_minutos,
        precio: Number(fila.precio),
      },
      marca: {
        id: fila.marca_id,
        nombreComercial: fila.nombre_comercial,
        slug: fila.marca_slug,
        direccion: fila.marca_direccion,
      },
      cliente: {
        nombre: fila.cliente_nombre,
        telefono: fila.cliente_telefono,
      },
      activa,
      puedeCancelar: puedeCancelar && !solicitudPendiente,
      puedeReagendar: activa && cumpleAntelacionReagendar && !solicitudPendiente,
      mensajeRestriccion,
      solicitudReagendamiento: solicitudPendiente
        ? {
            id: solicitudPendiente.id,
            fechaSolicitada: this.formatearFechaCita(solicitudPendiente.fecha_solicitada),
            horaInicioSolicitada: normalizarHora(String(solicitudPendiente.hora_inicio_solicitada).slice(0, 5)),
            horaFinSolicitada: normalizarHora(String(solicitudPendiente.hora_fin_solicitada).slice(0, 5)),
            estado: solicitudPendiente.estado,
          }
        : null,
    };
  }

  async actualizarCelular(marcaId, telefonoActual, telefonoNuevo) {
    const actual = texto(telefonoActual).replace(/\D+/g, '');
    const nuevo = texto(telefonoNuevo).replace(/\D+/g, '');

    const errores = validar(
      { marca_id: marcaId, telefono: actual, telefono_nuevo: nuevo },
      {
        marca_id: (v) => (v ? null : 'La marca es obligatoria.'),
        telefono: (v) => requerido(v, 'telefono') ?? telefono(v),
        telefono_nuevo: (v) => requerido(v, 'telefono') ?? telefono(v),
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Datos incorrectos.', codigoHttp: 422 };
    }

    if (actual === nuevo) return this.consultarCitas(marcaId, { telefono: actual });

    const cliente = await this.clienteRepo.buscarPorTelefono(marcaId, actual);
    if (!cliente) {
      return { error: 'No encontramos citas con ese celular.', codigoHttp: 404 };
    }

    const ocupado = await this.clienteRepo.buscarPorTelefono(marcaId, nuevo);
    if (ocupado && Number(ocupado.id) !== Number(cliente.id)) {
      return { error: 'Ese celular ya esta registrado en este salon.', codigoHttp: 409 };
    }

    const actualizado = await this.clienteRepo.actualizarTelefono(marcaId, cliente.id, nuevo);
    if (!actualizado) {
      return { error: 'No se pudo actualizar el celular.', codigoHttp: 400 };
    }

    await this.seleccionRepo.reasignarTelefono(marcaId, actual, nuevo);
    await this.seleccionTelefonoRepo.reasignarTelefono(marcaId, actual, nuevo);
    return this.consultarCitas(marcaId, { telefono: nuevo });
  }

  async consultarCitas(marcaId, { telefono: telefonoEntrada }) {
    const tel = texto(telefonoEntrada).replace(/\D+/g, '');

    const errores = validar(
      { marca_id: marcaId, telefono: tel },
      {
        marca_id: (v) => (v ? null : 'La marca es obligatoria.'),
        telefono: (v) => requerido(v, 'telefono') ?? telefono(v),
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Datos incorrectos.', codigoHttp: 422 };
    }

    const marca = await this.marcaRepo.buscarPorId(marcaId);
    if (!marca) return { error: 'Marca no encontrada.', codigoHttp: 404 };
    const operativa = verificarMarcaOperativa(marca);
    if (!operativa.ok) return { error: operativa.error, codigoHttp: operativa.codigoHttp };

    const corte = corteDeFila(marca);
    await this.reservaRepo.reabrirCitasSinPrestacion(marcaId);

    const auth = await this.clientePerfil.autenticarCliente(marcaId, tel);
    if (auth.error) return auth;

    const { cliente } = auth;

    let filas = await this.reservaRepo.listarActivasPorTelefono(marcaId, tel, corte);
    filas = filas.filter(
      (fila) => Number(fila.cliente_id) === Number(cliente.id)
    );

    const citas = await mapearConLimite(filas, (f) => this.mapearCitaPublicaGestion(f, corte.zona));
    await sincronizarFavoritosDesdeDisenosCita(
      marcaId,
      cliente.id,
      citas.map((c) => c.id)
    );
    const perfil = await this.clientePerfil.obtenerPerfil(marcaId, cliente.id);
    const citaPremio = perfil.premio?.premioPendiente?.citaId;
    if (citaPremio) {
      for (const cita of citas) {
        if (Number(cita.id) !== Number(citaPremio)) continue;
        cita.descuentoPremio = premioPuntosServicio.descuentoDe(cita.servicio.precio, perfil.premio.premioPendiente);
      }
    }

    return {
      cliente: {
        id: cliente.id,
        nombre: cliente.nombre,
        telefono: cliente.telefono,
        correo: cliente.correo,
        puntos: perfil.puntos,
        premio: perfil.premio,
        totalFavoritos: perfil.totalFavoritos,
        serviciosCompletados: perfil.serviciosCompletados,
      },
      favoritos: perfil.favoritos,
      citas,
      antelacionReagendarHoras: ANTELACION_MINIMA_CLIENTE_HORAS,
      cancelacionHastaInicio: true,
    };
  }

  async verificarAccesoCita(codigo, telefonoEntrada, marcaId = null) {
    const tel = texto(telefonoEntrada).replace(/\D+/g, '');
    const codigoNorm = texto(codigo).toUpperCase();

    const fila = marcaId
      ? await this.reservaRepo.buscarPorCodigoYMarca(codigoNorm, marcaId)
      : await this.reservaRepo.buscarPorCodigo(codigoNorm);

    if (!fila) return { error: 'Cita no encontrada.', codigoHttp: 404 };
    if (fila.cliente_telefono !== tel) {
      return { error: 'El telefono no coincide con esta reserva.', codigoHttp: 403 };
    }

    return { fila };
  }

  async confirmarAsistenciaPublica(codigo, slug) {
    const codigoLimpio = String(codigo ?? '').trim().toUpperCase();
    const slugLimpio = String(slug ?? '').trim();
    if (!codigoLimpio || !slugLimpio) {
      return { error: 'Reserva no encontrada.', codigoHttp: 404 };
    }

    const fila = await this.reservaRepo.buscarPorCodigo(codigoLimpio);
    if (!fila || String(fila.marca_slug) !== slugLimpio) {
      return { error: 'Reserva no encontrada.', codigoHttp: 404 };
    }

    if (fila.estado === 'confirmada') {
      const confirmacion = await this.obtenerPorCodigo(codigoLimpio, slugLimpio);
      return { confirmacion, yaConfirmada: true };
    }

    if (fila.estado !== 'pendiente') {
      return { error: 'Esta cita ya no se puede confirmar.', codigoHttp: 409 };
    }

    await this.reservaRepo.actualizar(pool, fila.marca_id, fila.id, { estado: 'confirmada' });

    try {
      const { notificacionServicio } = await import('./notificacionServicio.js');
      await notificacionServicio.registrarConfirmacionCliente({
        marcaId: fila.marca_id,
        citaId: fila.id,
        clienteNombre: fila.cliente_nombre,
        servicioNombre: fila.servicio_nombre,
        fecha: this.formatearFechaCita(fila.fecha),
        horaInicio: normalizarHora(String(fila.hora_inicio).slice(0, 5)),
      });
    } catch {
      // La confirmacion de la clienta no depende del aviso interno
    }

    try {
      const { notificarCitaConfirmada } = await import('./whatsappServicio.js');
      await notificarCitaConfirmada({
        marcaId: fila.marca_id,
        telefono: fila.cliente_telefono,
        nombreMarca: fila.nombre_comercial ?? 'tu cita',
        slug: fila.marca_slug ?? '',
        servicioNombre: fila.servicio_nombre ?? 'Servicio',
        fecha: this.formatearFechaCita(fila.fecha),
        horaInicio: normalizarHora(String(fila.hora_inicio).slice(0, 5)),
        codigo: fila.codigo_confirmacion,
      });
    } catch {
      // WhatsApp no bloquea la confirmacion
    }

    const confirmacion = await this.obtenerPorCodigo(codigoLimpio, slugLimpio);
    return { confirmacion, yaConfirmada: false };
  }

  async cancelarReservaPublica(marcaId, codigo, telefono) {
    const corte = await corteDeMarcaId(marcaId);
    await this.reservaRepo.reabrirCitasSinPrestacion(marcaId);

    const acceso = await this.verificarAccesoCita(codigo, telefono, marcaId);
    if (acceso.error) return acceso;

    const { fila } = acceso;
    const fecha = this.formatearFechaCita(fila.fecha);
    const horaInicio = normalizarHora(String(fila.hora_inicio).slice(0, 5));

    if (!['pendiente', 'confirmada'].includes(fila.estado)) {
      return { error: 'Esta cita ya no esta activa.', codigoHttp: 409 };
    }

    if (!puedeCancelarCitaPublica(fecha, horaInicio, corte?.zona)) {
      return {
        error: 'Ya no puedes cancelar: la hora del servicio ya comenzo o la cita fue atendida.',
        codigoHttp: 422,
      };
    }

    const pendiente = await this.solicitudRepo.buscarPendientePorCita(fila.id);
    if (pendiente) {
      await this.solicitudRepo.actualizarEstado(null, fila.marca_id, pendiente.id, 'rechazada');
    }

    const conexion = conLiberacionTemprana(await pool.getConnection());

    try {
      await conexion.beginTransaction();
      await this.reservaRepo.actualizar(conexion, fila.marca_id, fila.id, {
        estado: 'cancelada',
        canceladaPor: 'cliente',
      });
      await conexion.commit();
      conexion.release(); // Avisos y lecturas posteriores no retienen la conexion.
    } catch (err) {
      await conexion.rollback();
      throw err;
    } finally {
      conexion.release();
    }

    await premioPuntosServicio.liberarCita(fila.marca_id, fila.id);

    try {
      const { notificacionServicio } = await import('./notificacionServicio.js');
      await notificacionServicio.registrarCancelacionCliente({
        marcaId: fila.marca_id,
        citaId: fila.id,
        clienteNombre: fila.cliente_nombre,
        servicioNombre: fila.servicio_nombre,
        fecha,
        horaInicio,
      });
    } catch {
      // Notificacion opcional
    }

    const actualizada = await this.reservaRepo.buscarPorCodigo(codigo);
    return { cita: await this.mapearCitaPublicaGestion(actualizada, corte?.zona) };
  }

  async solicitarReagendamiento(marcaId, codigo, telefono, nuevaFecha, nuevaHora) {
    const corte = await corteDeMarcaId(marcaId);
    const acceso = await this.verificarAccesoCita(codigo, telefono, marcaId);
    if (acceso.error) return acceso;

    const { fila } = acceso;
    const fechaActual = this.formatearFechaCita(fila.fecha);
    const horaActual = normalizarHora(String(fila.hora_inicio).slice(0, 5));
    const fecha = texto(nuevaFecha);
    const horaInicio = normalizarHora(texto(nuevaHora));

    const errores = validar(
      { fecha, hora_inicio: horaInicio },
      {
        fecha: (v) => requerido(v, 'fecha') ?? (esFechaValida(v) ? null : 'Fecha invalida.'),
        hora_inicio: (v) => requerido(v, 'hora_inicio') ?? (esHoraValida(v) ? null : 'Hora invalida.'),
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Datos invalidos.', errores, codigoHttp: 422 };
    }

    if (!['pendiente', 'confirmada'].includes(fila.estado)) {
      return { error: 'Esta cita ya no esta activa.', codigoHttp: 409 };
    }

    if (!cumpleAntelacionMinimaCliente(fechaActual, horaActual, ANTELACION_MINIMA_CLIENTE_HORAS, corte?.zona)) {
      return {
        error: `Solo puedes reagendar con al menos ${ANTELACION_MINIMA_CLIENTE_HORAS} horas de anticipacion.`,
        codigoHttp: 422,
      };
    }

    const pendiente = await this.solicitudRepo.buscarPendientePorCita(fila.id);
    if (pendiente) {
      return { error: 'Ya tienes una solicitud de reagendamiento pendiente.', codigoHttp: 409 };
    }

    if (fechaActual === fecha && horaActual === horaInicio) {
      return { error: 'Elige una fecha u hora distinta a la actual.', codigoHttp: 422 };
    }

    const disponibilidad = await this.obtenerDisponibilidad(fila.marca_id, fila.servicio_id, fecha);
    if (disponibilidad.error) return disponibilidad;

    if (!disponibilidad.horarios.includes(horaInicio)) {
      return { error: 'El horario seleccionado no esta disponible.', codigoHttp: 409 };
    }

    const horaFin = sumarMinutosAHora(horaInicio, fila.duracion_minutos);
    const conexion = conLiberacionTemprana(await pool.getConnection());

    try {
      await conexion.beginTransaction();

      await adquirirCandadoAgendaDia(conexion, {
        marcaId: fila.marca_id,
        fecha,
        estilistaId: fila.estilista_id,
      });

      const solapa = await this.reservaRepo.existeSolapamiento(
        conexion,
        fila.marca_id,
        fecha,
        horaInicio,
        horaFin,
        fila.id,
        fila.estilista_id
      );

      if (solapa) {
        await conexion.rollback();
        return { error: 'Ese horario acaba de ser reservado. Elige otro.', codigoHttp: 409 };
      }

      const solicitudId = await this.solicitudRepo.crear(conexion, {
        marcaId: fila.marca_id,
        citaId: fila.id,
        fechaActual,
        horaActual,
        fechaSolicitada: fecha,
        horaInicioSolicitada: horaInicio,
        horaFinSolicitada: horaFin,
      });

      await conexion.commit();
      conexion.release(); // Avisos y lecturas posteriores no retienen la conexion.

      try {
        const { notificacionServicio } = await import('./notificacionServicio.js');
        await notificacionServicio.registrarSolicitudReagendamiento({
          marcaId: fila.marca_id,
          citaId: fila.id,
          clienteNombre: fila.cliente_nombre,
          servicioNombre: fila.servicio_nombre,
          fechaActual,
          horaActual,
          fechaSolicitada: fecha,
          horaSolicitada: horaInicio,
        });
      } catch {
        // Notificacion opcional
      }

      const cita = await this.mapearCitaPublicaGestion(
        await this.reservaRepo.buscarPorCodigo(codigo),
        corte?.zona
      );

      return {
        cita,
        solicitudId,
        mensaje: 'Solicitud enviada. El administrador confirmara el nuevo horario.',
      };
    } catch (err) {
      await conexion.rollback();
      if (err?.codigoHttp) {
        return { error: err.message, codigoHttp: err.codigoHttp };
      }
      throw err;
    } finally {
      conexion.release();
    }
  }
}
