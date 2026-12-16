import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../aplicacion/proveedores/ProveedorAuth';
import { RUTAS_ADMIN, zonaPorDefecto, zonasDePais } from '../../../compartido/constantes';
import { registrarEvento } from '../../analitica/analitica';
import { registrarSalon } from '../../registro/servicios/registroServicio';

const VACIO = {
  nombre_comercial: '',
  codigo_pais: '',
  zona_horaria: '',
  whatsapp: '',
  admin_correo: '',
  admin_contrasena: '',
  empresa_web: '',
};

export function useRegistroLanding() {
  const { iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(VACIO);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [creado, setCreado] = useState(null);

  function actualizar(campo, valor) {
    setForm((actual) => ({ ...actual, [campo]: valor }));
  }

  function elegirPais(codigo) {
    const zonas = zonasDePais(codigo);
    setForm((actual) => ({
      ...actual,
      codigo_pais: codigo,
      zona_horaria: zonas.some((zona) => zona.id === actual.zona_horaria)
        ? actual.zona_horaria
        : (zonas[0]?.id ?? ''),
    }));
  }

  async function registrar(evento) {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    if (form.empresa_web.trim()) {
      setError('No se pudo completar el registro.');
      setEnviando(false);
      return;
    }
    try {
      const datos = await registrarSalon({
        nombre_comercial: form.nombre_comercial,
        codigo_pais: form.codigo_pais,
        zona_horaria: form.zona_horaria || zonaPorDefecto(form.codigo_pais),
        whatsapp: form.whatsapp,
        admin_correo: form.admin_correo.trim().toLowerCase(),
        admin_contrasena: form.admin_contrasena,
        admin_nombre: form.nombre_comercial,
        empresa_web: form.empresa_web,
      });
      registrarEvento('registro_enviado');
      setCreado(datos);
      await iniciarSesion(
        form.admin_correo.trim().toLowerCase(),
        form.admin_contrasena,
        'marca'
      );
      navigate(RUTAS_ADMIN.panel);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return {
    form,
    enviando,
    error,
    creado,
    zonasRegistro: zonasDePais(form.codigo_pais),
    actualizar,
    elegirPais,
    registrar,
  };
}
