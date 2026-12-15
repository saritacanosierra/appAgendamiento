import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BotonPrincipal,
  CampoFormulario,
  Cargando,
  InputTexto,
  MensajeError,
} from '../../../compartido/componentes';
import { RUTAS_PLATAFORMA } from '../../../compartido/constantes';
import { ModalPortal } from '../../../compartido/utilidades/modalPortal';
import { formatearFecha } from '../../../compartido/utilidades/temaMarca';
import {
  activarSuscripcionMarcaPlataforma,
  actualizarMarcaPlataforma,
  listarHistorialSuscripcionMarcaPlataforma,
  obtenerMarcaPlataforma,
  otorgarDiasSuscripcionMarcaPlataforma,
  renovarSuscripcionMarcaPlataforma,
  resetearContrasenaMarcaPlataforma,
} from '../../../modulos/plataforma/servicios/plataformaServicio';
import { textoDiasDesdeFacturacion, textoDiasParaVencer } from '../../../modulos/plataforma/utilidades/suscripcionMarca';
import '../../../estilos/plataforma/marcas/editar_marca.css';

const PLANES = [
  { valor: 'mensual', etiqueta: 'Mensual' },
  { valor: 'trimestral', etiqueta: 'Trimestral' },
  { valor: 'semestral', etiqueta: 'Semestral' },
  { valor: 'anual', etiqueta: 'Anual' },
];

function ItemHistorial({ item }) {
  const esManual = item.origen === 'manual' || item.accion === 'cortesia';
  const titulo = esManual
    ? 'Renovación manual'
    : (item.accion === 'activacion' ? 'Activación por pago' : 'Renovación por pago');
  const diasTxt = item.diasOtorgados != null
    ? (item.diasOtorgados === 1 ? '1 día' : `${item.diasOtorgados} días`)
    : null;
  const costoTxt = esManual
    ? (item.conCosto
      ? `Con costo · $${Number(item.monto).toLocaleString('es-CO')}`
      : 'Sin costo')
    : (item.monto != null
      ? `$${Number(item.monto).toLocaleString('es-CO')}`
      : null);

  return (
    <li className={esManual ? 'editar-marca-plataforma__hist-item editar-marca-plataforma__hist-item--manual' : 'editar-marca-plataforma__hist-item editar-marca-plataforma__hist-item--pago'}>
      <div className="editar-marca-plataforma__hist-cabecera">
        <strong>{titulo}</strong>
        <span className={esManual ? 'editar-marca-plataforma__chip editar-marca-plataforma__chip--manual' : 'editar-marca-plataforma__chip editar-marca-plataforma__chip--pago'}>
          {esManual ? 'Manual' : 'Pago'}
        </span>
      </div>
      <p>
        {formatearFecha(item.inicioEn)} → {formatearFecha(item.venceEn)}
        {item.planTipo ? ` · ${item.planTipo}` : ''}
      </p>
      <p className="editar-marca-plataforma__hist-meta">
        {diasTxt && <span>{diasTxt} de uso</span>}
        {costoTxt && <span>{costoTxt}</span>}
      </p>
    </li>
  );
}

function ResumenSuscripcion({ suscripcion }) {
  if (!suscripcion?.configurado) {
    return <p className="editar-marca-plataforma__hint">Sin plan configurado. Activa uno para contar la vigencia.</p>;
  }

  return (
    <dl className="editar-marca-plataforma__suscripcion-resumen">
      <div>
        <dt>Plan</dt>
        <dd>{suscripcion.tipoEtiqueta}</dd>
      </div>
      <div>
        <dt>Activado el</dt>
        <dd>{suscripcion.inicioEn ? formatearFecha(suscripcion.inicioEn) : '—'}</dd>
      </div>
      <div>
        <dt>Vence</dt>
        <dd>{formatearFecha(suscripcion.venceEn)}</dd>
      </div>
      <div>
        <dt>Dias desde facturacion</dt>
        <dd>{textoDiasDesdeFacturacion(suscripcion) ?? '—'}</dd>
      </div>
      <div>
        <dt>Faltan para vencer</dt>
        <dd className={suscripcion.vencido ? 'editar-marca-plataforma__vencido' : ''}>
          {textoDiasParaVencer(suscripcion) ?? '—'}
        </dd>
      </div>
      {suscripcion.monto != null && (
        <div>
          <dt>Monto</dt>
          <dd>${Number(suscripcion.monto).toLocaleString('es-CO')}</dd>
        </div>
      )}
    </dl>
  );
}

