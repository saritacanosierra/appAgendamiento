import {
  BotonPrincipal,
  CampoFormulario,
  Cargando,
  IconoApp,
  InputTexto,
  MensajeError,
} from '../../../compartido/componentes';
import ModalDetalleMarcaPlataforma from '../../../componentes/plataforma/modal_detalle_marca/ModalDetalleMarcaPlataforma';
import { useMarcasPlataforma } from '../../../modulos/plataforma/hooks/useMarcasPlataforma';
import '../../../estilos/plataforma/marcas/marcas.css';

function EstadoBadgeCompacto({ activa, planHabilitado, suscripcion }) {
  if (!activa) {
    return <span className="marcas-plataforma__badge marcas-plataforma__badge--suspendida">Suspendida</span>;
  }
  if (suscripcion?.vencido) {
    return <span className="marcas-plataforma__badge marcas-plataforma__badge--vencida">Vencida</span>;
  }
  if (suscripcion?.porVencer) {
    return <span className="marcas-plataforma__badge marcas-plataforma__badge--por-vencer">Por vencer</span>;
  }
  if (!planHabilitado) {
    return <span className="marcas-plataforma__badge marcas-plataforma__badge--plan">Sin plan</span>;
  }
  return <span className="marcas-plataforma__badge marcas-plataforma__badge--activa">Activa</span>;
}

