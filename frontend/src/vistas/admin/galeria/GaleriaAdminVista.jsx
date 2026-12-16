import { Link } from 'react-router-dom';
import {
  BotonPrincipal,
  Cargando,
  EstadoVacio,
  GaleriaFiltrosAcordeon,
  IconoApp,
  ImagenAmpliable,
  MensajeError,
  ModalConfirmacion,
  CampoFormulario,
  InputTexto,
} from '../../../compartido/componentes';
import GaleriaCatalogoPanel from '../../../componentes/admin/galeria_catalogo/GaleriaCatalogoPanel';
import { AyudaPasoTienda } from '../../../componentes/admin/guia_personalizacion/GuiaPersonalizacion';
import { RUTAS_ADMIN } from '../../../compartido/constantes';
import { useGaleriaAdmin } from '../../../modulos/galeria/hooks/useGaleriaAdmin';
import { etiquetaDesdeCatalogo } from '../../../modulos/galeria/utilidades/filtrarDisenosGaleria';
import '../../../estilos/admin/galeria/galeria.css';
import '../../../estilos/admin/galeria/galeria_catalogo.css';
import '../../../estilos/admin/comun/aviso-carrusel.css';

export default function GaleriaAdminVista() {
  const {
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
  } = useGaleriaAdmin();

  return (
    <div className="galeria-admin">
      <ModalConfirmacion
        abierto={Boolean(disenoAEliminar)}
        titulo="Eliminar foto"
        mensaje={
          disenoAEliminar
            ? `¿Eliminar "${disenoAEliminar.titulo}"? Tu clienta ya no podrá verla ni elegirla.`
            : ''
        }
        textoConfirmar={eliminando ? 'Eliminando...' : 'Sí, eliminar'}
        textoCancelar="Cancelar"
        onConfirmar={confirmarEliminar}
        onCancelar={() => !eliminando && setDisenoAEliminar(null)}
      />
      <AyudaPasoTienda paso="galeria" />
      <header className="galeria-admin__cabecera">
        <h1>Galería</h1>
        <BotonPrincipal onClick={mostrarForm ? cerrarForm : abrirCrear}>
          {mostrarForm ? 'Cerrar' : '+ Nueva foto'}
        </BotonPrincipal>
      </header>

      {!mostrarForm && (
        <p className="admin-aviso-carrusel">
          La galería es independiente del carrusel. Para fotos del inicio ve a{' '}
          <Link to={RUTAS_ADMIN.carruselInicio}>Carrusel</Link>.
        </p>
      )}

      <GaleriaCatalogoPanel catalogo={catalogo} onCambio={cargarCatalogo} />

      {!mostrarForm && (
        <GaleriaFiltrosAcordeon
          busqueda={busqueda}
          onBusquedaChange={setBusqueda}
          categoria={categoria}
          onCategoriaChange={setCategoria}
          temporada={temporada}
          onTemporadaChange={setTemporada}
          tendencia={tendencia}
          onTendenciaChange={setTendencia}
          categorias={categoriasFiltro}
          temporadas={temporadasFiltro}
          catalogo={catalogo}
          onLimpiar={() => {
            setBusqueda('');
            setCategoria('todas');
            setTemporada('todas');
            setTendencia('todas');
          }}
        />
      )}

      {mostrarForm && (
        <form className="galeria-admin__formulario" onSubmit={manejarEnviar}>
          <h2>{editandoId ? 'Editar foto' : 'Nueva foto'}</h2>
          <p className="galeria-admin__hint">
            Sube la foto y elige el filtro. Tu clienta la verá y podrá marcarla si le gusta.
          </p>
          <CampoFormulario etiqueta="Título" id="gal-titulo" requerido>
            <InputTexto
              id="gal-titulo"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              required
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Foto" id="gal-imagen" requerido>
            <input
              id="gal-imagen"
              className="galeria-admin__archivo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={manejarImagen}
            />
            {subiendoImagen && <p className="galeria-admin__hint">Subiendo imagen...</p>}
            {form.imagenRuta && (
              <ImagenAmpliable src={form.imagenRuta} alt="Vista previa" className="galeria-admin__preview" />
            )}
          </CampoFormulario>
          <div className="galeria-admin__fila">
            <CampoFormulario etiqueta="Filtro" id="gal-categoria" ayuda="Con este nombre tu clienta busca la foto.">
              <select
                id="gal-categoria"
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value, categoriaNueva: '' })}
              >
                <option value="">Elegir un filtro</option>
                {categoriasActivas.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
                <option value="__nueva">Crear un filtro</option>
              </select>
            </CampoFormulario>
            {form.categoria === '__nueva' && (
              <CampoFormulario etiqueta="Nombre del filtro" id="gal-categoria-nueva">
                <InputTexto
                  id="gal-categoria-nueva"
                  capitalizar="palabras"
                  value={form.categoriaNueva}
                  onChange={(e) => setForm({ ...form, categoriaNueva: e.target.value })}
                  placeholder="Uñas"
                />
              </CampoFormulario>
            )}
            <CampoFormulario etiqueta="Temporada" id="gal-temporada">
              <select
                id="gal-temporada"
                value={form.temporada}
                onChange={(e) => setForm({ ...form, temporada: e.target.value, temporadaNueva: '' })}
              >
                <option value="">Sin temporada</option>
                {temporadasActivas.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
                <option value="__nueva">Crear una temporada</option>
              </select>
            </CampoFormulario>
            {form.temporada === '__nueva' && (
              <CampoFormulario etiqueta="Nombre de la temporada" id="gal-temporada-nueva">
                <InputTexto
                  id="gal-temporada-nueva"
                  capitalizar="palabras"
                  value={form.temporadaNueva}
                  onChange={(e) => setForm({ ...form, temporadaNueva: e.target.value })}
                  placeholder="Navidad"
                />
              </CampoFormulario>
            )}
            <CampoFormulario etiqueta="Colores" id="gal-colores" ayuda="Sepáralos con coma.">
              <InputTexto
                id="gal-colores"
                capitalizar="lista"
                value={form.colores}
                onChange={(e) => setForm({ ...form, colores: e.target.value })}
                placeholder="rosa, nude"
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Profesional" id="gal-estilista" ayuda="Si la eliges, la foto entra en su portafolio.">
              <select
                id="gal-estilista"
                value={form.estilistaId}
                onChange={(e) => setForm({ ...form, estilistaId: e.target.value })}
              >
                <option value="">Todo el salón</option>
                {estilistas.filter((item) => item.activo).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </select>
            </CampoFormulario>
          </div>
          <div className="galeria-admin__opciones">
            <label className="galeria-admin__checkbox">
              <input
                id="gal-activo"
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              />
              Visible
            </label>
            <label className="galeria-admin__checkbox">
              <input
                id="gal-tendencia"
                type="checkbox"
                checked={form.enTendencia}
                onChange={(e) => setForm({ ...form, enTendencia: e.target.checked })}
              />
              En tendencia
            </label>
            <CampoFormulario etiqueta="Orden" id="gal-orden">
              <input
                id="gal-orden"
                type="number"
                min="0"
                value={form.ordenVisualizacion}
                onChange={(e) => setForm({ ...form, ordenVisualizacion: e.target.value })}
              />
            </CampoFormulario>
          </div>
          <BotonPrincipal
            tipo="submit"
            anchoCompleto
            deshabilitado={enviando || subiendoImagen || !form.imagenRuta}
          >
            {enviando ? 'Guardando...' : editandoId ? 'Guardar cambios' : 'Publicar foto'}
          </BotonPrincipal>
        </form>
      )}

      {error && <MensajeError mensaje={error} onReintentar={cargar} />}
      {cargando && <Cargando />}

      {!cargando && !mostrarForm && disenos.length > 0 && disenosFiltrados.length === 0 && (
        <p className="galeria-admin__vacio">No hay disenos con esos filtros.</p>
      )}

      {!cargando && !mostrarForm && (
        <div className="galeria-admin__grid">
          {disenos.length === 0 ? (
            <EstadoVacio
              titulo="Aún no tienes fotos"
              mensaje="Sube la primera. Elige o escribe un filtro para que tu clienta pueda verla y marcarla."
              textoAccion="Subir la primera foto"
              onAccion={abrirCrear}
            />
          ) : (
            disenosFiltrados.map((diseno) => (
              <article key={diseno.id} className="galeria-admin__item">
                <div className="galeria-admin__item-media">
                  <ImagenAmpliable src={diseno.imagenRuta} alt={diseno.titulo} />
                  <div className="galeria-admin__item-acciones">
                    <button type="button" className="galeria-admin__icono" aria-label={`Editar ${diseno.titulo}`} onClick={() => abrirEditar(diseno)}>
                      <IconoApp nombre="editar" />
                    </button>
                    <button type="button" className="galeria-admin__icono galeria-admin__icono--peligro" aria-label={`Eliminar ${diseno.titulo}`} onClick={() => setDisenoAEliminar(diseno)}>
                      <IconoApp nombre="eliminar" />
                    </button>
                  </div>
                  {diseno.enTendencia && (
                    <span className="galeria-admin__tendencia">Tendencia</span>
                  )}
                  {!diseno.activo && <span className="galeria-admin__oculta">Oculta</span>}
                </div>
                <div className="galeria-admin__item-info">
                  <strong>{diseno.titulo}</strong>
                  <div className="galeria-admin__item-meta">
                    {diseno.categoria && (
                      <span className="galeria-admin__item-etiqueta galeria-admin__item-etiqueta--cat">
                        {etiquetaDesdeCatalogo(diseno.categoria, catalogo)}
                      </span>
                    )}
                    {diseno.temporada && (
                      <span className="galeria-admin__item-etiqueta">
                        {etiquetaDesdeCatalogo(diseno.temporada, catalogo)}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}