export default function EditarMarcaPlataformaVista() {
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

  if (cargando) return <Cargando />;
  if (error && !form) return <MensajeError mensaje={error} onReintentar={cargar} />;
  if (!form) return null;

  return (
    <div className="editar-marca-plataforma">
      <p className="editar-marca-plataforma__volver">
        <Link to={RUTAS_PLATAFORMA.marcas}>← Volver a empresas</Link>
      </p>

      <header className="editar-marca-plataforma__cabecera">
        <div>
          <h2>Editar empresa</h2>
          <p>
            {form.totalCitas} citas · {form.totalUsuarios} usuarios ·{' '}
            <a href={`/m/${form.slug}`} target="_blank" rel="noreferrer">
              Ver sitio publico
            </a>
          </p>
        </div>
      </header>

      {error && <MensajeError mensaje={error} />}
      {mensaje && <p className="editar-marca-plataforma__exito">{mensaje}</p>}

      <section className="editar-marca-plataforma__suscripcion">
        <h3>Suscripción del servicio</h3>
        <p className="editar-marca-plataforma__hint">
          Separa renovación por pago y renovación manual (días de cortesía).
          Al vencer se bloquea admin y sitio hasta reactivar.
        </p>

        <ResumenSuscripcion suscripcion={suscripcion} />

        <div className="editar-marca-plataforma__modos" role="tablist" aria-label="Tipo de renovación">
          <button
            type="button"
            role="tab"
            aria-selected={modoPlan === 'pago'}
            className={modoPlan === 'pago' ? 'editar-marca-plataforma__modo editar-marca-plataforma__modo--activo' : 'editar-marca-plataforma__modo'}
            onClick={() => setModoPlan('pago')}
          >
            Por pago
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modoPlan === 'manual'}
            className={modoPlan === 'manual' ? 'editar-marca-plataforma__modo editar-marca-plataforma__modo--activo' : 'editar-marca-plataforma__modo'}
            onClick={() => setModoPlan('manual')}
          >
            Manual (días)
          </button>
        </div>

        {modoPlan === 'pago' ? (
          <form className="editar-marca-plataforma__suscripcion-form" onSubmit={suscripcion?.configurado ? renovarPlan : activarPlan}>
            <p className="editar-marca-plataforma__modo-ayuda">
              Periodo del plan (mensual, etc.) cuando la marca pagó.
            </p>
            <CampoFormulario etiqueta="Tipo de plan" id="em-plan-tipo" requerido>
              <select
                id="em-plan-tipo"
                value={planForm.plan_tipo}
                onChange={(e) => setPlanForm({ ...planForm, plan_tipo: e.target.value })}
              >
                {PLANES.map((plan) => (
                  <option key={plan.valor} value={plan.valor}>{plan.etiqueta}</option>
                ))}
              </select>
            </CampoFormulario>
            <CampoFormulario etiqueta="Monto cobrado" id="em-plan-monto">
              <input
                id="em-plan-monto"
                type="number"
                min="0"
                step="0.01"
                value={planForm.monto}
                onChange={(e) => setPlanForm({ ...planForm, monto: e.target.value })}
                placeholder="Ej. 25000"
              />
            </CampoFormulario>
            <div className="editar-marca-plataforma__acciones">
              <BotonPrincipal tipo="submit" deshabilitado={procesandoPlan}>
                {procesandoPlan
                  ? 'Procesando…'
                  : suscripcion?.configurado
                    ? 'Registrar renovación por pago'
                    : 'Activar por pago'}
              </BotonPrincipal>
            </div>
          </form>
        ) : (
          <form className="editar-marca-plataforma__suscripcion-form" onSubmit={renovarManual}>
            <p className="editar-marca-plataforma__modo-ayuda">
              Tú eliges cuántos días de uso, con o sin costo.
            </p>
            <CampoFormulario etiqueta="Días de uso" id="em-manual-dias" requerido>
              <input
                id="em-manual-dias"
                type="number"
                min="1"
                max="3650"
                value={manualForm.dias}
                onChange={(e) => setManualForm({ ...manualForm, dias: e.target.value })}
                required
              />
            </CampoFormulario>
            <label className="editar-marca-plataforma__check">
              <input
                type="checkbox"
                checked={manualForm.sumar}
                onChange={(e) => setManualForm({ ...manualForm, sumar: e.target.checked })}
              />
              Sumar a los días que ya tiene
            </label>
            <label className="editar-marca-plataforma__check">
              <input
                type="checkbox"
                checked={manualForm.conCosto}
                onChange={(e) => setManualForm({ ...manualForm, conCosto: e.target.checked })}
              />
              Esta renovación manual tuvo un costo
            </label>
            {manualForm.conCosto && (
              <CampoFormulario etiqueta="Monto cobrado (manual)" id="em-manual-monto" requerido>
                <input
                  id="em-manual-monto"
                  type="number"
                  min="0"
                  step="0.01"
                  value={manualForm.monto}
                  onChange={(e) => setManualForm({ ...manualForm, monto: e.target.value })}
                  placeholder="Ej. 10000"
                  required
                />
              </CampoFormulario>
            )}
            <div className="editar-marca-plataforma__acciones">
              <BotonPrincipal tipo="submit" deshabilitado={procesandoPlan}>
                {procesandoPlan ? 'Procesando…' : 'Aplicar renovación manual'}
              </BotonPrincipal>
            </div>
          </form>
        )}

        <button
          type="button"
          className="editar-marca-plataforma__ver-historial"
          onClick={() => setHistorialAbierto(true)}
          disabled={historial.length === 0}
        >
          {historial.length === 0
            ? 'Sin historial aún'
            : `Ver historial (${historial.length})`}
        </button>
      </section>

      <ModalPortal abierto={historialAbierto}>
        <div
          className="editar-marca-plataforma__modal-hist"
          role="dialog"
          aria-modal="true"
          aria-labelledby="em-historial-titulo"
        >
          <button
            type="button"
            className="editar-marca-plataforma__modal-hist-fondo"
            onClick={() => setHistorialAbierto(false)}
            aria-label="Cerrar"
          />
          <div className="editar-marca-plataforma__modal-hist-panel">
            <header className="editar-marca-plataforma__modal-hist-cabecera">
              <h3 id="em-historial-titulo">Historial de suscripción</h3>
              <button
                type="button"
                className="editar-marca-plataforma__modal-hist-cerrar"
                onClick={() => setHistorialAbierto(false)}
              >
                Cerrar
              </button>
            </header>
            <div className="editar-marca-plataforma__modal-hist-cuerpo">
              {historial.length === 0 ? (
                <p className="editar-marca-plataforma__hint">Todavía no hay movimientos.</p>
              ) : (
                <ul className="editar-marca-plataforma__hist-lista">
                  {historial.map((item) => (
                    <ItemHistorial key={item.id} item={item} />
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </ModalPortal>

      <form className="editar-marca-plataforma__formulario" onSubmit={guardar}>
        <CampoFormulario etiqueta="Nombre comercial" id="em-nombre" requerido>
          <InputTexto
            id="em-nombre"
            capitalizar="palabras"
            value={form.nombre_comercial}
            onChange={(e) => setForm({ ...form, nombre_comercial: e.target.value })}
            required
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Slug URL" id="em-slug" requerido>
          <InputTexto
            id="em-slug"
            capitalizar={false}
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            required
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Telefono" id="em-tel">
          <input
            id="em-tel"
            value={form.telefono}
            onChange={(e) => setForm({ ...form, telefono: e.target.value })}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="WhatsApp" id="em-wa">
          <input
            id="em-wa"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Direccion" id="em-dir">
          <input
            id="em-dir"
            value={form.direccion}
            onChange={(e) => setForm({ ...form, direccion: e.target.value })}
          />
        </CampoFormulario>

        <label className="editar-marca-plataforma__check">
          <input
            type="checkbox"
            checked={form.activa}
            onChange={(e) => setForm({ ...form, activa: e.target.checked })}
          />
          Empresa activa (visible en plataforma)
        </label>
        <label className="editar-marca-plataforma__check">
          <input
            type="checkbox"
            checked={form.plan_habilitado}
            onChange={(e) => setForm({ ...form, plan_habilitado: e.target.checked })}
          />
          Plan habilitado manualmente (usar solo si no hay vigencia configurada)
        </label>

        <div className="editar-marca-plataforma__acciones">
          <BotonPrincipal tipo="submit" deshabilitado={enviando}>
            {enviando ? 'Guardando...' : 'Guardar cambios'}
          </BotonPrincipal>
          <BotonPrincipal tipo="button" variante="secundario" onClick={() => navigate(RUTAS_PLATAFORMA.marcas)}>
            Cancelar
          </BotonPrincipal>
        </div>
      </form>

      <section className="editar-marca-plataforma__admin">
        <h3>Administrador de la marca</h3>
        {adminCorreo ? (
          <>
            <p><strong>{adminNombre}</strong> — {adminCorreo}</p>
            <form className="editar-marca-plataforma__reset" onSubmit={resetearContrasena}>
              <CampoFormulario etiqueta="Nueva contrasena" id="em-pass" requerido>
                <input
                  id="em-pass"
                  type="password"
                  minLength={8}
                  value={nuevaContrasena}
                  onChange={(e) => setNuevaContrasena(e.target.value)}
                  placeholder="Minimo 8 caracteres"
                  required
                />
              </CampoFormulario>
              <BotonPrincipal tipo="submit" variante="secundario" deshabilitado={reseteando}>
                {reseteando ? 'Actualizando...' : 'Resetear contrasena del admin'}
              </BotonPrincipal>
            </form>
          </>
        ) : (
          <p>No hay administrador registrado para esta marca.</p>
        )}
      </section>
    </div>
  );
}
