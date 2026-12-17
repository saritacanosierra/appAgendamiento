import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMarca } from '../../../aplicacion/proveedores/ProveedorMarca';
import { RUTAS_PUBLICAS } from '../../../compartido/constantes';
import { listarGaleriaPublica } from '../../galeria/servicios/galeriaServicio';
import { obtenerServiciosPublicos } from '../../publico_marca/servicios/marcaServicio';
import { fechaHoyEnZona } from '../utilidades/calendarioCliente';
import { guardarTelefonoLocalMarca } from '../utilidades/credencialesMiCita';
import { pasoParaErroresApi, validarDatosCliente } from '../utilidades/validarReserva';
import { listarEstilistasPublicas } from '../servicios/estilistasServicio';
import {
  crearReserva,
  obtenerDisponibilidad,
  subirComprobanteAbono,
} from '../servicios/reservasServicio';

export function useReservar() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { marca, cargando: cargandoMarca } = useMarca();

  const [paso, setPaso] = useState(0);
  const [servicios, setServicios] = useState([]);
  const [filtroServicios, setFiltroServicios] = useState('');
  const [estilistas, setEstilistas] = useState([]);
  const [disenos, setDisenos] = useState([]);
  const [servicio, setServicio] = useState(null);
  const [estilista, setEstilista] = useState(null);
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const horaRef = useRef('');
  horaRef.current = hora;
  const [horarios, setHorarios] = useState([]);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [prefillListo, setPrefillListo] = useState(false);
  const [horaConfirmada, setHoraConfirmada] = useState(false);
  const [cambiandoHora, setCambiandoHora] = useState(false);

  const [cargandoServicios, setCargandoServicios] = useState(false);
  const [cargandoHorarios, setCargandoHorarios] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [erroresCampo, setErroresCampo] = useState({});
  const [modalSinHorarios, setModalSinHorarios] = useState(false);
  const [modalAbonoAbierto, setModalAbonoAbierto] = useState(false);

  const requiereEstilista = estilistas.length > 0;
  const requiereAbono = Boolean(marca?.abono?.requiereAbono);

  function limpiarErrorCampo(campo) {
    setErroresCampo((prev) => {
      if (!prev[campo]) return prev;
      const siguiente = { ...prev };
      delete siguiente[campo];
      return siguiente;
    });
  }

  function limpiarErrorGeneral() {
    setError(null);
  }

  function limpiarErroresFormulario() {
    setErroresCampo({});
  }

  useEffect(() => {
    if (!marca?.id) return undefined;
    let vigente = true;
    setCargandoServicios(true);
    Promise.all([
      obtenerServiciosPublicos(marca.id),
      listarEstilistasPublicas(marca.id).catch(() => []),
      listarGaleriaPublica(marca.id, { limite: 6 }).catch(() => []),
    ])
      .then(([listaServicios, listaEstilistas, listaDisenos]) => {
        if (!vigente) return;
        setServicios(listaServicios);
        setEstilistas(Array.isArray(listaEstilistas) ? listaEstilistas : []);
        setDisenos(Array.isArray(listaDisenos) ? listaDisenos : []);
      })
      .catch(() => {
        if (vigente) setError('No se pudieron cargar los servicios.');
      })
      .finally(() => {
        if (vigente) setCargandoServicios(false);
      });
    return () => {
      vigente = false;
    };
  }, [marca?.id]);

  useEffect(() => {
    if (estilista || estilistas.length === 0) return;
    const id = searchParams.get('estilista');
    if (!id) return;
    const encontrada = estilistas.find((item) => String(item.id) === String(id));
    if (encontrada) setEstilista(encontrada);
  }, [estilistas, searchParams, estilista]);

  useEffect(() => {
    if (!servicios.length || prefillListo) return;

    const sid = searchParams.get('servicio');
    const f = searchParams.get('fecha');
    const h = searchParams.get('hora');

    if (!sid) {
      setPrefillListo(true);
      return;
    }

    const seleccionado = servicios.find((s) => String(s.id) === String(sid));
    if (!seleccionado) {
      setPrefillListo(true);
      return;
    }

    setServicio(seleccionado);
    const minimo = fechaHoyEnZona(marca?.zonaHoraria);
    const fechaValida = Boolean(f && f >= minimo);
    const horaLista = Boolean(fechaValida && h);
    if (fechaValida) setFecha(f);
    if (h) setHora(h);
    if (horaLista) setHoraConfirmada(true);
    setPaso(horaLista && !requiereEstilista ? 2 : 1);
    setPrefillListo(true);
  }, [servicios, searchParams, prefillListo, marca?.zonaHoraria]);

  useEffect(() => {
    if (paso === 1 && servicio && !fecha) {
      setFecha(fechaHoyEnZona(marca?.zonaHoraria));
    }
  }, [paso, servicio, fecha, marca?.zonaHoraria]);

  useEffect(() => {
    if (!marca?.id || !servicio?.id || !fecha || (requiereEstilista && !estilista?.id)) {
      setHorarios([]);
      return;
    }

    let vigente = true;
    setCargandoHorarios(true);
    limpiarErrorGeneral();
    obtenerDisponibilidad(marca.id, servicio.id, fecha, estilista?.id ?? null)
      .then((datos) => {
        if (!vigente) return;
        const lista = datos.horarios ?? [];
        const previa = horaRef.current;
        setHorarios(lista);
        if (previa && !lista.includes(previa)) {
          setHora('');
          setHoraConfirmada(false);
        }
      })
      .catch((err) => {
        if (!vigente) return;
        setHorarios([]);
        setError(err.message);
      })
      .finally(() => {
        if (vigente) setCargandoHorarios(false);
      });
    return () => {
      vigente = false;
    };
  }, [marca?.id, servicio?.id, fecha, estilista?.id, requiereEstilista]);

  useEffect(() => {
    if (estilistas.length !== 1 || estilista) return;
    setEstilista(estilistas[0]);
  }, [estilistas, estilista]);

  useEffect(() => {
    if (paso !== 1 || !horaConfirmada || !hora || cargandoHorarios) return;
    if (estilistas.length !== 1 || !horarios.includes(hora)) return;
    setPaso(2);
  }, [paso, horaConfirmada, hora, cargandoHorarios, estilistas.length, horarios]);

  function seleccionarServicio(s) {
    setServicio(s);
    setFecha((prev) => prev || fechaHoyEnZona(marca?.zonaHoraria));
    setPaso(1);
    limpiarErrorGeneral();
    limpiarErroresFormulario();
  }

  function avanzarDesdeFechaHora() {
    if (requiereEstilista && !estilista) {
      setErroresCampo({ estilista_id: 'Elige con quién quieres tu cita.' });
      limpiarErrorGeneral();
      return;
    }

    if (!fecha) {
      setErroresCampo({ fecha: 'Selecciona un dia en el calendario.' });
      limpiarErrorGeneral();
      return;
    }

    if (cargandoHorarios) return;

    if (horarios.length === 0) {
      limpiarErrorGeneral();
      limpiarErroresFormulario();
      setModalSinHorarios(true);
      return;
    }

    if (!hora) {
      setErroresCampo({ hora_inicio: 'Selecciona un horario disponible de la lista.' });
      limpiarErrorGeneral();
      return;
    }

    limpiarErrorGeneral();
    limpiarErroresFormulario();
    setPaso(2);
  }

  async function enviarReserva({ comprobanteAbonoRuta = null } = {}) {
    setEnviando(true);
    limpiarErrorGeneral();
    limpiarErroresFormulario();

    try {
      const confirmacion = await crearReserva({
        marcaId: marca.id,
        servicioId: servicio.id,
        estilistaId: estilista?.id ?? null,
        fecha,
        horaInicio: hora,
        nombre: nombre.trim(),
        telefono: telefono.trim(),
        correo: correo.trim().toLowerCase(),
        comprobanteAbonoRuta,
      });

      guardarTelefonoLocalMarca(marca.id, confirmacion.cita?.cliente?.telefono || telefono);
      setModalAbonoAbierto(false);

      navigate(RUTAS_PUBLICAS.confirmacion(slug, confirmacion.cita.codigo), {
        state: { confirmacion },
      });
    } catch (err) {
      const apiErrores = err.datos?.errores;
      if (apiErrores && typeof apiErrores === 'object') {
        setErroresCampo(apiErrores);
        limpiarErrorGeneral();
        const pasoError = pasoParaErroresApi(apiErrores);
        if (pasoError !== null) {
          setModalAbonoAbierto(false);
          setPaso(pasoError);
        } else {
          setError(err.message ?? 'No se pudo completar la reserva.');
        }
      } else {
        setError(err.message ?? 'No se pudo completar la reserva.');
        limpiarErroresFormulario();
      }
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarReserva() {
    const erroresCliente = validarDatosCliente({ nombre, telefono, correo });
    if (Object.keys(erroresCliente).length > 0) {
      setErroresCampo(erroresCliente);
      limpiarErrorGeneral();
      return;
    }

    if (requiereAbono) {
      limpiarErrorGeneral();
      limpiarErroresFormulario();
      setModalAbonoAbierto(true);
      return;
    }

    await enviarReserva();
  }

  async function finalizarReservaConAbono(archivoComprobante) {
    const erroresCliente = validarDatosCliente({ nombre, telefono, correo });
    if (Object.keys(erroresCliente).length > 0) {
      setErroresCampo(erroresCliente);
      setError('Completa tus datos de contacto.');
      return;
    }
    if (!archivoComprobante) {
      setError('Adjunta el comprobante de transferencia.');
      return;
    }

    setEnviando(true);
    limpiarErrorGeneral();

    try {
      const subida = await subirComprobanteAbono(marca.id, archivoComprobante);
      await enviarReserva({ comprobanteAbonoRuta: subida.ruta });
    } catch (err) {
      setError(err.message ?? 'No se pudo subir el comprobante.');
      setEnviando(false);
    }
  }

  return {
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
  };
}