export default function MarcasPlataformaVista() {
  const {
    cargando,
    error,
    mensaje,
    mostrarForm,
    setMostrarForm,
    form,
    setForm,
    enviando,
    marcas,
    busqueda,
    setBusqueda,
    marcasFiltradas,
    abrirDetalleMarca,
    cargar,
    crearMarca,
    copiasHuerfanas,
    huerfanaPendiente,
    setHuerfanaPendiente,
    restaurandoCopia,
    eliminandoCopia,
    restaurarHuerfana,
    eliminarHuerfana,
    marcaDetalle,
    setMarcaDetalle,
    cargandoDetalle,
    entrandoPanel,
    entrarPanelMarca,
    toggleCampo,
    otorgarDias,
    otorgandoDias,
    suspendiendo,
    eliminando,
    eliminarMarca,
    copias,
    cargandoCopias,
    guardandoCopia,
    guardarCopia,
    descargarCopia,
    restaurarCopia,
    subirCopia,
  } = useMarcasPlataforma();
  if (cargando) return <Cargando />;

  return (
    <div className="marcas-plataforma">
      <header className="marcas-plataforma__cabecera">
        <div>
          <h2>Mis marcas</h2>
          <p>
            Lista de todas las empresas que gestionas. Toca el icono de cada marca para ver plan,
            enlaces, admin y acciones.
          </p>
        </div>
        <BotonPrincipal onClick={() => setMostrarForm(!mostrarForm)}>
          {mostrarForm ? 'Cancelar' : '+ Agregar marca'}
        </BotonPrincipal>
      </header>

      {error && <MensajeError mensaje={error} onReintentar={cargar} />}
      {mensaje && <p className="marcas-plataforma__exito">{mensaje}</p>}

      {mostrarForm && (
        <form className="marcas-plataforma__formulario" onSubmit={crearMarca}>
          <h3>Nueva empresa / marca</h3>
          <p className="marcas-plataforma__form-hint">
            Ejemplo: crea &quot;DaniSpa&quot; y luego &quot;AlejaNails&quot; como marcas separadas.
          </p>
          <CampoFormulario etiqueta="Nombre comercial" id="mp-nombre" requerido>
            <InputTexto
              id="mp-nombre"
              capitalizar="palabras"
              value={form.nombre_comercial}
              placeholder="DaniSpa"
              onChange={(e) => setForm({ ...form, nombre_comercial: e.target.value })}
              required
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Slug URL (opcional)" id="mp-slug">
            <InputTexto
              id="mp-slug"
              capitalizar={false}
              value={form.slug}
              placeholder="danispa"
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Admin — nombre" id="mp-admin-nombre" requerido>
            <InputTexto
              id="mp-admin-nombre"
              capitalizar="palabras"
              value={form.admin_nombre}
              onChange={(e) => setForm({ ...form, admin_nombre: e.target.value })}
              required
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Admin — correo" id="mp-admin-correo" requerido>
            <input
              id="mp-admin-correo"
              type="email"
              value={form.admin_correo}
              placeholder="admin@danispa.test"
              onChange={(e) => setForm({ ...form, admin_correo: e.target.value })}
              required
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Admin — contrasena" id="mp-admin-pass" requerido>
            <input
              id="mp-admin-pass"
              type="password"
              minLength={8}
              value={form.admin_contrasena}
              onChange={(e) => setForm({ ...form, admin_contrasena: e.target.value })}
              required
            />
          </CampoFormulario>
          <label className="marcas-plataforma__check">
            <input
              type="checkbox"
              checked={form.plan_habilitado}
              onChange={(e) => setForm({ ...form, plan_habilitado: e.target.checked })}
            />
            Plan habilitado (puede operar)
          </label>
          <BotonPrincipal tipo="submit" deshabilitado={enviando}>
            {enviando ? 'Creando...' : 'Crear marca'}
          </BotonPrincipal>
        </form>
      )}

      <section className="marcas-plataforma__lista-seccion">
        <div className="marcas-plataforma__tabla-cabecera">
          <p className="marcas-plataforma__conteo">
            <strong>{marcas.length}</strong> {marcas.length === 1 ? 'marca' : 'marcas'} registradas
          </p>
          {marcas.length > 0 && (
            <input
              type="search"
              className="marcas-plataforma__busqueda"
              placeholder="Buscar por nombre, slug o correo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          )}
        </div>

        {marcas.length === 0 ? (
          <div className="marcas-plataforma__vacio">
            <p>Aun no tienes marcas registradas.</p>
            <p>Crea la primera, por ejemplo <strong>DaniSpa</strong>, y luego agrega <strong>AlejaNails</strong>.</p>
            <BotonPrincipal onClick={() => setMostrarForm(true)}>+ Agregar primera marca</BotonPrincipal>
          </div>
        ) : marcasFiltradas.length === 0 ? (
          <p className="marcas-plataforma__sin-resultados">No hay marcas que coincidan con &quot;{busqueda}&quot;.</p>
        ) : (
          <ul className="marcas-plataforma__lista">
            {marcasFiltradas.map((marca) => (
              <li key={marca.id} className="marcas-plataforma__item">
                <div className="marcas-plataforma__item-info">
                  <strong className="marcas-plataforma__nombre">{marca.nombreComercial}</strong>
                  <EstadoBadgeCompacto
                    activa={marca.activa}
                    planHabilitado={marca.planHabilitado}
                    suscripcion={marca.suscripcion}
                  />
                </div>
                <button
                  type="button"
                  className="marcas-plataforma__ver-detalle"
                  onClick={() => abrirDetalleMarca(marca)}
                  aria-label={`Ver detalle de ${marca.nombreComercial}`}
                >
                  <IconoApp nombre="ojo" tamano="md" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {copiasHuerfanas.length > 0 && (
        <section className="marcas-plataforma__copias">
          <h3>Copias de empresas que ya no están</h3>
          <p>Restaurar vuelve a crear solo esa empresa. La papelera borra la copia y ya no se puede recuperar.</p>
          <ul>
            {copiasHuerfanas.map((copia) => {
              const pendiente = huerfanaPendiente?.archivo === copia.archivo ? huerfanaPendiente.accion : null;
              const ocupada = restaurandoCopia || eliminandoCopia;
              return (
                <li key={copia.archivo}>
                  <div>
                    <strong>{copia.nombre}</strong>
                    <span>{copia.clientes} clientas · {copia.citas} citas</span>
                  </div>
                  {pendiente === 'restaurar' ? (
                    <div className="marcas-plataforma__copia-confirmar">
                      <p>Se vuelve a crear {copia.nombre} con esta copia. Las demás empresas quedan igual.</p>
                      <button type="button" onClick={() => setHuerfanaPendiente(null)} disabled={ocupada}>
                        Cancelar
                      </button>
                      <button type="button" onClick={() => restaurarHuerfana(copia)} disabled={ocupada}>
                        {restaurandoCopia ? 'Restaurando...' : 'Restaurar esta empresa'}
                      </button>
                    </div>
                  ) : pendiente === 'eliminar' ? (
                    <div className="marcas-plataforma__copia-confirmar marcas-plataforma__copia-confirmar--peligro">
                      <p>Se borra la copia de {copia.nombre}. Esa empresa ya no se puede volver a crear desde aquí.</p>
                      <button type="button" onClick={() => setHuerfanaPendiente(null)} disabled={ocupada}>
                        Cancelar
                      </button>
                      <button type="button" onClick={() => eliminarHuerfana(copia)} disabled={ocupada}>
                        {eliminandoCopia ? 'Eliminando...' : 'Eliminar esta copia'}
                      </button>
                    </div>
                  ) : (
                    <div className="marcas-plataforma__copia-acciones">
                      <button type="button" onClick={() => setHuerfanaPendiente({ archivo: copia.archivo, accion: 'restaurar' })}>
                        Restaurar
                      </button>
                      <button
                        type="button"
                        className="marcas-plataforma__copia-papelera"
                        onClick={() => setHuerfanaPendiente({ archivo: copia.archivo, accion: 'eliminar' })}
                        aria-label={`Eliminar la copia de ${copia.nombre}`}
                        title="Eliminar esta copia"
                      >
                        <IconoApp nombre="eliminar" tamano="md" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ModalDetalleMarcaPlataforma
        marca={marcaDetalle}
        abierto={Boolean(marcaDetalle)}
        cargando={cargandoDetalle}
        onCerrar={() => setMarcaDetalle(null)}
        entrandoPanel={entrandoPanel}
        onEntrarPanel={entrarPanelMarca}
        onToggleActiva={(marca) => toggleCampo(marca, 'activa')}
        onTogglePlan={(marca) => toggleCampo(marca, 'plan')}
        onOtorgarDias={otorgarDias}
        otorgandoDias={otorgandoDias}
        suspendiendo={suspendiendo}
        eliminando={eliminando}
        onEliminar={eliminarMarca}
        copias={copias}
        cargandoCopias={cargandoCopias}
        guardandoCopia={guardandoCopia}
        restaurandoCopia={restaurandoCopia}
        onGuardarCopia={guardarCopia}
        onDescargarCopia={descargarCopia}
        onRestaurarCopia={restaurarCopia}
        onSubirCopia={subirCopia}
      />
    </div>
  );
}
