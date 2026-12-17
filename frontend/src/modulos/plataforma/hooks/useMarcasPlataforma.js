import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../aplicacion/proveedores/ProveedorAuth';
import { RUTAS_ADMIN } from '../../../compartido/constantes';
import { guardarTokenMarca, marcarImpersonacion } from '../../../compartido/utilidades/tokenSesion';
import {
  actualizarMarcaPlataforma,
  crearMarcaPlataforma,
  eliminarMarcaPlataforma,
  impersonarMarcaPlataforma,
  listarMarcasPlataforma,
  obtenerMarcaPlataforma,
  otorgarDiasSuscripcionMarcaPlataforma,
  listarCopiasMarca,
  listarCopiasPlataforma,
  guardarCopiaMarca,
  subirCopiaMarca,
  descargarCopiaMarca,
  eliminarCopiaPlataforma,
  restaurarCopiaMarca,
  restaurarCopiaDeMarca,
} from '../servicios/plataformaServicio';

const formularioVacio = {
  nombre_comercial: '',
  slug: '',
  admin_nombre: '',
  admin_correo: '',
  admin_contrasena: '',
  plan_habilitado: true,
  plan_tipo: 'mensual',
  activa: true,
};

export function useMarcasPlataforma() {
  const navigate = useNavigate();
  const { recargarSesionMarca } = useAuth();
  const [marcas, setMarcas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [form, setForm] = useState(formularioVacio);
  const [enviando, setEnviando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [entrandoPanel, setEntrandoPanel] = useState(null);
  const [marcaDetalle, setMarcaDetalle] = useState(null);
  const [cargandoDetalle, setCargandoDetalle] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [copias, setCopias] = useState([]);
  const [cargandoCopias, setCargandoCopias] = useState(false);
  const [guardandoCopia, setGuardandoCopia] = useState(false);
  const [restaurandoCopia, setRestaurandoCopia] = useState(false);
  const [copiasHuerfanas, setCopiasHuerfanas] = useState([]);
  const [huerfanaPendiente, setHuerfanaPendiente] = useState(null);
  const [eliminandoCopia, setEliminandoCopia] = useState(false);
  const [otorgandoDias, setOtorgandoDias] = useState(false);
  const [suspendiendo, setSuspendiendo] = useState(false);

  async function abrirDetalleMarca(marca) {
    setMarcaDetalle(marca);
    setCargandoDetalle(true);
    setCopias([]);
    setCargandoCopias(true);
    try {
      const fresca = await obtenerMarcaPlataforma(marca.id);
      setMarcaDetalle(fresca);
    } catch {
      setMarcaDetalle(marca);
    } finally {
      setCargandoDetalle(false);
    }
    try {
      setCopias(await listarCopiasMarca(marca.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setCargandoCopias(false);
    }
  }

  async function cargarCopiasHuerfanas() {
    try {
      const todas = await listarCopiasPlataforma();
      setCopiasHuerfanas(todas.filter((copia) => !copia.existeMarca));
    } catch {
      setCopiasHuerfanas([]);
    }
  }

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      setMarcas(await listarMarcasPlataforma());
      await cargarCopiasHuerfanas();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  async function crearMarca(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setMensaje(null);
    try {
      await crearMarcaPlataforma(form);
      setForm(formularioVacio);
      setMostrarForm(false);
      setMensaje('Empresa creada correctamente.');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function entrarPanelMarca(marca) {
    setEntrandoPanel(marca.id);
    setError(null);
    try {
      const datos = await impersonarMarcaPlataforma(marca.id);
      guardarTokenMarca(datos.token);
      marcarImpersonacion(datos.marcaNombre ?? marca.nombreComercial);
      await recargarSesionMarca();
      navigate(RUTAS_ADMIN.panel);
    } catch (err) {
      setError(err.message);
    } finally {
      setEntrandoPanel(null);
    }
  }

  async function otorgarDias(marca, { dias, sumar }) {
    setOtorgandoDias(true);
    setError(null);
    setMensaje(null);
    try {
      const datos = await otorgarDiasSuscripcionMarcaPlataforma(marca.id, { dias, sumar });
      setMensaje(datos.mensaje || `Plan actualizado para ${marca.nombreComercial}.`);
      await cargar();
      if (marcaDetalle?.id === marca.id) {
        const fresca = await obtenerMarcaPlataforma(marca.id);
        setMarcaDetalle(fresca);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOtorgandoDias(false);
    }
  }

  async function toggleCampo(marca, campo) {
    setError(null);
    if (campo === 'activa') setSuspendiendo(true);
    try {
      const quedaActiva = campo === 'activa' ? !marca.activa : marca.activa;
      await actualizarMarcaPlataforma(marca.id, {
        nombre_comercial: marca.nombreComercial,
        slug: marca.slug,
        telefono: marca.telefono,
        whatsapp: marca.whatsapp,
        direccion: marca.direccion,
        activa: quedaActiva,
        plan_habilitado: campo === 'plan' ? !marca.planHabilitado : marca.planHabilitado,
      });
      await cargar();
      if (marcaDetalle?.id === marca.id) {
        const fresca = await obtenerMarcaPlataforma(marca.id);
        setMarcaDetalle(fresca);
      }
      if (campo === 'activa') {
        setMensaje(
          quedaActiva
            ? `${marca.nombreComercial} volvió a habilitarse. El plan sigue con la misma fecha de vencimiento.`
            : `${marca.nombreComercial} quedó suspendida. El sitio y el admin están bloqueados; los días del plan siguen contando.`
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      if (campo === 'activa') setSuspendiendo(false);
    }
  }

  async function eliminarMarca(marca) {
    setEliminando(true);
    setError(null);
    try {
      await eliminarMarcaPlataforma(marca.id);
      setMarcaDetalle(null);
      setMensaje(`${marca.nombreComercial} fue eliminada. Si guardaste una copia, puedes volver a crearla sin tocar las demás.`);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setEliminando(false);
    }
  }

  async function guardarCopia(marca) {
    setGuardandoCopia(true);
    setError(null);
    try {
      const copia = await guardarCopiaMarca(marca.id);
      try {
        await descargarCopiaMarca(copia.archivo, `${marca.slug}-copia.json`);
      } catch {
        // La copia ya quedó guardada aunque el navegador no descargue el archivo.
      }
      setCopias(await listarCopiasMarca(marca.id));
      setMensaje(`Copia de ${marca.nombreComercial} guardada. Solo incluye esa empresa.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardandoCopia(false);
    }
  }

  async function descargarCopia(copia) {
    setError(null);
    try {
      await descargarCopiaMarca(copia.archivo, `${copia.slug}-copia.json`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function restaurarCopia(copia) {
    if (!marcaDetalle) return;
    setRestaurandoCopia(true);
    setError(null);
    try {
      const restauracion = await restaurarCopiaDeMarca(marcaDetalle.id, copia.archivo);
      const fresca = await obtenerMarcaPlataforma(restauracion.marcaId);
      setMarcaDetalle(fresca);
      setCopias(await listarCopiasMarca(restauracion.marcaId));
      setMensaje(`${restauracion.nombre} volvió a la copia: ${restauracion.clientes} clientas y ${restauracion.citas} citas. Las demás empresas no cambiaron.`);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setRestaurandoCopia(false);
    }
  }

  async function subirCopia(archivo) {
    setGuardandoCopia(true);
    setError(null);
    try {
      const copia = await subirCopiaMarca(archivo);
      if (!marcaDetalle || copia.marcaId !== marcaDetalle.id) {
        setMensaje(`Esa copia es de ${copia.nombre}. Quedó guardada para esa empresa y no se aplicó aquí.`);
        await cargarCopiasHuerfanas();
        return;
      }
      setCopias(await listarCopiasMarca(marcaDetalle.id));
      setMensaje(`Copia de ${copia.nombre} subida. Si la restauras, solo cambia esa empresa.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardandoCopia(false);
    }
  }

  async function eliminarHuerfana(copia) {
    setEliminandoCopia(true);
    setError(null);
    try {
      await eliminarCopiaPlataforma(copia.archivo);
      setHuerfanaPendiente(null);
      setMensaje(`La copia de ${copia.nombre} se eliminó. Ya no se puede restaurar.`);
      await cargarCopiasHuerfanas();
    } catch (err) {
      setError(err.message);
    } finally {
      setEliminandoCopia(false);
    }
  }

  async function restaurarHuerfana(copia) {
    setRestaurandoCopia(true);
    setError(null);
    try {
      const restauracion = await restaurarCopiaMarca(copia.archivo);
      setHuerfanaPendiente(null);
      setMensaje(`${restauracion.nombre} volvió a la copia: ${restauracion.clientes} clientas y ${restauracion.citas} citas. Las demás empresas no cambiaron.`);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setRestaurandoCopia(false);
    }
  }

  const marcasFiltradas = marcas.filter((marca) => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return true;
    return (
      marca.nombreComercial.toLowerCase().includes(texto)
      || marca.slug.toLowerCase().includes(texto)
      || marca.adminCorreo?.toLowerCase().includes(texto)
    );
  });

  return {
    marcas,
    cargando,
    error,
    mensaje,
    mostrarForm,
    setMostrarForm,
    form,
    setForm,
    enviando,
    busqueda,
    setBusqueda,
    entrandoPanel,
    marcaDetalle,
    setMarcaDetalle,
    cargandoDetalle,
    eliminando,
    copias,
    cargandoCopias,
    guardandoCopia,
    restaurandoCopia,
    copiasHuerfanas,
    huerfanaPendiente,
    setHuerfanaPendiente,
    eliminandoCopia,
    otorgandoDias,
    suspendiendo,
    marcasFiltradas,
    abrirDetalleMarca,
    cargar,
    crearMarca,
    entrarPanelMarca,
    otorgarDias,
    toggleCampo,
    eliminarMarca,
    guardarCopia,
    descargarCopia,
    restaurarCopia,
    subirCopia,
    eliminarHuerfana,
    restaurarHuerfana,
  };
}
