import { useEffect, useState } from 'react';
import { RUTAS_ADMIN } from '../../../compartido/constantes';
import {
  AjustarImagenModal,
  BotonPrincipal,
  CampoFormulario,
  ImagenAmpliable,
  InputTexto,
  TextareaTexto,
} from '../../../compartido/componentes';
import { esImagenAjustable } from '../../../compartido/utilidades/recortarImagen';
import AcordeonSeccion from './AcordeonSeccion';
import SeccionAbonoReservas from './SeccionAbonoReservas';
import SeccionAvisosReservar from './SeccionAvisosReservar';
import SeccionGoogleCalendar from './SeccionGoogleCalendar';
import SeccionHorariosMarca from './SeccionHorariosMarca';

export default function FormularioConfiguracionMarca({ estado }) {
  const [ajusteLogo, setAjusteLogo] = useState(null);
  const {
    config,
    setConfig,
    googleEstado,
    seccionAbierta,
    abrirSeccion,
    enviando,
    subiendoLogo,
    actualizarCampo,
    subirLogo,
    manejarGuardar,
    aplicarPais,
    toggleDia,
    actualizarHorario,
    actualizarBloqueo,
    quitarBloqueo,
    agregarBloqueo,
    conectandoGoogle,
    probandoGoogle,
    conectarGoogle,
    desconectarGoogle,
    probarGoogle,
    actualizarNotificaciones,
    actualizarWhatsappApi,
    actualizarCorreoSmtp,
    actualizarAbono,
    aplicarGmailRapido,
    whatsappTokenNuevo,
    setWhatsappTokenNuevo,
    correoSmtpContrasenaNueva,
    setCorreoSmtpContrasenaNueva,
    telefonoPruebaWhatsapp,
    setTelefonoPruebaWhatsapp,
    correoPrueba,
    setCorreoPrueba,
    probarWhatsapp,
    probarCorreo,
    probandoWhatsapp,
    probandoCorreo,
    setGuiaAbierta,
  } = estado;

  useEffect(() => () => {
    if (ajusteLogo?.url) URL.revokeObjectURL(ajusteLogo.url);
  }, [ajusteLogo]);

  function cerrarAjusteLogo() {
    if (ajusteLogo?.url) URL.revokeObjectURL(ajusteLogo.url);
    setAjusteLogo(null);
  }

  function elegirLogo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = '';
    if (!archivo) return;

    if (!esImagenAjustable(archivo)) {
      subirLogo(archivo).catch(() => {});
      return;
    }

    if (ajusteLogo?.url) URL.revokeObjectURL(ajusteLogo.url);
    setAjusteLogo({
      archivo,
      url: URL.createObjectURL(archivo),
    });
  }

  async function confirmarLogo(archivoRecortado) {
    await subirLogo(archivoRecortado);
    cerrarAjusteLogo();
  }

  return (
    <form className="configuracion-marca__formulario" onSubmit={manejarGuardar}>
      <AjustarImagenModal
        abierto={Boolean(ajusteLogo)}
        fuenteUrl={ajusteLogo?.url}
        nombreArchivo={ajusteLogo?.archivo?.name || 'logo.jpg'}
        titulo="Ajustar logo"
        ayuda="Arrastra para centrar y usa el zoom. El logo se guarda cuadrado."
        forma="cuadrado"
        onCancelar={cerrarAjusteLogo}
        onConfirmar={confirmarLogo}
      />
      <AcordeonSeccion
        id="identidad"
        titulo="1. Identidad"
        resumen="Nombre, descripción y logo"
        abierta={seccionAbierta === 'identidad'}
        onAbrir={abrirSeccion}
      >
        <CampoFormulario etiqueta="Nombre comercial" id="cfg-nombre" requerido>
          <InputTexto
            id="cfg-nombre"
            capitalizar="palabras"
            value={config.nombreComercial}
            onChange={(e) => actualizarCampo('nombreComercial', e.target.value)}
            required
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Descripcion" id="cfg-desc">
          <TextareaTexto
            id="cfg-desc"
            value={config.descripcion ?? ''}
            onChange={(e) => actualizarCampo('descripcion', e.target.value)}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Logo" id="cfg-logo">
          <input id="cfg-logo" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.jpg,.jpeg,.png,.webp,.gif,.svg" onChange={elegirLogo} />
          <p className="configuracion-marca__hint">JPG, PNG, WEBP, GIF o SVG. Maximo 5 MB. En fotos puedes ajustar zoom y centro antes de subir.</p>
          {subiendoLogo && <p className="configuracion-marca__hint">Subiendo logo...</p>}
          {config.logo && (
            <ImagenAmpliable src={config.logo} alt="Logo de la marca" className="configuracion-marca__logo" />
          )}
        </CampoFormulario>
      </AcordeonSeccion>

      <AcordeonSeccion
        id="colores"
        titulo="2. Colores"
        resumen="Principal, fondo y texto"
        abierta={seccionAbierta === 'colores'}
        onAbrir={abrirSeccion}
      >
        <div className="configuracion-marca__colores">
          {[
            ['colorPrincipal', 'Principal'],
            ['colorSecundario', 'Secundario'],
            ['colorFondo', 'Fondo'],
            ['colorTexto', 'Texto'],
          ].map(([campo, etiqueta]) => (
            <CampoFormulario key={campo} etiqueta={etiqueta} id={`cfg-${campo}`}>
              <input
                id={`cfg-${campo}`}
                type="color"
                value={config[campo]}
                onChange={(e) => actualizarCampo(campo, e.target.value)}
              />
            </CampoFormulario>
          ))}
        </div>
      </AcordeonSeccion>

      <AcordeonSeccion
        id="contacto"
        titulo="3. Contacto"
        resumen="Teléfono, WhatsApp público y dirección"
        abierta={seccionAbierta === 'contacto'}
        onAbrir={abrirSeccion}
      >
        <CampoFormulario etiqueta="Telefono" id="cfg-tel">
          <input
            id="cfg-tel"
            value={config.telefono ?? ''}
            onChange={(e) => actualizarCampo('telefono', e.target.value)}
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="WhatsApp" id="cfg-wa">
          <input
            id="cfg-wa"
            value={config.whatsapp ?? ''}
            onChange={(e) => actualizarCampo('whatsapp', e.target.value)}
            placeholder="Numero publico visible en la web"
          />
          <p className="configuracion-marca__hint">
            Con este numero las clientas pueden escribirte por WhatsApp (enlace wa.me) sin configurar token de Meta.
            El enlace usa el indicativo que elijas abajo. Si no corresponde al pais del numero, WhatsApp dice que no existe.
            Para mensajes automaticos al reservar o recordatorios, usa la seccion de abajo.
          </p>
        </CampoFormulario>
        <CampoFormulario etiqueta="Direccion" id="cfg-dir">
          <InputTexto
            id="cfg-dir"
            value={config.direccion ?? ''}
            onChange={(e) => actualizarCampo('direccion', e.target.value)}
          />
        </CampoFormulario>
        <CampoFormulario
          etiqueta="Ciudad"
          id="cfg-ciudad"
          ayuda="Aparece en el titulo de Google: Citas de Unas en esta ciudad."
        >
          <InputTexto
            id="cfg-ciudad"
            capitalizar="palabras"
            value={config.ciudad ?? ''}
            onChange={(e) => actualizarCampo('ciudad', e.target.value)}
            placeholder="Bogota"
          />
        </CampoFormulario>
      </AcordeonSeccion>

      <AcordeonSeccion
        id="equipo"
        titulo="4. Equipo"
        resumen="Guardar y pasar a profesionales"
        abierta={seccionAbierta === 'equipo'}
        onAbrir={abrirSeccion}
      >
        <p className="configuracion-marca__hint">
          Primero se guarda la dirección y el resto de esta pantalla. Después sigues con las profesionales.
        </p>
        <BotonPrincipal
          type="button"
          anchoCompleto
          deshabilitado={enviando}
          onClick={(e) => manejarGuardar(e, RUTAS_ADMIN.equipo)}
        >
          {enviando ? 'Guardando...' : 'Guardar y seguir con las profesionales →'}
        </BotonPrincipal>
      </AcordeonSeccion>

      <SeccionHorariosMarca
        config={config}
        abierta={seccionAbierta === 'horarios'}
        onAbrir={abrirSeccion}
        aplicarPais={aplicarPais}
        actualizarCampo={actualizarCampo}
        toggleDia={toggleDia}
        actualizarHorario={actualizarHorario}
        actualizarBloqueo={actualizarBloqueo}
        quitarBloqueo={quitarBloqueo}
        agregarBloqueo={agregarBloqueo}
      />

      <SeccionGoogleCalendar
        googleEstado={googleEstado}
        abierta={seccionAbierta === 'google-calendar'}
        onAbrir={abrirSeccion}
        conectandoGoogle={conectandoGoogle}
        probandoGoogle={probandoGoogle}
        conectarGoogle={conectarGoogle}
        desconectarGoogle={desconectarGoogle}
        probarGoogle={probarGoogle}
      />

      <SeccionAbonoReservas
        config={config}
        abierta={seccionAbierta === 'abono-reservas'}
        onAbrir={abrirSeccion}
        actualizarAbono={actualizarAbono}
      />

      <AcordeonSeccion
        id="premio-puntos"
        titulo="8. Premio por puntos"
        resumen="Opcional: descuento por fidelidad"
        abierta={seccionAbierta === 'premio-puntos'}
        onAbrir={abrirSeccion}
      >
        <p className="configuracion-marca__hint">
          Cada servicio completado suma 10 puntos. Cuando la clienta llega a esta cantidad, la próxima cita tiene el descuento. Al marcar el premio como entregado, el conteo para el siguiente empieza de nuevo. El total de puntos de todos sus servicios se queda.
        </p>
        <CampoFormulario etiqueta="Puntos para el premio" id="cfg-premio-puntos">
          <input
            id="cfg-premio-puntos"
            type="number"
            min="1"
            inputMode="numeric"
            value={config.premioPuntos?.puntosNecesarios ?? ''}
            onChange={(e) => setConfig({
              ...config,
              premioPuntos: {
                ...config.premioPuntos,
                puntosNecesarios: e.target.value,
              },
            })}
            placeholder="Por ejemplo, 100"
          />
        </CampoFormulario>
        <CampoFormulario etiqueta="Porcentaje de descuento" id="cfg-premio-porcentaje">
          <input
            id="cfg-premio-porcentaje"
            type="number"
            min="1"
            max="100"
            inputMode="numeric"
            value={config.premioPuntos?.porcentaje ?? ''}
            onChange={(e) => setConfig({
              ...config,
              premioPuntos: {
                ...config.premioPuntos,
                porcentaje: e.target.value,
              },
            })}
            placeholder="Por ejemplo, 15"
          />
        </CampoFormulario>
      </AcordeonSeccion>

      <SeccionAvisosReservar
        abierta={seccionAbierta === 'confirmacion-citas'}
        onAbrir={abrirSeccion}
        config={config}
        actualizarNotificaciones={actualizarNotificaciones}
        actualizarWhatsappApi={actualizarWhatsappApi}
        actualizarCorreoSmtp={actualizarCorreoSmtp}
        aplicarGmailRapido={aplicarGmailRapido}
        whatsappTokenNuevo={whatsappTokenNuevo}
        setWhatsappTokenNuevo={setWhatsappTokenNuevo}
        correoSmtpContrasenaNueva={correoSmtpContrasenaNueva}
        setCorreoSmtpContrasenaNueva={setCorreoSmtpContrasenaNueva}
        telefonoPruebaWhatsapp={telefonoPruebaWhatsapp}
        setTelefonoPruebaWhatsapp={setTelefonoPruebaWhatsapp}
        correoPrueba={correoPrueba}
        setCorreoPrueba={setCorreoPrueba}
        probarWhatsapp={probarWhatsapp}
        probarCorreo={probarCorreo}
        probandoWhatsapp={probandoWhatsapp}
        probandoCorreo={probandoCorreo}
        onAbrirGuia={setGuiaAbierta}
      />

      <BotonPrincipal tipo="submit" anchoCompleto deshabilitado={enviando}>
        {enviando ? 'Guardando...' : 'Guardar configuracion'}
      </BotonPrincipal>
    </form>
  );
}
