import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAvisos } from '../../../aplicacion/proveedores/ProveedorAvisos';
import { subirImagenAdmin } from '../../../compartido/utilidades/apiCliente';
import { catalogoActivoPorTipo } from '../constantes/galeriaCatalogo';
import {
  actualizarDiseno,
  crearDiseno,
  crearOpcionCatalogoGaleria,
  eliminarDiseno,
  listarCatalogoGaleriaAdmin,
  listarGaleriaAdmin,
} from '../servicios/galeriaServicio';
import { listarEstilistasAdmin } from '../../reservas/servicios/estilistasServicio';
import {
  categoriasUnicas,
  filtrarDisenosGaleria,
  temporadasUnicas,
} from '../utilidades/filtrarDisenosGaleria';

function formularioVacio(catalogo) {
  const primeraCategoria = catalogoActivoPorTipo(catalogo, 'categoria')[0]?.valor ?? '';
  return {
    titulo: '',
    categoria: primeraCategoria,
    categoriaNueva: '',
    temporada: '',
    temporadaNueva: '',
    colores: '',
    imagenRuta: '',
    activo: true,
    enTendencia: false,
    ordenVisualizacion: '0',
    estilistaId: '',
  };
}

export function useGaleriaAdmin() {
  const avisos = useAvisos();
  const [disenos, setDisenos] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(formularioVacio([]));
  const [enviando, setEnviando] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('todas');
  const [temporada, setTemporada] = useState('todas');
  const [tendencia, setTendencia] = useState('todas');
  const [estilistas, setEstilistas] = useState([]);
  const [disenoAEliminar, setDisenoAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const categoriasActivas = useMemo(
    () => catalogoActivoPorTipo(catalogo, 'categoria'),
    [catalogo]
  );
  const temporadasActivas = useMemo(
    () => catalogoActivoPorTipo(catalogo, 'temporada'),
    [catalogo]
  );

  const cargarCatalogo = useCallback(async () => {
    const items = await listarCatalogoGaleriaAdmin();
    setCatalogo(Array.isArray(items) ? items : []);
    return items;
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [disenosData, catalogoData, estilistasData] = await Promise.all([
        listarGaleriaAdmin(),
        listarCatalogoGaleriaAdmin(),
        listarEstilistasAdmin().catch(() => []),
      ]);
      setDisenos(Array.isArray(disenosData) ? disenosData : []);
      setCatalogo(Array.isArray(catalogoData) ? catalogoData : []);
      setEstilistas(Array.isArray(estilistasData) ? estilistasData : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const categoriasFiltro = useMemo(
    () => categoriasUnicas(disenos, catalogo),
    [disenos, catalogo]
  );
  const temporadasFiltro = useMemo(
    () => temporadasUnicas(disenos, catalogo),
    [disenos, catalogo]
  );

  const disenosFiltrados = useMemo(
    () => filtrarDisenosGaleria(disenos, {
      busqueda,
      categoria,
      temporada,
      tendencia,
      catalogo,
    }),
    [disenos, busqueda, categoria, temporada, tendencia, catalogo]
  );

  function abrirCrear() {
    setEditandoId(null);
    setForm(formularioVacio(catalogo));
    setMostrarForm(true);
  }

  function abrirEditar(diseno) {
    setEditandoId(diseno.id);
    setForm({
      titulo: diseno.titulo,
      categoria: diseno.categoria ?? categoriasActivas[0]?.valor ?? '',
      categoriaNueva: '',
      temporada: diseno.temporada ?? '',
      temporadaNueva: '',
      colores: (diseno.coloresRelacionados ?? []).join(', '),
      imagenRuta: diseno.imagenRuta,
      activo: diseno.activo,
      enTendencia: Boolean(diseno.enTendencia),
      ordenVisualizacion: String(diseno.ordenVisualizacion ?? 0),
      estilistaId: diseno.estilistaId ? String(diseno.estilistaId) : '',
    });
    setMostrarForm(true);
  }

  function cerrarForm() {
    setMostrarForm(false);
    setEditandoId(null);
    setForm(formularioVacio(catalogo));
  }

  async function manejarImagen(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    setSubiendoImagen(true);
    setError(null);
    try {
      const { ruta } = await subirImagenAdmin('galeria', archivo);
      setForm((prev) => ({ ...prev, imagenRuta: ruta }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubiendoImagen(false);
    }
  }

  async function filtroParaGuardar(tipo, seleccionado, nuevo) {
    if (seleccionado !== '__nueva') return seleccionado || null;
    const etiqueta = nuevo.trim();
    if (!etiqueta) return null;
    const item = await crearOpcionCatalogoGaleria({ tipo, etiqueta });
    return item?.valor ?? null;
  }

  async function manejarEnviar(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);

    let categoriaValor;
    let temporadaValor;
    try {
      categoriaValor = await filtroParaGuardar('categoria', form.categoria, form.categoriaNueva);
      temporadaValor = await filtroParaGuardar('temporada', form.temporada, form.temporadaNueva);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
      return;
    }

    if (!categoriaValor) {
      setError('Elige un filtro o escribe uno nuevo. Así tu clienta puede buscar la foto.');
      setEnviando(false);
      return;
    }

    const payload = {
      titulo: form.titulo.trim(),
      categoria: categoriaValor,
      temporada: temporadaValor,
      colores_relacionados: form.colores.trim() || null,
      imagen_ruta: form.imagenRuta,
      activo: form.activo,
      en_tendencia: form.enTendencia,
      orden_visualizacion: Number(form.ordenVisualizacion) || 0,
      estilista_id: form.estilistaId ? Number(form.estilistaId) : null,
    };

    try {
      if (editandoId) {
        await actualizarDiseno(editandoId, payload);
        avisos.exito('Diseño actualizado');
      } else {
        await crearDiseno(payload);
        avisos.exito('Diseño guardado en la galería');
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
    if (!disenoAEliminar) return;
    setEliminando(true);
    setError(null);
    try {
      await eliminarDiseno(disenoAEliminar.id);
      avisos.exito('Foto eliminada');
      setDisenoAEliminar(null);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setEliminando(false);
    }
  }

  return {
    disenos,
    catalogo,
    cargando,
    error,
    mostrarForm,
    editandoId,
    form,
    setForm,
    enviando,
    subiendoImagen,
    busqueda,
    setBusqueda,
    categoria,
    setCategoria,
    temporada,
    setTemporada,
    tendencia,
    setTendencia,
    estilistas,
    disenoAEliminar,
    setDisenoAEliminar,
    categoriasActivas,
    temporadasActivas,
    categoriasFiltro,
    temporadasFiltro,
    disenosFiltrados,
    cargar,
    cargarCatalogo,
    abrirCrear,
    abrirEditar,
    cerrarForm,
    manejarImagen,
    manejarEnviar,
    confirmarEliminar,
    eliminando,
  };
}
