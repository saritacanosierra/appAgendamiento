import { Cargando, MensajeError, ModalMensaje } from '../../../compartido/componentes';
import FormularioConfiguracionMarca from '../../../componentes/admin/configuracion/FormularioConfiguracionMarca';
import GuiasIntegracionModales from '../../../componentes/admin/configuracion/GuiasIntegracionModales';
import SeccionCuentaAdmin from '../../../componentes/admin/configuracion/SeccionCuentaAdmin';
import { AyudaPasoTienda } from '../../../componentes/admin/guia_personalizacion/GuiaPersonalizacion';
import useConfiguracionMarca from '../../../modulos/configuracion_marca/hooks/useConfiguracionMarca';
import '../../../estilos/admin/configuracion/configuracion.css';

export default function ConfiguracionMarcaVista() {
  const estado = useConfiguracionMarca();

  if (estado.cargando) return <Cargando />;
  if (estado.error && !estado.config) {
    return <MensajeError mensaje={estado.error} onReintentar={estado.cargar} />;
  }
  if (!estado.config) return null;

  return (
    <div className="configuracion-marca">
      <ModalMensaje
        abierto={Boolean(estado.modalMensaje)}
        titulo={estado.modalMensaje?.titulo ?? ''}
        mensaje={estado.modalMensaje?.mensaje}
        variante={estado.modalMensaje?.variante ?? 'exito'}
        onCerrar={() => estado.setModalMensaje(null)}
      />

      <GuiasIntegracionModales
        guiaAbierta={estado.guiaAbierta}
        onCerrar={() => estado.setGuiaAbierta(null)}
      />

      <AyudaPasoTienda paso="marca" />
      <h1>Mi marca — perfil e identidad</h1>
      <p className="configuracion-marca__intro">
        Solo se abre una sección a la vez. Pulsa <strong>Abrir</strong> en la que necesites.
        Empieza por <strong>Mi cuenta</strong> si quieres cambiar tu correo o contraseña.
        Para las fotos del inicio, usa Carrusel en el menú.
      </p>

      {estado.error && <MensajeError mensaje={estado.error} />}

      <div className="configuracion-marca__lista">
        <SeccionCuentaAdmin
          abierta={estado.seccionAbierta === 'cuenta-admin'}
          onAbrir={estado.abrirSeccion}
          onGuardado={estado.recargarSesion}
          onMensaje={estado.setModalMensaje}
        />

        <FormularioConfiguracionMarca estado={estado} />
      </div>
    </div>
  );
}
