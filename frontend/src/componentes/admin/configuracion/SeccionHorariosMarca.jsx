import { CampoFormulario } from '../../../compartido/componentes';
import { INDICATIVOS_PAIS, zonasDePais } from '../../../compartido/constantes';
import AcordeonSeccion from './AcordeonSeccion';

const DIAS = [
  { id: 'lunes', etiqueta: 'Lunes' },
  { id: 'martes', etiqueta: 'Martes' },
  { id: 'miercoles', etiqueta: 'Miércoles' },
  { id: 'jueves', etiqueta: 'Jueves' },
  { id: 'viernes', etiqueta: 'Viernes' },
  { id: 'sabado', etiqueta: 'Sábado' },
  { id: 'domingo', etiqueta: 'Domingo' },
];

export default function SeccionHorariosMarca({
  config,
  abierta,
  onAbrir,
  aplicarPais,
  actualizarCampo,
  toggleDia,
  actualizarHorario,
  actualizarBloqueo,
  quitarBloqueo,
  agregarBloqueo,
}) {
  const zonasAgenda = zonasDePais(config.whatsappApi?.codigoPais);

  return (
    <AcordeonSeccion
      id="horarios"
      titulo="5. Horarios"
      resumen="Días, apertura, cierre y descansos"
      abierta={abierta}
      onAbrir={onAbrir}
      className="configuracion-marca__acordeon--horarios"
    >
      <p className="configuracion-marca__hint configuracion-marca__hint--bloque">
        El país fija la hora de la agenda. Activa los días que atiendes y define apertura, cierre y descansos.
      </p>
      <CampoFormulario
        etiqueta="País"
        id="cfg-pais"
        ayuda={
          zonasAgenda.length === 1
            ? `La agenda usa la hora de ${zonasAgenda[0].etiqueta}. Es el mismo país del WhatsApp.`
            : 'Es el mismo país del WhatsApp. Si hay más de una zona, elige la de tu ciudad.'
        }
      >
        <select
          id="cfg-pais"
          value={config.whatsappApi?.codigoPais ?? ''}
          onChange={(e) => aplicarPais(e.target.value)}
        >
          <option value="">Elige el país</option>
          {INDICATIVOS_PAIS.map((pais) => (
            <option key={pais.codigo} value={pais.codigo}>
              {pais.nombre} +{pais.codigo}
            </option>
          ))}
        </select>
      </CampoFormulario>
      {zonasAgenda.length > 1 && (
        <CampoFormulario
          etiqueta="Zona horaria"
          id="cfg-zona"
          ayuda="Los horarios disponibles, las citas pasadas y los recordatorios usan esta hora."
        >
          <select
            id="cfg-zona"
            value={config.zonaHoraria ?? zonasAgenda[0].id}
            onChange={(e) => actualizarCampo('zonaHoraria', e.target.value)}
          >
            {zonasAgenda.map((zona) => (
              <option key={zona.id} value={zona.id}>
                {zona.etiqueta}
              </option>
            ))}
          </select>
        </CampoFormulario>
      )}

      <div className="configuracion-marca__horarios">
        {DIAS.map(({ id: dia, etiqueta }) => {
          const horario = config.horarios?.[dia];
          const activo = Boolean(horario);
          const bloqueos = horario?.bloqueos ?? [];

          return (
            <article
              key={dia}
              className={`configuracion-marca__horario-dia ${activo ? 'configuracion-marca__horario-dia--activo' : ''}`}
            >
              <div className="configuracion-marca__horario-cabecera">
                <label className="configuracion-marca__horario-toggle">
                  <input
                    type="checkbox"
                    checked={activo}
                    onChange={(e) => toggleDia(dia, e.target.checked)}
                  />
                  <span className="configuracion-marca__horario-switch" aria-hidden="true" />
                  <span className="configuracion-marca__horario-nombre">{etiqueta}</span>
                </label>

                {!activo ? (
                  <span className="configuracion-marca__horario-cerrado">Cerrado</span>
                ) : (
                  <div className="configuracion-marca__horario-rango">
                    <label className="configuracion-marca__hora-campo">
                      <span>Abre</span>
                      <input
                        type="time"
                        value={horario.apertura ?? '10:00'}
                        onChange={(e) => actualizarHorario(dia, 'apertura', e.target.value)}
                      />
                    </label>
                    <span className="configuracion-marca__hora-sep" aria-hidden="true">—</span>
                    <label className="configuracion-marca__hora-campo">
                      <span>Cierra</span>
                      <input
                        type="time"
                        value={horario.cierre ?? '19:00'}
                        onChange={(e) => actualizarHorario(dia, 'cierre', e.target.value)}
                      />
                    </label>
                  </div>
                )}
              </div>

              {activo && (
                <div className="configuracion-marca__descansos">
                  <div className="configuracion-marca__descansos-cabecera">
                    <span>Descansos</span>
                    {bloqueos.length === 0 && (
                      <span className="configuracion-marca__descansos-vacio">Sin pausas</span>
                    )}
                  </div>

                  {bloqueos.length > 0 && (
                    <ul className="configuracion-marca__descansos-lista">
                      {bloqueos.map((bloqueo, indice) => (
                        <li key={indice} className="configuracion-marca__descanso-item">
                          <div className="configuracion-marca__descanso-horas">
                            <input
                              type="time"
                              value={bloqueo.desde ?? '14:00'}
                              onChange={(e) => actualizarBloqueo(dia, indice, 'desde', e.target.value)}
                              aria-label={`Inicio descanso ${etiqueta}`}
                            />
                            <span aria-hidden="true">—</span>
                            <input
                              type="time"
                              value={bloqueo.hasta ?? '15:00'}
                              onChange={(e) => actualizarBloqueo(dia, indice, 'hasta', e.target.value)}
                              aria-label={`Fin descanso ${etiqueta}`}
                            />
                          </div>
                          <button
                            type="button"
                            className="configuracion-marca__descanso-quitar"
                            onClick={() => quitarBloqueo(dia, indice)}
                          >
                            Quitar
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    className="configuracion-marca__descanso-agregar"
                    onClick={() => agregarBloqueo(dia)}
                  >
                    + Agregar descanso
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </AcordeonSeccion>
  );
}
