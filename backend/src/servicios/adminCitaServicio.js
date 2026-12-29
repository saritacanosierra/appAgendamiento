import { pool } from '../configuracion/baseDatos.js';
import { conLiberacionTemprana } from '../utilidades/controlCarga.js';
import {
  ReservaRepositorio,
  ClienteRepositorio,
  ServicioRepositorio,
  MarcaRepositorio,
  SolicitudReagendamientoRepositorio,
  generarCodigoConfirmacion,
} from '../repositorios/index.js';
import { CitaDisenosGaleriaRepositorio } from '../repositorios/citaDisenosGaleriaRepositorio.js';
import { SeleccionesGaleriaTelefonoRepositorio } from '../repositorios/seleccionesGaleriaTelefonoRepositorio.js';
import { adjuntarDisenosGaleriaACitas } from '../utilidades/adjuntarDisenosGaleria.js';
import {
  mapearCitaAdmin,
  mapearClienteAdmin,
  rangoSemanaDesdeFecha,
} from '../utilidades/mapeadorCitas.js';
import { esFechaValida, esHoraValida } from '../utilidades/fechaHora.js';
import { requerido, telefono, email, validar } from '../utilidades/validador.js';
import { texto, entero } from '../utilidades/sanitizador.js';
import { premioPuntosServicio } from './premioPuntosServicio.js';
import { ReservaServicio } from './reservaServicio.js';
import { EstilistaRepositorio } from '../repositorios/estilistaRepositorio.js';
import { normalizarHora, sumarMinutosAHora, nombreDiaDesdeFecha, normalizarHorariosMarca, horarioPermitidoParaCita, citaServicioYaInicio } from '../utilidades/horarios.js';
import { parsearJsonCampo } from '../utilidades/mapeador.js';
import { adquirirCandadoAgendaDia } from '../utilidades/candadoAgenda.js';
import { corteDeMarcaId } from '../utilidades/relojMarca.js';

const ESTADOS_VALIDOS = ['pendiente', 'confirmada', 'cancelada', 'completada'];
const CANCELADA_POR_VALIDOS = ['admin', 'cliente', 'inasistencia'];

export class AdminCitaServicio {
  constructor(deps = {}) {
    this.citaRepo = deps.citaRepo ?? new ReservaRepositorio();
    this.clienteRepo = deps.clienteRepo ?? new ClienteRepositorio();
    this.servicioRepo = deps.servicioRepo ?? new ServicioRepositorio();
    this.marcaRepo = deps.marcaRepo ?? new MarcaRepositorio();
    this.solicitudRepo = deps.solicitudRepo ?? new SolicitudReagendamientoRepositorio();
    this.seleccionRepo = deps.seleccionRepo ?? new CitaDisenosGaleriaRepositorio();
    this.seleccionTelefonoRepo = deps.seleccionTelefonoRepo ?? new SeleccionesGaleriaTelefonoRepositorio();
    this.estilistaRepo = deps.estilistaRepo ?? new EstilistaRepositorio();
    this.reservaServicio = deps.reservaServicio ?? new ReservaServicio();
  }

  async listarCitas(marcaId, filtros = {}) {
    await this.citaRepo.reabrirCitasSinPrestacion(marcaId);
    const filas = await this.citaRepo.listarPorMarca(marcaId, filtros);
    const citas = filas.map(mapearCitaAdmin);
    return adjuntarDisenosGaleriaACitas(citas, marcaId, this.seleccionRepo);
  }

  async obtenerAgenda(marcaId, fecha, vista = 'dia') {
    if (!esFechaValida(fecha)) {
      return { error: 'Fecha invalida.', codigoHttp: 422 };
    }

    let filtros = {};
    if (vista === 'semana') {
      filtros = rangoSemanaDesdeFecha(fecha);
    } else {
      filtros = { fecha };
    }

    const citas = await this.listarCitas(marcaId, filtros);

    return {
      vista,
      fechaReferencia: fecha,
      rango: vista === 'semana' ? filtros : { fecha },
      citas,
      resumen: {
        total: citas.length,
        pendientes: citas.filter((c) => c.estado === 'pendiente').length,
        confirmadas: citas.filter((c) => c.estado === 'confirmada').length,
      },
    };
  }

