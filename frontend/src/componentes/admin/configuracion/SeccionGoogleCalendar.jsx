import { BotonPrincipal } from '../../../compartido/componentes';
import AcordeonSeccion from './AcordeonSeccion';

export default function SeccionGoogleCalendar({
  googleEstado,
  abierta,
  onAbrir,
  conectandoGoogle,
  probandoGoogle,
  conectarGoogle,
  desconectarGoogle,
  probarGoogle,
}) {
  return (
    <AcordeonSeccion
      id="google-calendar"
      titulo="6. Google Calendar"
      resumen="Opcional: sincronizar citas"
      abierta={abierta}
      onAbrir={onAbrir}
      className="configuracion-marca__acordeon--destacada"
    >
      <p className="configuracion-marca__hint">
        No pegas un enlace manual: autorizas la cuenta de Google de tu empresa y las citas nuevas
        se registran solas en ese calendario.
      </p>
      {!googleEstado?.disponible ? (
        <div className="configuracion-marca__google-pendiente">
          <p className="configuracion-marca__hint">
            {googleEstado?.mensajePlataforma
              ?? 'La sincronizacion con Google Calendar aun no esta activa para tu cuenta.'}
          </p>
          <p className="configuracion-marca__hint">
            Cuando este disponible, pulsa <strong>Conectar Google Calendar</strong>, inicia sesion
            con la cuenta de Google de tu negocio y cada cita nueva se guardara sola en ese calendario.
          </p>
        </div>
      ) : googleEstado.conectado ? (
        <>
          <p className="configuracion-marca__google-ok">
            Conectado — las nuevas citas se sincronizan automaticamente.
          </p>
          {googleEstado.conectadoEn && (
            <p className="configuracion-marca__hint">
              Desde {new Date(googleEstado.conectadoEn).toLocaleString('es-MX')}
            </p>
          )}
          <div className="configuracion-marca__google-acciones">
            <BotonPrincipal
              type="button"
              variante="secundario"
              onClick={probarGoogle}
              deshabilitado={probandoGoogle}
            >
              {probandoGoogle ? 'Probando...' : 'Probar sincronizacion'}
            </BotonPrincipal>
            <BotonPrincipal variante="secundario" type="button" onClick={desconectarGoogle}>
              Desconectar
            </BotonPrincipal>
          </div>
        </>
      ) : (
        <>
          <p className="configuracion-marca__hint">
            Pulsa el boton y autoriza con la cuenta de Google de tu negocio (Gmail o Workspace).
          </p>
          <BotonPrincipal
            type="button"
            onClick={conectarGoogle}
            deshabilitado={conectandoGoogle}
          >
            {conectandoGoogle ? 'Redirigiendo...' : 'Conectar Google Calendar'}
          </BotonPrincipal>
        </>
      )}
    </AcordeonSeccion>
  );
}
