import { Link } from 'react-router-dom';
import { CampoContrasena, CampoFormulario, InputTexto } from '../../../compartido/componentes';
import { INDICATIVOS_PAIS, RUTAS_ADMIN, RUTAS_PUBLICAS } from '../../../compartido/constantes';
import MarcoFoto from './MarcoFoto';

export default function SeccionRegistroLanding({ registro }) {
  const {
    form,
    enviando,
    error,
    creado,
    zonasRegistro,
    actualizar,
    elegirPais,
    registrar,
  } = registro;

  return (
    <section className="landing__registro landing__entra" id="registro">
      <div className="landing__ancho landing__registro-grid">
        <div className="landing__registro-copia">
          <p className="landing__etiqueta">Empieza hoy</p>
          <h2>8 días para ver tu agenda llena.</h2>
          <p className="landing__bajada">
            Sin tarjeta. Sin comisión. Ella reserva sola. Luego $25.000 al mes, si te sirve.
          </p>
          <MarcoFoto
            archivo="agenda-llena.webp"
            alt="Una agenda del estudio con el día lleno de citas"
            pista="Tu agenda llena"
          />
          <ul className="landing__resumen">
            <li>Tu enlace, con tu marca</li>
            <li>La cita te llega por WhatsApp</li>
            <li>Hasta 500 fotos de tus diseños</li>
            <li>Trimestre $90.000, semestre $180.000, año $360.000</li>
          </ul>
          <p className="landing__entrar">¿Ya tienes cuenta?</p>
          <Link className="landing__cta landing__cta--ancho" to={RUTAS_ADMIN.login}>Entra al panel</Link>
        </div>

        {creado ? (
          <div className="landing__listo">
            <h3>Listo. Sigue con tu marca.</h3>
            <p>
              {creado.marca.nombreComercial} tiene {creado.prueba.dias} días gratis, hasta {creado.prueba.venceEn}.
            </p>
            <Link className="landing__cta landing__cta--ancho" to={RUTAS_ADMIN.configuracionMarca}>
              Ir al paso 2: tu marca
            </Link>
            <p className="landing__entrar">
              <Link to={RUTAS_ADMIN.panel}>Ver la lista completa en el panel</Link>
            </p>
          </div>
        ) : (
          <form className="landing__form" onSubmit={registrar}>
            <h3 className="landing__form-titulo">Activa tus 8 días</h3>
            <div className="landing__trampa" aria-hidden="true">
              <label htmlFor="reg-empresa">Sitio web</label>
              <input
                id="reg-empresa"
                name="empresa_web"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.empresa_web}
                onChange={(e) => actualizar('empresa_web', e.target.value)}
              />
            </div>
            <CampoFormulario etiqueta="Nombre de tu negocio" id="reg-nombre" requerido>
              <InputTexto
                id="reg-nombre"
                capitalizar="palabras"
                value={form.nombre_comercial}
                placeholder="Luna Studio"
                onChange={(e) => actualizar('nombre_comercial', e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario
              etiqueta="Tu correo"
              id="reg-correo"
              requerido
              ayuda="Con este correo entras al panel y recuperas la contraseña."
            >
              <input
                id="reg-correo"
                type="email"
                autoComplete="email"
                value={form.admin_correo}
                placeholder="tu@correo.com"
                onChange={(e) => actualizar('admin_correo', e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario
              etiqueta="País"
              id="reg-indicativo"
              requerido
              ayuda={
                zonasRegistro.length === 1
                  ? `Tu agenda usará la hora de ${zonasRegistro[0].etiqueta}.`
                  : 'Con el país se fija la hora de tu agenda.'
              }
            >
              <select
                id="reg-indicativo"
                value={form.codigo_pais}
                onChange={(e) => elegirPais(e.target.value)}
                required
              >
                <option value="">Elige el país</option>
                {INDICATIVOS_PAIS.map((pais) => (
                  <option key={pais.codigo} value={pais.codigo}>
                    {pais.nombre} +{pais.codigo}
                  </option>
                ))}
              </select>
            </CampoFormulario>
            {zonasRegistro.length > 1 && (
              <CampoFormulario
                etiqueta="Zona horaria"
                id="reg-zona"
                requerido
                ayuda="Los horarios, las citas pasadas y los recordatorios usan esta hora."
              >
                <select
                  id="reg-zona"
                  value={form.zona_horaria}
                  onChange={(e) => actualizar('zona_horaria', e.target.value)}
                  required
                >
                  {zonasRegistro.map((zona) => (
                    <option key={zona.id} value={zona.id}>
                      {zona.etiqueta}
                    </option>
                  ))}
                </select>
              </CampoFormulario>
            )}
            <CampoFormulario
              etiqueta="Tu número de WhatsApp"
              id="reg-whatsapp"
              requerido
              ayuda="Ahí te llegan las citas y también sirve para recuperar la contraseña."
            >
              <input
                id="reg-whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.whatsapp}
                placeholder="3001234567"
                onChange={(e) => actualizar('whatsapp', e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario
              etiqueta="Contraseña"
              id="reg-pass"
              requerido
              ayuda="Mínimo 8 caracteres. Con ella entras al panel de tu marca."
            >
              <CampoContrasena
                id="reg-pass"
                autoComplete="new-password"
                minLength={8}
                value={form.admin_contrasena}
                onChange={(e) => actualizar('admin_contrasena', e.target.value)}
                placeholder="Crea tu contraseña"
                required
              />
            </CampoFormulario>
            {error && <p className="landing__error" role="alert">{error}</p>}
            <button type="submit" className="landing__cta landing__cta--ancho" disabled={enviando}>
              {enviando ? 'Creando...' : 'Activar mis 8 días gratis'}
            </button>
            <p className="landing__nota">
              Sin tarjeta. Entras con este correo y esta contraseña.
              {' '}
              <Link to={RUTAS_PUBLICAS.condiciones}>Condiciones y acceso</Link>
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