  async crearCitaAdmin(marcaId, datos) {
    const servicioId = entero(datos.servicio_id ?? datos.servicioId);
    const clienteId = entero(datos.cliente_id ?? datos.clienteId);
    const fecha = texto(datos.fecha);
    const horaCruda = texto(datos.hora_inicio ?? datos.horaInicio);
    const horaInicio = horaCruda.includes(':') ? normalizarHora(horaCruda) : horaCruda;
    const estado = texto(datos.estado) || 'confirmada';
    const notasInternas = texto(datos.notas_internas ?? datos.notasInternas) || null;

    const errores = validar(
      { servicio_id: servicioId, fecha, hora_inicio: horaInicio, estado },
      {
        servicio_id: (v) => (v ? null : 'El servicio es obligatorio.'),
        fecha: (v) => requerido(v, 'fecha') ?? (esFechaValida(v) ? null : 'Fecha invalida.'),
        hora_inicio: (v) => requerido(v, 'hora_inicio') ?? (esHoraValida(v) ? null : 'Hora invalida.'),
        estado: (v) => (ESTADOS_VALIDOS.includes(v) ? null : 'Estado invalido.'),
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Datos invalidos.', errores, codigoHttp: 422 };
    }

    const servicio = await this.servicioRepo.buscarActivoPorId(marcaId, servicioId);
    if (!servicio) return { error: 'Servicio no encontrado.', codigoHttp: 404 };

    let idCliente = clienteId;

    if (!idCliente) {
      const nombre = texto(datos.nombre, { capitalizar: 'palabras' });
      const tel = texto(datos.telefono).replace(/\D+/g, '');
      const correoCliente = texto(datos.correo).trim().toLowerCase() || null;

      const errCliente = validar(
        { nombre, telefono: tel, correo: correoCliente },
        {
          nombre: (v) => requerido(v, 'nombre'),
          telefono: (v) => requerido(v, 'telefono') ?? telefono(v),
          correo: (v) => {
            if (!v) return 'El correo de la clienta es obligatorio para enviar la confirmacion.';
            return email(v);
          },
        }
      );

      if (Object.keys(errCliente).length > 0) {
        return { error: 'Cliente invalido.', errores: errCliente, codigoHttp: 422 };
      }

      const existente = await this.clienteRepo.buscarPorTelefono(marcaId, tel);
      if (existente) {
        idCliente = existente.id;
        if (correoCliente) {
          await this.clienteRepo.actualizarDatos(pool, idCliente, {
            nombre: existente.nombre,
            correo: correoCliente,
          });
        }
      } else {
        idCliente = await this.clienteRepo.crear(null, {
          marcaId,
          nombre,
          telefono: tel,
          correo: correoCliente,
        });
      }
    } else {
      const cliente = await this.clienteRepo.buscarPorId(marcaId, idCliente);
      if (!cliente) return { error: 'Cliente no encontrado.', codigoHttp: 404 };
      const correoCliente = texto(datos.correo).trim().toLowerCase() || null;
      if (correoCliente) {
        const errCorreo = email(correoCliente);
        if (errCorreo) {
          return { error: 'Cliente invalido.', errores: { correo: errCorreo }, codigoHttp: 422 };
        }
        await this.clienteRepo.actualizarDatos(pool, idCliente, {
          nombre: cliente.nombre,
          correo: correoCliente,
        });
      } else if (!cliente.correo) {
        return {
          error: 'Cliente invalido.',
          errores: { correo: 'El correo de la clienta es obligatorio para enviar la confirmacion.' },
          codigoHttp: 422,
        };
      }
    }

    const horaFin = sumarMinutosAHora(horaInicio, servicio.duracion_minutos);

    const marca = await this.marcaRepo.buscarPorIdCompleto(marcaId);
    if (marca) {
      const horarios = normalizarHorariosMarca(parsearJsonCampo(marca.horarios_json, {}));
      const dia = nombreDiaDesdeFecha(fecha);
      const permitido = horarioPermitidoParaCita(horarios[dia], horaInicio, servicio.duracion_minutos);
      if (!permitido.ok) {
        return { error: permitido.error, codigoHttp: 409 };
      }
    }

    const activas = await this.estilistaRepo.listarActivos(marcaId);
    const estilistaIdPedido = entero(datos.estilista_id ?? datos.estilistaId);
    let estilistaId = null;
    if (activas.length > 0) {
      if (!estilistaIdPedido) {
        return {
          error: 'Elige una estilista.',
          errores: { estilista_id: 'Elige una estilista para continuar.' },
          codigoHttp: 422,
        };
      }
      if (!activas.some((fila) => Number(fila.id) === Number(estilistaIdPedido))) {
        return {
          error: 'La estilista no esta disponible en esta marca.',
          errores: { estilista_id: 'Elige una estilista de la lista.' },
          codigoHttp: 422,
        };
      }
      estilistaId = estilistaIdPedido;
    }

    const disponibilidad = await this.reservaServicio.obtenerDisponibilidad(
      marcaId,
      servicioId,
      fecha,
      estilistaId
    );
    if (disponibilidad.error) {
      return disponibilidad;
    }
    if (!disponibilidad.horarios.includes(horaInicio)) {
      return { error: 'Horario no disponible.', codigoHttp: 409 };
    }

    const conexion = conLiberacionTemprana(await pool.getConnection());

    try {
      await conexion.beginTransaction();

      await adquirirCandadoAgendaDia(conexion, {
        marcaId,
        fecha,
        estilistaId,
      });

      const solapa = await this.citaRepo.existeSolapamiento(
        conexion,
        marcaId,
        fecha,
        horaInicio,
        horaFin,
        null,
        estilistaId
      );

      if (solapa) {
        await conexion.rollback();
        return { error: 'Horario no disponible.', codigoHttp: 409 };
      }

      const citaId = await this.citaRepo.crear(conexion, {
        marcaId,
        clienteId: idCliente,
        servicioId,
        estilistaId,
        codigoConfirmacion: generarCodigoConfirmacion(),
        fecha,
        horaInicio,
        horaFin,
        estado,
        notasInternas,
      });

      await conexion.commit();
      conexion.release(); // Avisos y lecturas posteriores no retienen la conexion.

      const clienteFila = await this.clienteRepo.buscarPorId(marcaId, idCliente);

      try {
        const { notificacionServicio } = await import('./notificacionServicio.js');
        await notificacionServicio.registrarNuevaCita({
          marcaId,
          citaId,
          origen: 'admin',
          clienteNombre: clienteFila?.nombre ?? 'Cliente',
          servicioNombre: servicio.nombre,
          fecha,
          horaInicio,
        });
      } catch {
        // Notificacion no bloquea la cita
      }

      try {
        const { googleCalendarServicio } = await import('./googleCalendarServicio.js');
        await googleCalendarServicio.sincronizarCita(marcaId, {
          fecha,
          horaInicio,
          horaFin,
          titulo: `${servicio.nombre} — ${clienteFila?.nombre ?? 'Cliente'}`,
          descripcion: `Cita admin · ${citaId}`,
          clienteNombre: clienteFila?.nombre,
        });
      } catch {
        // Sync opcional
      }

      await premioPuntosServicio.reservarSiAlcanza(marcaId, idCliente, citaId);

      const cita = mapearCitaAdmin(await this.citaRepo.buscarPorId(marcaId, citaId));

      if (estado === 'confirmada') {
        await this.avisarConfirmacionWhatsapp(marcaId, cita);
        await this.avisarConfirmacionCorreo(marcaId, cita);
      }

      return { cita };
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

  async actualizarCita(marcaId, citaId, datos) {
    const citaActual = await this.citaRepo.buscarPorId(marcaId, citaId);
    if (!citaActual) return { error: 'Cita no encontrada.', codigoHttp: 404 };

    const fecha = datos.fecha !== undefined ? texto(datos.fecha) : formatearFecha(citaActual.fecha);
    const horaInicio = datos.hora_inicio ?? datos.horaInicio
      ? normalizarHora(texto(datos.hora_inicio ?? datos.horaInicio))
      : normalizarHora(String(citaActual.hora_inicio));
    const estado = datos.estado !== undefined ? texto(datos.estado) : citaActual.estado;
    const notasInternas = datos.notas_internas ?? datos.notasInternas !== undefined
      ? texto(datos.notas_internas ?? datos.notasInternas)
      : citaActual.notas_internas;
    const canceladaPorSolicitada = texto(datos.cancelada_por ?? datos.canceladaPor) || null;

    if (estado && !ESTADOS_VALIDOS.includes(estado)) {
      return { error: 'Estado invalido.', codigoHttp: 422 };
    }

    if (canceladaPorSolicitada && !CANCELADA_POR_VALIDOS.includes(canceladaPorSolicitada)) {
      return { error: 'Origen de cancelacion invalido.', codigoHttp: 422 };
    }

    let canceladaPor;
    if (estado === 'cancelada' && citaActual.estado !== 'cancelada') {
      canceladaPor = canceladaPorSolicitada || 'admin';
    } else if (estado !== 'cancelada') {
      canceladaPor = null;
    }

    const servicio = await this.servicioRepo.buscarActivoPorId(marcaId, citaActual.servicio_id);
    const horaFin = sumarMinutosAHora(horaInicio, servicio?.duracion_minutos ?? 60);

    if (estado !== 'cancelada') {
      const marca = await this.marcaRepo.buscarPorIdCompleto(marcaId);
      if (marca && servicio) {
        const horarios = normalizarHorariosMarca(parsearJsonCampo(marca.horarios_json, {}));
        const dia = nombreDiaDesdeFecha(fecha);
        const permitido = horarioPermitidoParaCita(horarios[dia], horaInicio, servicio.duracion_minutos);
        if (!permitido.ok) {
          return { error: permitido.error, codigoHttp: 409 };
        }
      }
    }

    const conexion = conLiberacionTemprana(await pool.getConnection());

    try {
      await conexion.beginTransaction();

      if (estado !== 'cancelada') {
        await adquirirCandadoAgendaDia(conexion, {
          marcaId,
          fecha,
          estilistaId: citaActual.estilista_id,
        });

        const solapa = await this.citaRepo.existeSolapamiento(
          conexion,
          marcaId,
          fecha,
          horaInicio,
          horaFin,
          citaId,
          citaActual.estilista_id
        );

        if (solapa) {
          await conexion.rollback();
          return { error: 'Horario no disponible.', codigoHttp: 409 };
        }
      }

      await this.citaRepo.actualizar(conexion, marcaId, citaId, {
        fecha,
        horaInicio,
        horaFin,
        estado,
        notasInternas,
        ...(canceladaPor !== undefined ? { canceladaPor } : {}),
      });

      await conexion.commit();
      conexion.release(); // Avisos y lecturas posteriores no retienen la conexion.

      if (citaActual.estado !== 'cancelada' && estado === 'cancelada') {
        await premioPuntosServicio.liberarCita(marcaId, citaId);
      }

      const cita = mapearCitaAdmin(await this.citaRepo.buscarPorId(marcaId, citaId));

      if (citaActual.estado !== 'confirmada' && estado === 'confirmada') {
        await this.avisarConfirmacionWhatsapp(marcaId, cita);
        await this.avisarConfirmacionCorreo(marcaId, cita);
      }

      return { cita };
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

  async avisarConfirmacionWhatsapp(marcaId, cita) {
    try {
      const marca = await this.marcaRepo.buscarPorIdCompleto(marcaId);
      const { notificarCitaConfirmada } = await import('./whatsappServicio.js');
      await notificarCitaConfirmada({
        marcaId,
        telefono: cita?.cliente?.telefono,
        nombreMarca: marca?.nombre_comercial ?? 'tu cita',
        slug: marca?.slug ?? '',
        servicioNombre: cita?.servicio?.nombre ?? 'Servicio',
        fecha: cita?.fecha,
        horaInicio: cita?.horaInicio,
        codigo: cita?.codigo,
      });
    } catch {
      // La cita ya quedo confirmada
    }
  }

  async avisarConfirmacionCorreo(marcaId, cita) {
    try {
      const marca = await this.marcaRepo.buscarPorIdCompleto(marcaId);
      const slug = marca?.slug ?? '';
      const codigo = cita?.codigo;
      if (!slug || !codigo) return;

      const reservaServicio = new ReservaServicio();
      const confirmacion = await reservaServicio.obtenerPorCodigo(codigo, slug);
      if (!confirmacion) return;

      const frontendUrl = (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
      const { avisosConfirmacionServicio } = await import('./avisosConfirmacionServicio.js');
      await avisosConfirmacionServicio.enviarCorreoConfirmacion({
        marcaId,
        confirmacion,
        urlConfirmacion: `${frontendUrl}/m/${slug}/confirmacion/${codigo}`,
        urlConfirmar: `${frontendUrl}/m/${slug}/confirmar/${codigo}`,
      });
    } catch {
      // El correo no bloquea la cita
    }
  }

  async cancelarCita(marcaId, citaId, {
    inasistencia = false,
    notificarAbonoNoValidado = false,
  } = {}) {
    const citaActual = await this.citaRepo.buscarPorId(marcaId, citaId);
    if (!citaActual) return { error: 'Cita no encontrada.', codigoHttp: 404 };

    if (!['pendiente', 'confirmada'].includes(citaActual.estado)) {
      return { error: 'Esta cita ya no se puede cancelar.', codigoHttp: 409 };
    }

    const eraEsperandoAbono = Boolean(citaActual.comprobante_abono_ruta)
      && citaActual.estado === 'pendiente';

    const fecha = formatearFecha(citaActual.fecha);
    const horaInicio = normalizarHora(String(citaActual.hora_inicio));
    const corte = await corteDeMarcaId(marcaId);
    const yaInicio = citaServicioYaInicio(fecha, horaInicio, corte.zona);
    const canceladaPor = inasistencia || yaInicio ? 'inasistencia' : 'admin';

    await this.solicitudRepo.rechazarPendientesDeCita(null, marcaId, citaId);
    const resultado = await this.actualizarCita(marcaId, citaId, {
      estado: 'cancelada',
      canceladaPor,
    });

    if (
      !resultado.error
      && notificarAbonoNoValidado
      && eraEsperandoAbono
      && resultado.cita
    ) {
      await this.avisarCancelacionAbonoCorreo(marcaId, resultado.cita);
    }

    return resultado;
  }

  async avisarCancelacionAbonoCorreo(marcaId, cita) {
    try {
      if (!String(cita?.cliente?.correo || '').trim()) return;

      const marca = await this.marcaRepo.buscarPorIdCompleto(marcaId);
      const confirmacion = {
        cita: {
          ...cita,
          estado: 'cancelada',
          marca: {
            nombreComercial: marca?.nombre_comercial ?? null,
            slug: marca?.slug ?? null,
            colorPrincipal: marca?.color_principal ?? null,
            colorFondo: marca?.color_fondo ?? null,
            colorTexto: marca?.color_texto ?? null,
            direccion: marca?.direccion ?? null,
          },
        },
      };

      const { avisosConfirmacionServicio } = await import('./avisosConfirmacionServicio.js');
      await avisosConfirmacionServicio.enviarCorreoCancelacionAbono({
        marcaId,
        confirmacion,
      });
    } catch {
      // El correo no bloquea la cancelacion
    }
  }
}

function formatearFecha(valor) {
  if (valor instanceof Date) {
    return valor.toISOString().slice(0, 10);
  }
  return String(valor).slice(0, 10);
}

export class AdminClienteServicio {
  constructor(clienteRepo = new ClienteRepositorio()) {
    this.clienteRepo = clienteRepo;
  }

  async listar(marcaId, busqueda = '') {
    const filas = await this.clienteRepo.listarPorMarca(marcaId, busqueda);
    return premioPuntosServicio.resumenesParaLista(marcaId, filas.map(mapearClienteAdmin));
  }

  async entregarPremio(marcaId, clienteId) {
    const existente = await this.clienteRepo.buscarPorId(marcaId, clienteId);
    if (!existente) return { error: 'Cliente no encontrado.', codigoHttp: 404 };
    const resultado = await premioPuntosServicio.entregar(marcaId, clienteId);
    if (resultado.error) return resultado;
    const cliente = mapearClienteAdmin(existente);
    cliente.premio = resultado.premio;
    return { cliente };
  }

  async crear(marcaId, datos) {
    const nombre = texto(datos.nombre, { capitalizar: 'palabras' });
    const tel = texto(datos.telefono).replace(/\D+/g, '');
    const correo = texto(datos.correo) || null;
    const notas = texto(datos.notas) || null;

    const errores = validar(
      { nombre, telefono: tel, correo },
      {
        nombre: (v) => requerido(v, 'nombre'),
        telefono: (v) => requerido(v, 'telefono') ?? telefono(v),
        correo: (v) => email(v),
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Datos invalidos.', errores, codigoHttp: 422 };
    }

    const existente = await this.clienteRepo.buscarPorTelefono(marcaId, tel);
    if (existente) {
      return { error: 'Ya existe un cliente con ese telefono en esta marca.', codigoHttp: 409 };
    }

    const id = await this.clienteRepo.crear(null, {
      marcaId,
      nombre,
      telefono: tel,
      correo,
      notas,
    });

    const cliente = mapearClienteAdmin(await this.clienteRepo.buscarPorId(marcaId, id));
    return { cliente };
  }

  async actualizar(marcaId, clienteId, datos) {
    const existente = await this.clienteRepo.buscarPorId(marcaId, clienteId);
    if (!existente) {
      return { error: 'Cliente no encontrado.', codigoHttp: 404 };
    }

    const nombre = texto(datos.nombre, { capitalizar: 'palabras' });
    const tel = texto(datos.telefono).replace(/\D+/g, '');
    const correo = texto(datos.correo) || null;
    const notas = texto(datos.notas) || null;

    const errores = validar(
      { nombre, telefono: tel, correo },
      {
        nombre: (v) => requerido(v, 'nombre'),
        telefono: (v) => requerido(v, 'telefono') ?? telefono(v),
        correo: (v) => email(v),
      }
    );

    if (Object.keys(errores).length > 0) {
      return { error: 'Datos invalidos.', errores, codigoHttp: 422 };
    }

    const otroConTelefono = await this.clienteRepo.buscarPorTelefono(marcaId, tel);
    if (otroConTelefono && Number(otroConTelefono.id) !== Number(clienteId)) {
      return { error: 'Ya existe otro cliente con ese telefono en esta marca.', codigoHttp: 409 };
    }

    const telefonoAnterior = texto(existente.telefono).replace(/\D+/g, '');

    await this.clienteRepo.actualizarAdmin(marcaId, clienteId, {
      nombre,
      telefono: tel,
      correo,
      notas,
    });

    if (telefonoAnterior && telefonoAnterior !== tel) {
      await this.seleccionRepo.reasignarTelefono(marcaId, telefonoAnterior, tel);
      await this.seleccionTelefonoRepo.reasignarTelefono(marcaId, telefonoAnterior, tel);
    }

    const cliente = mapearClienteAdmin(await this.clienteRepo.buscarPorId(marcaId, clienteId));
    return { cliente };
  }

  async desactivar(marcaId, clienteId) {
    const existente = await this.clienteRepo.buscarPorId(marcaId, clienteId);
    if (!existente) {
      return { error: 'Cliente no encontrado.', codigoHttp: 404 };
    }

    const citasRegistradas = await this.clienteRepo.contarCitas(marcaId, clienteId);
    await this.clienteRepo.desactivar(marcaId, clienteId);

    const cliente = mapearClienteAdmin({ ...existente, activo: 0 });
    return { cliente, citasRegistradas };
  }
}
