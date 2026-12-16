import { useEffect, useState } from 'react';
import { useAvisos } from '../../../aplicacion/proveedores/ProveedorAvisos';
import { subirImagenAdmin } from '../../../compartido/utilidades/apiCliente';
import {
  actualizarServicio,
  crearServicio,
  eliminarServicio,
  obtenerServiciosAdmin,
} from '../servicios/serviciosServicio';

export const LIMITE_PALABRAS_DESCRIPCION = 20;

export function contarPalabras(valor) {
  return String(valor ?? '').trim().split(/\s+/).filter(Boolean).length;
}

const FORM_VACIO = {
  nombre: '',
  descripcion: '',
  imagenRuta: '',
  duracionMinutos: '60',
  precio: '',
  activo: true,
  tipo: 'marca',
  ordenVisualizacion: '0',
};

export function useServiciosAdmin() {
  const avisos = useAvisos();
  const [servicios, setServicios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_VACIO);
  const [enviando, setEnviando] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [servicioAEliminar, setServicioAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState('todos');

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      setServicios(await obtenerServiciosAdmin());
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, []);

  function abrirCrear(tipo = 'marca') {
    setEditandoId(null);
    setForm({
      ...FORM_VACIO,
      tipo,
      duracionMinutos: tipo === 'adicional' ? '0' : '60',
    });
    setMostrarForm(true);
  }

  function abrirEditar(servicio) {
    setEditandoId(servicio.id);
    setForm({
      nombre: servicio.nombre,
      descripcion: servicio.descripcion ?? '',
      imagenRuta: servicio.imagenRuta ?? '',
      duracionMinutos: String(servicio.duracionMinutos),
      precio: String(servicio.precio),
      activo: servicio.activo,
      tipo: servicio.tipo ?? 'marca',
      ordenVisualizacion: String(servicio.ordenVisualizacion ?? 0),
    });
    setMostrarForm(true);
  }

  function cerrarForm() {
    setMostrarForm(false);
    setEditandoId(null);
    setForm(FORM_VACIO);
  }

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function manejarImagen(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    const vistaPreviaLocal = URL.createObjectURL(archivo);
    setForm((prev) => ({ ...prev, imagenRuta: vistaPreviaLocal }));

    setSubiendoImagen(true);
    setError(null);
    try {
      const { ruta } = await subirImagenAdmin('servicios', archivo);
      setForm((prev) => ({ ...prev, imagenRuta: ruta }));
    } catch (err) {
      setForm((prev) => ({ ...prev, imagenRuta: '' }));
      setError(err.message);
    } finally {
      URL.revokeObjectURL(vistaPreviaLocal);
      setSubiendoImagen(false);
    }
  }

  async function manejarEnviar(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);

    const palabras = contarPalabras(form.descripcion);
    if (palabras > LIMITE_PALABRAS_DESCRIPCION) {
      setError(`La descripción admite máximo ${LIMITE_PALABRAS_DESCRIPCION} palabras.`);
      setEnviando(false);
      return;
    }

    const payload = {
      nombre: form.nombre.trim(),
      descripcion: form.descripcion.trim() || null,
      imagen_ruta: form.imagenRuta.trim() || null,
      duracion_minutos: form.tipo === 'adicional' ? 0 : Number(form.duracionMinutos),
      precio: Number(form.precio),
      activo: form.activo,
      tipo: form.tipo,
      orden_visualizacion: Number(form.ordenVisualizacion) || 0,
    };

    try {
      if (editandoId) {
        await actualizarServicio(editandoId, payload);
        avisos.exito('Servicio actualizado');
      } else {
        await crearServicio(payload);
        avisos.exito('Servicio guardado');
      }
      cerrarForm();
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarEliminar() {
    if (!servicioAEliminar) return;

    setEliminando(true);
    setError(null);
    try {
      await eliminarServicio(servicioAEliminar.id);
      setServicioAEliminar(null);
      if (editandoId === servicioAEliminar.id) {
        cerrarForm();
      }
      await cargar();
    } catch (err) {
      setError(err.message);
      setServicioAEliminar(null);
    } finally {
      setEliminando(false);
    }
  }

  const serviciosFiltrados = filtroTipo === 'todos'
    ? servicios
    : servicios.filter((s) => (s.tipo ?? 'marca') === filtroTipo);

  return {
    servicios,
    serviciosFiltrados,
    cargando,
    error,
    mostrarForm,
    editandoId,
    form,
    setForm,
    enviando,
    subiendoImagen,
    servicioAEliminar,
    setServicioAEliminar,
    eliminando,
    filtroTipo,
    setFiltroTipo,
    esAdicional: form.tipo === 'adicional',
    cargar,
    abrirCrear,
    abrirEditar,
    cerrarForm,
    actualizarCampo,
    manejarImagen,
    manejarEnviar,
    confirmarEliminar,
  };
}
