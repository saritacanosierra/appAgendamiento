import {
  BotonPrincipal,
  CampoFormulario,
  ImagenAmpliable,
  InputTexto,
  TextareaTexto,
} from '../../../compartido/componentes';
import { contarPalabras, LIMITE_PALABRAS_DESCRIPCION } from '../../../modulos/reservas/hooks/useServiciosAdmin';

export default function FormularioServicioAdmin({
  editandoId,
  esAdicional,
  form,
  setForm,
  actualizarCampo,
  manejarImagen,
  manejarEnviar,
  subiendoImagen,
  enviando,
}) {
  const palabras = contarPalabras(form.descripcion);

  return (
    <form className="servicios-admin__formulario" onSubmit={manejarEnviar}>
      <h2>{editandoId ? 'Editar servicio' : esAdicional ? 'Nuevo adicional' : 'Nuevo servicio de reserva'}</h2>
      <CampoFormulario etiqueta="Tipo" id="sv-tipo" requerido>
        <select
          id="sv-tipo"
          value={form.tipo}
          onChange={(e) => {
            const tipo = e.target.value;
            setForm((prev) => ({
              ...prev,
              tipo,
              duracionMinutos: tipo === 'adicional' ? '0' : prev.duracionMinutos === '0' ? '60' : prev.duracionMinutos,
            }));
          }}
        >
          <option value="marca">Servicio de reserva (marca)</option>
          <option value="adicional">Servicio adicional (Atención)</option>
        </select>
      </CampoFormulario>
      <CampoFormulario etiqueta="Nombre" id="sv-nombre" requerido>
        <InputTexto
          id="sv-nombre"
          value={form.nombre}
          onChange={(e) => actualizarCampo('nombre', e.target.value)}
          required
        />
      </CampoFormulario>
      <CampoFormulario
        etiqueta="Descripcion"
        id="sv-desc"
        ayuda={`${palabras} de ${LIMITE_PALABRAS_DESCRIPCION} palabras`}
        error={palabras > LIMITE_PALABRAS_DESCRIPCION
          ? `Máximo ${LIMITE_PALABRAS_DESCRIPCION} palabras. Borra el resto para guardar.`
          : undefined}
      >
        <TextareaTexto
          id="sv-desc"
          value={form.descripcion}
          onChange={(e) => {
            const valor = e.target.value;
            const siguientes = contarPalabras(valor);
            if (
              siguientes > LIMITE_PALABRAS_DESCRIPCION
              && valor.length >= form.descripcion.length
            ) return;
            actualizarCampo('descripcion', valor);
          }}
        />
      </CampoFormulario>
      <CampoFormulario etiqueta="Imagen del servicio" id="sv-imagen">
        <input id="sv-imagen" type="file" accept="image/*" onChange={manejarImagen} />
        {subiendoImagen && <p className="servicios-admin__hint">Subiendo imagen...</p>}
        {form.imagenRuta && (
          <ImagenAmpliable
            src={form.imagenRuta}
            alt="Vista previa del servicio"
            className="servicios-admin__preview"
          />
        )}
      </CampoFormulario>
      <div className="servicios-admin__fila">
        {!esAdicional && (
          <CampoFormulario etiqueta="Duracion (min)" id="sv-duracion" requerido>
            <input
              id="sv-duracion"
              type="number"
              min="5"
              max="480"
              value={form.duracionMinutos}
              onChange={(e) => actualizarCampo('duracionMinutos', e.target.value)}
              required
            />
          </CampoFormulario>
        )}
        <CampoFormulario etiqueta="Precio" id="sv-precio" requerido>
          <input
            id="sv-precio"
            type="number"
            min="0"
            step="0.01"
            value={form.precio}
            onChange={(e) => actualizarCampo('precio', e.target.value)}
            required
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Orden" id="sv-orden">
          <input
            id="sv-orden"
            type="number"
            min="0"
            value={form.ordenVisualizacion}
            onChange={(e) => actualizarCampo('ordenVisualizacion', e.target.value)}
          />
        </CampoFormulario>
      </div>
      <CampoFormulario etiqueta="Activo" id="sv-activo">
        <label className="servicios-admin__checkbox">
          <input
            id="sv-activo"
            type="checkbox"
            checked={form.activo}
            onChange={(e) => actualizarCampo('activo', e.target.checked)}
          />
          {esAdicional
            ? 'Disponible como botón rápido en Atención'
            : 'Visible en reservas publicas'}
        </label>
      </CampoFormulario>
      <BotonPrincipal tipo="submit" anchoCompleto deshabilitado={enviando}>
        {enviando ? 'Guardando...' : editandoId ? 'Actualizar servicio' : 'Crear servicio'}
      </BotonPrincipal>
    </form>
  );
}
