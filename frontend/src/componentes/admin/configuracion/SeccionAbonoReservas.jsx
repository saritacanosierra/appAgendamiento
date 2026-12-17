import { CampoFormulario, InputTexto } from '../../../compartido/componentes';
import AcordeonSeccion from './AcordeonSeccion';

export default function SeccionAbonoReservas({
  config,
  abierta,
  onAbrir,
  actualizarAbono,
}) {
  const abono = config.abono ?? {};
  const activo = Boolean(abono.requiereAbono);

  return (
    <AcordeonSeccion
      id="abono-reservas"
      titulo="7. Reservas y abono"
      resumen={activo ? 'Abono obligatorio activo' : 'Sin abono previo'}
      abierta={abierta}
      onAbrir={onAbrir}
    >
      <p className="configuracion-marca__hint">
        Si lo activas, la clienta debe transferir el abono y subir el comprobante para separar la cita.
        La reserva queda pendiente hasta que valides el pago en la agenda.
      </p>

      <label className="configuracion-marca__horario-toggle configuracion-marca__abono-toggle">
        <input
          type="checkbox"
          checked={activo}
          onChange={(e) => {
            const encendido = e.target.checked;
            const sinMonto = abono.monto === '' || abono.monto == null;
            actualizarAbono({
              requiereAbono: encendido,
              ...(encendido && sinMonto ? { monto: 10000 } : {}),
            });
          }}
        />
        <span className="configuracion-marca__horario-switch" aria-hidden="true" />
        <span className="configuracion-marca__horario-nombre">
          Exigir abono para reservar
        </span>
      </label>

      {activo && (
        <div className="configuracion-marca__abono-campos">
          <CampoFormulario
            etiqueta="Valor del abono"
            id="cfg-abono-monto"
            ayuda="Tu defines el monto. $10.000 es solo un ejemplo inicial; cambialo al valor que quieras."
          >
            <input
              id="cfg-abono-monto"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={abono.monto ?? ''}
              onChange={(e) => actualizarAbono('monto', e.target.value)}
              placeholder="Ej. 10000"
            />
          </CampoFormulario>

          <CampoFormulario
            etiqueta="Entidad o plataforma"
            id="cfg-abono-entidad"
            ayuda="Ej. Nequi, Daviplata, Bancolombia."
          >
            <InputTexto
              id="cfg-abono-entidad"
              value={abono.entidad ?? ''}
              onChange={(e) => actualizarAbono('entidad', e.target.value)}
              placeholder="Nequi"
              maxLength={80}
            />
          </CampoFormulario>

          <CampoFormulario
            etiqueta="Numero de cuenta o celular"
            id="cfg-abono-cuenta"
          >
            <InputTexto
              id="cfg-abono-cuenta"
              value={abono.numeroCuenta ?? ''}
              onChange={(e) => actualizarAbono('numeroCuenta', e.target.value)}
              placeholder="3001234567"
              maxLength={80}
            />
          </CampoFormulario>

          <CampoFormulario etiqueta="Titular de la cuenta" id="cfg-abono-titular">
            <InputTexto
              id="cfg-abono-titular"
              capitalizar="palabras"
              value={abono.titular ?? ''}
              onChange={(e) => actualizarAbono('titular', e.target.value)}
              placeholder="Nombre del titular"
              maxLength={120}
            />
          </CampoFormulario>
        </div>
      )}
    </AcordeonSeccion>
  );
}
