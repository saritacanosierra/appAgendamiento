import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../aplicacion/proveedores/ProveedorAuth';
import { useAvisos } from '../../../aplicacion/proveedores/ProveedorAvisos';
import { zonaPorDefecto, zonasDePais } from '../../../compartido/constantes';
import { subirImagenAdmin } from '../../../compartido/utilidades/apiCliente';
import { aplicarTemaMarca } from '../../../compartido/utilidades/temaMarca';
import {
  actualizarConfiguracionMarca,
  obtenerConfiguracionMarca,
} from '../servicios/configuracionServicio';
import {
  desconectarGoogleCalendar,
  iniciarAutorizacionGoogle,
  obtenerEstadoGoogleCalendar,
  probarCorreoMarca,
  probarGoogleCalendar,
  probarWhatsappMarca,
} from '../servicios/integracionesServicio';

export default function useConfiguracionMarca() {
  const { recargarSesion } = useAuth();
  const navigate = useNavigate();
  const avisos = useAvisos();
  const [searchParams, setSearchParams] = useSearchParams();
  const { hash } = useLocation();
  const [config, setConfig] = useState(null);
  const [googleEstado, setGoogleEstado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [conectandoGoogle, setConectandoGoogle] = useState(false);
  const [probandoGoogle, setProbandoGoogle] = useState(false);
  const [probandoWhatsapp, setProbandoWhatsapp] = useState(false);
  const [probandoCorreo, setProbandoCorreo] = useState(false);
  const [telefonoPruebaWhatsapp, setTelefonoPruebaWhatsapp] = useState('');
  const [correoPrueba, setCorreoPrueba] = useState('');
  const [whatsappTokenNuevo, setWhatsappTokenNuevo] = useState('');
  const [correoSmtpContrasenaNueva, setCorreoSmtpContrasenaNueva] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const [error, setError] = useState(null);
  const [modalMensaje, setModalMensaje] = useState(null);
  const [guiaAbierta, setGuiaAbierta] = useState(null);
  const [seccionAbierta, setSeccionAbierta] = useState('cuenta-admin');

  function abrirSeccion(id) {
    setSeccionAbierta((actual) => (actual === id ? null : id));
  }

  function aplicarGmailRapido() {
    actualizarCorreoSmtp('host', 'smtp.gmail.com');
    actualizarCorreoSmtp('puerto', 587);
    actualizarCorreoSmtp('seguro', false);
  }

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const [datos, google] = await Promise.all([
        obtenerConfiguracionMarca(),
        obtenerEstadoGoogleCalendar().catch(() => null),
      ]);
      setConfig(datos);
      setGoogleEstado(google);
      aplicarTemaMarca(datos);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    const resultado = searchParams.get('google');
    if (resultado === 'conectado') {
      setModalMensaje({
        titulo: 'Google Calendar conectado',
        mensaje: 'Tu calendario quedó vinculado correctamente.',
        variante: 'exito',
      });
      searchParams.delete('google');
      setSearchParams(searchParams, { replace: true });
      obtenerEstadoGoogleCalendar().then(setGoogleEstado).catch(() => {});
    } else if (resultado === 'error') {
      const motivo = searchParams.get('motivo');
      setError(motivo ? decodeURIComponent(motivo) : 'No se pudo conectar Google Calendar.');
      searchParams.delete('google');
      searchParams.delete('motivo');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (cargando || !config || !hash) return;
    const id = hash.replace(/^#/, '');
    if (!id) return;
    setSeccionAbierta(id);
    const temporizador = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(temporizador);
  }, [cargando, config, hash]);

  function actualizarCampo(campo, valor) {
    setConfig((prev) => {
      const next = { ...prev, [campo]: valor };
      if (['colorPrincipal', 'colorSecundario', 'colorFondo', 'colorTexto'].includes(campo)) {
        aplicarTemaMarca(next);
      }
      return next;
    });
  }

  function actualizarHorario(dia, campo, valor) {
    setConfig((prev) => ({
      ...prev,
      horarios: {
        ...prev.horarios,
        [dia]: prev.horarios?.[dia]
          ? { ...prev.horarios[dia], [campo]: valor }
          : { apertura: '10:00', cierre: '19:00', bloqueos: [], [campo]: valor },
      },
    }));
  }

  function agregarBloqueo(dia) {
    setConfig((prev) => {
      const horario = prev.horarios?.[dia] ?? { apertura: '10:00', cierre: '19:00', bloqueos: [] };
      const bloqueos = [...(horario.bloqueos ?? []), { desde: '14:00', hasta: '15:00' }];
      return {
        ...prev,
        horarios: { ...prev.horarios, [dia]: { ...horario, bloqueos } },
      };
    });
  }

  function actualizarBloqueo(dia, indice, campo, valor) {
    setConfig((prev) => {
      const horario = prev.horarios?.[dia];
      if (!horario) return prev;
      const bloqueos = (horario.bloqueos ?? []).map((b, i) =>
        i === indice ? { ...b, [campo]: valor } : b
      );
      return {
        ...prev,
        horarios: { ...prev.horarios, [dia]: { ...horario, bloqueos } },
      };
    });
  }

  function quitarBloqueo(dia, indice) {
    setConfig((prev) => {
      const horario = prev.horarios?.[dia];
      if (!horario) return prev;
      const bloqueos = (horario.bloqueos ?? []).filter((_, i) => i !== indice);
      return {
        ...prev,
        horarios: { ...prev.horarios, [dia]: { ...horario, bloqueos } },
      };
    });
  }

  function toggleDia(dia, activo) {
    setConfig((prev) => ({
      ...prev,
      horarios: {
        ...prev.horarios,
        [dia]: activo ? { apertura: '10:00', cierre: '19:00', bloqueos: [] } : null,
      },
    }));
  }

  async function subirLogo(archivo) {
    if (!archivo) return;

    setSubiendoLogo(true);
    setError(null);
    try {
      const { ruta } = await subirImagenAdmin('logos', archivo);
      actualizarCampo('logo', ruta);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSubiendoLogo(false);
    }
  }

  async function manejarLogo(e) {
    const archivo = e.target.files?.[0];
    if (e?.target) e.target.value = '';
    if (!archivo) return;
    await subirLogo(archivo);
  }

  async function conectarGoogle() {
    setConectandoGoogle(true);
    setError(null);
    try {
      const { url } = await iniciarAutorizacionGoogle();
      window.location.href = url;
    } catch (err) {
      setError(err.message);
      setConectandoGoogle(false);
    }
  }

  async function desconectarGoogle() {
    setError(null);
    try {
      await desconectarGoogleCalendar();
      setGoogleEstado((prev) => ({ ...prev, conectado: false, conectadoEn: null }));
      setModalMensaje({
        titulo: 'Google Calendar desconectado',
        mensaje: 'Ya no se sincronizarán citas con Google.',
        variante: 'info',
      });
    } catch (err) {
      setError(err.message);
    }
  }

  function aplicarPais(codigo) {
    setConfig((prev) => {
      const zonas = zonasDePais(codigo);
      const conserva = zonas.some((zona) => zona.id === prev.zonaHoraria);
      return {
        ...prev,
        zonaHoraria: conserva ? prev.zonaHoraria : (zonas[0]?.id ?? zonaPorDefecto(codigo)),
        whatsappApi: {
          ...(prev.whatsappApi ?? {}),
          codigoPais: codigo,
        },
      };
    });
  }

  function actualizarWhatsappApi(campo, valor) {
    if (campo === 'codigoPais') {
      aplicarPais(valor);
      return;
    }
    setConfig((prev) => ({
      ...prev,
      whatsappApi: {
        ...(prev.whatsappApi ?? {}),
        [campo]: valor,
      },
    }));
  }

  function actualizarNotificaciones(campo, valor) {
    setConfig((prev) => ({
      ...prev,
      notificaciones: {
        ...(prev.notificaciones ?? {}),
        canales: {
          ...(prev.notificaciones?.canales ?? {}),
          [campo]: valor,
        },
        correo: {
          ...(prev.notificaciones?.correo ?? {}),
        },
      },
    }));
  }

  function actualizarCorreoSmtp(campo, valor) {
    setConfig((prev) => ({
      ...prev,
      notificaciones: {
        ...(prev.notificaciones ?? {}),
        canales: {
          ...(prev.notificaciones?.canales ?? {}),
        },
        correo: {
          ...(prev.notificaciones?.correo ?? {}),
          [campo]: valor,
        },
      },
    }));
  }

  function actualizarAbono(campoOCampos, valor) {
    const cambios = typeof campoOCampos === 'object' && campoOCampos !== null
      ? campoOCampos
      : { [campoOCampos]: valor };

    setConfig((prev) => ({
      ...prev,
      abono: {
        requiereAbono: false,
        monto: '',
        entidad: '',
        numeroCuenta: '',
        titular: '',
        ...(prev.abono ?? {}),
        ...cambios,
      },
    }));
  }

  async function probarWhatsapp() {
    if (!telefonoPruebaWhatsapp.trim()) {
      setError('Indica un teléfono para la prueba de WhatsApp.');
      return;
    }
    setProbandoWhatsapp(true);
    setError(null);
    try {
      await probarWhatsappMarca(telefonoPruebaWhatsapp.replace(/\D+/g, ''));
      setModalMensaje({
        titulo: 'WhatsApp de prueba enviado',
        mensaje: 'Revisa el teléfono indicado. El mensaje sale desde el número de esta marca.',
        variante: 'exito',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setProbandoWhatsapp(false);
    }
  }

  async function probarCorreo() {
    if (!correoPrueba.trim()) {
      setError('Indica un correo para la prueba.');
      return;
    }
    setProbandoCorreo(true);
    setError(null);
    try {
      await probarCorreoMarca(correoPrueba.trim());
      setModalMensaje({
        titulo: 'Correo de prueba enviado',
        mensaje: 'Revisa la bandeja del correo indicado. Sale desde el buzón SMTP de esta marca.',
        variante: 'exito',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setProbandoCorreo(false);
    }
  }

  async function probarGoogle() {
    setProbandoGoogle(true);
    setError(null);
    try {
      const datos = await probarGoogleCalendar();
      setModalMensaje({
        titulo: 'Sincronización correcta',
        mensaje: 'Se creó un evento de prueba en Google Calendar.',
        variante: 'exito',
      });
      if (datos?.htmlLink) {
        window.open(datos.htmlLink, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProbandoGoogle(false);
    }
  }

  async function manejarGuardar(e, destino) {
    e.preventDefault();
    setEnviando(true);
    setError(null);

    const payload = {
      nombre_comercial: config.nombreComercial,
      color_principal: config.colorPrincipal,
      color_secundario: config.colorSecundario,
      color_fondo: config.colorFondo,
      color_texto: config.colorTexto,
      tipografia: config.tipografia,
      logo: config.logo,
      descripcion: config.descripcion,
      telefono: config.telefono,
      whatsapp: config.whatsapp,
      direccion: config.direccion,
      ciudad: config.ciudad,
      horarios: config.horarios,
      whatsapp_api_habilitado: config.whatsappApi?.habilitado ?? false,
      whatsapp_phone_number_id: config.whatsappApi?.phoneNumberId ?? '',
      whatsapp_codigo_pais: config.whatsappApi?.codigoPais ?? '',
      zona_horaria: config.zonaHoraria || zonaPorDefecto(config.whatsappApi?.codigoPais),
      whatsapp_plantilla_recordatorio: config.whatsappApi?.plantillaRecordatorio ?? '',
      whatsapp_plantilla_idioma: config.whatsappApi?.plantillaIdioma ?? 'es_MX',
      whatsapp_plantilla_confirmacion: config.whatsappApi?.plantillaConfirmacion ?? '',
      notificaciones_whatsapp: config.notificaciones?.canales?.whatsapp ?? false,
      notificaciones_correo: config.notificaciones?.canales?.correo ?? false,
      correo_smtp_host: config.notificaciones?.correo?.host ?? '',
      correo_smtp_puerto: config.notificaciones?.correo?.puerto ?? 587,
      correo_smtp_seguro: config.notificaciones?.correo?.seguro ?? false,
      correo_smtp_usuario: config.notificaciones?.correo?.usuario ?? '',
      correo_smtp_remitente: config.notificaciones?.correo?.remitente ?? '',
      correo_smtp_modo: config.notificaciones?.correo?.modoPlantilla ?? 'texto',
      correo_asunto: config.notificaciones?.correo?.asunto ?? '',
      correo_cuerpo_texto: config.notificaciones?.correo?.cuerpoTexto ?? '',
      correo_cuerpo_html: config.notificaciones?.correo?.cuerpoHtml ?? '',
      premio_puntos_necesarios: config.premioPuntos?.puntosNecesarios ?? '',
      premio_porcentaje: config.premioPuntos?.porcentaje ?? '',
      requiere_abono: Boolean(config.abono?.requiereAbono),
      abono_monto: config.abono?.monto ?? '',
      abono_entidad: config.abono?.entidad ?? '',
      abono_numero_cuenta: config.abono?.numeroCuenta ?? '',
      abono_titular: config.abono?.titular ?? '',
    };

    if (whatsappTokenNuevo.trim()) {
      payload.whatsapp_token = whatsappTokenNuevo.trim();
    }
    if (correoSmtpContrasenaNueva.trim()) {
      payload.correo_smtp_contrasena = correoSmtpContrasenaNueva.trim();
    }

    try {
      const actualizada = await actualizarConfiguracionMarca(payload);
      setConfig(actualizada);
      setWhatsappTokenNuevo('');
      setCorreoSmtpContrasenaNueva('');
      await recargarSesion();
      aplicarTemaMarca(actualizada);
      avisos.exito('Configuración guardada. La dirección y el resto de tu marca siguen ahí.');
      if (destino) navigate(destino);
    } catch (err) {
      setModalMensaje({
        titulo: 'No se pudo guardar',
        mensaje: err.message,
        variante: 'error',
      });
    } finally {
      setEnviando(false);
    }
  }

  return {
    config,
    setConfig,
    googleEstado,
    cargando,
    conectandoGoogle,
    probandoGoogle,
    probandoWhatsapp,
    probandoCorreo,
    telefonoPruebaWhatsapp,
    setTelefonoPruebaWhatsapp,
    correoPrueba,
    setCorreoPrueba,
    whatsappTokenNuevo,
    setWhatsappTokenNuevo,
    correoSmtpContrasenaNueva,
    setCorreoSmtpContrasenaNueva,
    enviando,
    subiendoLogo,
    error,
    modalMensaje,
    setModalMensaje,
    guiaAbierta,
    setGuiaAbierta,
    seccionAbierta,
    abrirSeccion,
    aplicarGmailRapido,
    cargar,
    recargarSesion,
    actualizarCampo,
    actualizarHorario,
    agregarBloqueo,
    actualizarBloqueo,
    quitarBloqueo,
    toggleDia,
    manejarLogo,
    subirLogo,
    conectarGoogle,
    desconectarGoogle,
    aplicarPais,
    actualizarWhatsappApi,
    actualizarNotificaciones,
    actualizarCorreoSmtp,
    actualizarAbono,
    probarWhatsapp,
    probarCorreo,
    probarGoogle,
    manejarGuardar,
  };
}
