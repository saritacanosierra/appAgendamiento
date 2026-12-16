import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  activarSuscripcionMarcaPlataforma,
  actualizarMarcaPlataforma,
  listarHistorialSuscripcionMarcaPlataforma,
  obtenerMarcaPlataforma,
  otorgarDiasSuscripcionMarcaPlataforma,
  renovarSuscripcionMarcaPlataforma,
  resetearContrasenaMarcaPlataforma,
} from '../servicios/plataformaServicio';

export function useEditarMarcaPlataforma() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [suscripcion, setSuscripcion] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [planForm, setPlanForm] = useState({ plan_tipo: 'mensual', monto: '' });
  const [modoPlan, setModoPlan] = useState('pago');
  const [manualForm, setManualForm] = useState({ dias: '30', sumar: false, monto: '', conCosto: false });
  const [adminCorreo, setAdminCorreo] = useState('');
  const [adminNombre, setAdminNombre] = useState('');
  const [nuevaContrasena, setNuevaContrasena] = useState('');
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [procesandoPlan, setProcesandoPlan] = useState(false);
  const [reseteando, setReseteando] = useState(false);
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const [marca, historialItems] = await Promise.all([
        obtenerMarcaPlataforma(id),
        listarHistorialSuscripcionMarcaPlataforma(id).catch(() => []),
      ]);
      setAdminCorreo(marca.adminCorreo ?? '');
      setAdminNombre(marca.adminNombre ?? '');
      setSuscripcion(marca.suscripcion ?? null);
      setHistorial(historialItems);
      setPlanForm({
        plan_tipo: marca.suscripcion?.tipo ?? 'mensual',
        monto: marca.suscripcion?.monto ?? '',
      });
      setForm({
        nombre_comercial: marca.nombreComercial,
        slug: marca.slug,
        telefono: marca.telefono ?? '',
        whatsapp: marca.whatsapp ?? '',
        direccion: marca.direccion ?? '',
        activa: marca.activa,
        plan_habilitado: marca.planHabilitado,
        totalCitas: marca.totalCitas,
        totalUsuarios: marca.totalUsuarios,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
  }, [id]);

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setMensaje(null);
    try {
      await actualizarMarcaPlataforma(id, form);
      setMensaje('Empresa actualizada correctamente.');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function activarPlan(e) {
    e.preventDefault();
    setProcesandoPlan(true);
    setError(null);
    setMensaje(null);
    try {
      await activarSuscripcionMarcaPlataforma(id, {
        plan_tipo: planForm.plan_tipo,
        monto: planForm.monto || null,
      });
      setMensaje('Plan activado. El conteo inicia hoy.');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesandoPlan(false);
    }
  }

  async function renovarPlan(e) {
    e.preventDefault();
    setProcesandoPlan(true);
    setError(null);
    setMensaje(null);
    try {
      await renovarSuscripcionMarcaPlataforma(id, {
        plan_tipo: planForm.plan_tipo,
        monto: planForm.monto || null,
      });
      setMensaje('Renovación por pago registrada.');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesandoPlan(false);
    }
  }

  async function renovarManual(e) {
    e.preventDefault();
    setProcesandoPlan(true);
    setError(null);
    setMensaje(null);
    try {
      const dias = Number(manualForm.dias);
      const datos = await otorgarDiasSuscripcionMarcaPlataforma(id, {
        dias,
        sumar: manualForm.sumar,
        monto: manualForm.conCosto && manualForm.monto !== ''
          ? Number(manualForm.monto)
          : null,
      });
      setMensaje(datos.mensaje || 'Renovación manual registrada.');
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesandoPlan(false);
    }
  }

  async function resetearContrasena(e) {
    e.preventDefault();
    if (!nuevaContrasena || nuevaContrasena.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres.');
      return;
    }
    setReseteando(true);
    setError(null);
    setMensaje(null);
    try {
      await resetearContrasenaMarcaPlataforma(id, nuevaContrasena);
      setNuevaContrasena('');
      setMensaje(`Contrasena actualizada para ${adminCorreo}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setReseteando(false);
    }
  }

  return {
    id,
    navigate,
    form,
    setForm,
    suscripcion,
    historial,
    planForm,
    setPlanForm,
    modoPlan,
    setModoPlan,
    manualForm,
    setManualForm,
    adminCorreo,
    adminNombre,
    nuevaContrasena,
    setNuevaContrasena,
    cargando,
    enviando,
    procesandoPlan,
    reseteando,
    historialAbierto,
    setHistorialAbierto,
    error,
    mensaje,
    cargar,
    guardar,
    activarPlan,
    renovarPlan,
    renovarManual,
    resetearContrasena,
  };
}
