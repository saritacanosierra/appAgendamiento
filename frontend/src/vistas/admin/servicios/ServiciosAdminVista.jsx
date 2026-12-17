import { useEffect, useRef } from 'react';
import {
  BotonPrincipal,
  Cargando,
  EstadoVacio,
  MensajeError,
  ModalConfirmacion,
  TarjetaServicio,
  IconoApp,
} from '../../../compartido/componentes';
import FormularioServicioAdmin from '../../../componentes/admin/servicios/FormularioServicioAdmin';
import { AyudaPasoTienda } from '../../../componentes/admin/guia_personalizacion/GuiaPersonalizacion';
import { useServiciosAdmin } from '../../../modulos/reservas/hooks/useServiciosAdmin';
import '../../../estilos/admin/servicios/servicios.css';

const FILTROS_TIPO = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'marca', etiqueta: 'Reservas' },
  { id: 'adicional', etiqueta: 'Adicionales' },
];

export default function ServiciosAdminVista() {
  const formularioRef = useRef(null);
  const {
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
    esAdicional,
    cargar,
    abrirCrear,
    abrirEditar,
    cerrarForm,
    actualizarCampo,
    manejarImagen,
    manejarEnviar,
    confirmarEliminar,
  } = useServiciosAdmin();

  useEffect(() => {
    if (!mostrarForm) return;
    const nodo = formularioRef.current;
    if (!nodo) return;
    nodo.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const primerCampo = nodo.querySelector('input, select, textarea');
    primerCampo?.focus({ preventScroll: true });
  }, [mostrarForm, editandoId]);

  return (
    <div className="servicios-admin">
      <ModalConfirmacion
        abierto={Boolean(servicioAEliminar)}
        titulo="Eliminar servicio"
        mensaje={
          servicioAEliminar
            ? `¿Eliminar "${servicioAEliminar.nombre}"? Esta accion no se puede deshacer.`
            : ''
        }
        textoConfirmar={eliminando ? 'Eliminando...' : 'Si, eliminar'}
        textoCancelar="Cancelar"
        onConfirmar={confirmarEliminar}
        onCancelar={() => !eliminando && setServicioAEliminar(null)}
      />

      <AyudaPasoTienda paso="servicios" />
      <header className="servicios-admin__cabecera">
        <div>
          <h1>Servicios de tu marca</h1>
          <p>Servicios de reserva (agenda pública) y adicionales (cargos rápidos en Atención). Solo de tu marca.</p>
        </div>
        <div className="servicios-admin__cabecera-acciones">
          <BotonPrincipal variante="secundario" onClick={() => abrirCrear('adicional')}>
            + Adicional
          </BotonPrincipal>
          <BotonPrincipal onClick={mostrarForm ? cerrarForm : () => abrirCrear('marca')}>
            {mostrarForm ? 'Cerrar' : '+ Servicio reserva'}
          </BotonPrincipal>
        </div>
      </header>

      <div className="servicios-admin__filtros" role="tablist" aria-label="Filtrar por tipo">
        {FILTROS_TIPO.map((filtro) => (
          <button
            key={filtro.id}
            type="button"
            role="tab"
            aria-selected={filtroTipo === filtro.id}
            className={`servicios-admin__filtro${filtroTipo === filtro.id ? ' servicios-admin__filtro--activo' : ''}`}
            onClick={() => setFiltroTipo(filtro.id)}
          >
            {filtro.etiqueta}
          </button>
        ))}
      </div>

      {mostrarForm && (
        <div
          ref={formularioRef}
          id="servicios-admin-formulario"
          className="servicios-admin__formulario-ancla"
          tabIndex={-1}
        >
          <FormularioServicioAdmin
            editandoId={editandoId}
            esAdicional={esAdicional}
            form={form}
            setForm={setForm}
            actualizarCampo={actualizarCampo}
            manejarImagen={manejarImagen}
            manejarEnviar={manejarEnviar}
            subiendoImagen={subiendoImagen}
            enviando={enviando}
          />
        </div>
      )}

      {error && <MensajeError mensaje={error} onReintentar={cargar} />}
      {cargando && <Cargando />}

      {!cargando && (
        <>
          {servicios.length === 0 ? (
            <EstadoVacio
              titulo="Aun no tienes servicios"
              mensaje="Aun no tienes servicios creados. Haz clic aqui para agregar el primero."
              textoAccion="Agregar el primer servicio"
              onAccion={() => abrirCrear('marca')}
            />
          ) : serviciosFiltrados.length === 0 ? (
            <p className="servicios-admin__vacio">
              {filtroTipo === 'adicional'
                ? 'No hay servicios adicionales. Crea uno con + Adicional.'
                : 'No hay servicios registrados.'}
            </p>
          ) : (
            <div className="servicios-admin__lista">
              {serviciosFiltrados.map((servicio) => (
                <TarjetaServicio
                  key={servicio.id}
                  servicio={servicio}
                  acciones={
                    <>
                      {(servicio.tipo ?? 'marca') === 'adicional' ? (
                        <span className="servicios-admin__badge servicios-admin__badge--adicional">
                          Adicional
                        </span>
                      ) : (
                        <span className="servicios-admin__badge servicios-admin__badge--marca">
                          Reserva
                        </span>
                      )}
                      {!servicio.activo && <span className="badge-fase">Inactivo</span>}
                      <div className="servicios-admin__acciones">
                        <button
                          type="button"
                          className="servicios-admin__accion-icono servicios-admin__accion-icono--editar"
                          onClick={() => abrirEditar(servicio)}
                          aria-label={`Editar ${servicio.nombre}`}
                          title="Editar"
                        >
                          <IconoApp nombre="editar" tamano="sm" />
                        </button>
                        <button
                          type="button"
                          className="servicios-admin__accion-icono servicios-admin__accion-icono--eliminar"
                          onClick={() => setServicioAEliminar(servicio)}
                          aria-label={`Eliminar ${servicio.nombre}`}
                          title="Eliminar"
                        >
                          <IconoApp nombre="eliminar" tamano="sm" />
                        </button>
                      </div>
                    </>
                  }
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
