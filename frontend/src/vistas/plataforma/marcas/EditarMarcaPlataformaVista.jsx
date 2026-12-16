import { Link } from 'react-router-dom';
import {
  BotonPrincipal,
  CampoFormulario,
  Cargando,
  InputTexto,
  MensajeError,
} from '../../../compartido/componentes';
import { ItemHistorial, ResumenSuscripcion } from '../../../componentes/plataforma/editar_marca/PiezasSuscripcionMarca';
import { RUTAS_PLATAFORMA } from '../../../compartido/constantes';
import { ModalPortal } from '../../../compartido/utilidades/modalPortal';
import { useEditarMarcaPlataforma } from '../../../modulos/plataforma/hooks/useEditarMarcaPlataforma';
import '../../../estilos/plataforma/marcas/editar_marca.css';

const PLANES = [
  { valor: 'mensual', etiqueta: 'Mensual' },
  { valor: 'trimestral', etiqueta: 'Trimestral' },
  { valor: 'semestral', etiqueta: 'Semestral' },
  { valor: 'anual', etiqueta: 'Anual' },
];

export default function EditarMarcaPlataformaVista() {
  const {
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
  } = useEditarMarcaPlataforma();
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

