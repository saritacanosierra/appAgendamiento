import { useEffect, useMemo, useState, type ChangeEvent, type ComponentType, type ReactNode } from 'react';
import {
  BotonPrincipal as BotonPrincipalJs,
  CampoFormulario as CampoFormularioJs,
  InputTexto as InputTextoJs,
  MensajeError as MensajeErrorJs,
} from '../../../compartido/componentes';
import { ModalPortal as ModalPortalJs } from '../../../compartido/utilidades/modalPortal';
import { formatearPrecio as formatearPrecioJs } from '../../../compartido/utilidades/temaMarca';
import { formatearHoraLegible as formatearHoraLegibleJs } from '../../../modulos/reservas/utilidades/calendarioCliente';
import '../../../estilos/publico/modal_abono_reserva/modal_abono_reserva.css';

type PropsSueltos = Record<string, unknown> & { children?: ReactNode };
const BotonPrincipal = BotonPrincipalJs as unknown as ComponentType<PropsSueltos>;
const CampoFormulario = CampoFormularioJs as unknown as ComponentType<PropsSueltos>;
const InputTexto = InputTextoJs as unknown as ComponentType<PropsSueltos>;
const MensajeError = MensajeErrorJs as unknown as ComponentType<PropsSueltos>;
const ModalPortal = ModalPortalJs as unknown as ComponentType<PropsSueltos>;
const formatearPrecio = formatearPrecioJs as (valor?: number | null) => string;
const formatearHoraLegible = formatearHoraLegibleJs as (hora?: string | null) => string;

const TIPOS_PERMITIDOS = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const EXTENSIONES = /\.(jpe?g|png|webp|pdf)$/i;
const TAMANO_MAX = 5 * 1024 * 1024;

interface AbonoMarca {
  monto?: number;
  entidad?: string;
  numeroCuenta?: string;
  titular?: string;
}

interface ModalAbonoReservaProps {
  abierto: boolean;
  marca?: { abono?: AbonoMarca } | null;
  servicio?: { nombre?: string } | null;
  fecha?: string | null;
  hora?: string | null;
  estilista?: { nombre?: string } | null;
  nombre: string;
  telefono: string;
  correo: string;
  enviando?: boolean;
  error?: string | null;
  onCambiarNombre: (valor: string) => void;
  onCambiarTelefono: (valor: string) => void;
  onCambiarCorreo: (valor: string) => void;
  onCancelar: () => void;
  onConfirmar: (archivo: File) => void;
}

function archivoEsValido(archivo: File | null): string | null {
  if (!archivo) return 'Adjunta el comprobante de transferencia.';
  const tipoOk = TIPOS_PERMITIDOS.has(archivo.type) || EXTENSIONES.test(archivo.name || '');
  if (!tipoOk) return 'Formato no valido. Usa JPG, PNG, WEBP o PDF.';
  if (archivo.size > TAMANO_MAX) return 'El archivo supera el maximo de 5 MB.';
  return null;
}

export default function ModalAbonoReserva({
  abierto,
  marca,
  servicio,
  fecha,
  hora,
  estilista,
  nombre,
  telefono,
  correo,
  enviando,
  error,
  onCambiarNombre,
  onCambiarTelefono,
  onCambiarCorreo,
  onCancelar,
  onConfirmar,
}: ModalAbonoReservaProps) {
  const abono = marca?.abono ?? {};
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [editandoDatos, setEditandoDatos] = useState(false);

  const datosCompletos = Boolean(
    String(nombre || '').trim()
    && String(telefono || '').trim()
    && String(correo || '').trim()
  );

  useEffect(() => {
    if (!abierto) {
      setArchivo(null);
      setVistaPrevia((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setErrorArchivo(null);
      setCopiado(false);
      setEditandoDatos(false);
      return;
    }

    setEditandoDatos(!(
      String(nombre || '').trim()
      && String(telefono || '').trim()
      && String(correo || '').trim()
    ));
  }, [abierto]);

  useEffect(() => () => {
    if (vistaPrevia) URL.revokeObjectURL(vistaPrevia);
  }, [vistaPrevia]);

  const listo = useMemo(() => {
    const datosOk = Boolean(
      String(nombre || '').trim()
      && String(telefono || '').trim()
      && String(correo || '').trim()
      && archivo
      && !errorArchivo
    );
    return datosOk && !enviando;
  }, [nombre, telefono, correo, archivo, errorArchivo, enviando]);

  function elegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const elegido = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (vistaPrevia) URL.revokeObjectURL(vistaPrevia);

    if (!elegido) {
      setArchivo(null);
      setVistaPrevia(null);
      setErrorArchivo(null);
      return;
    }

    const errorValidacion = archivoEsValido(elegido);
    if (errorValidacion) {
      setArchivo(null);
      setVistaPrevia(null);
      setErrorArchivo(errorValidacion);
      return;
    }

    setErrorArchivo(null);
    setArchivo(elegido);
    if (elegido.type.startsWith('image/')) {
      setVistaPrevia(URL.createObjectURL(elegido));
    } else {
      setVistaPrevia(null);
    }
  }

  async function copiarCuenta() {
    const texto = String(abono.numeroCuenta || '');
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  function enviar() {
    if (!listo || !archivo) return;
    onConfirmar(archivo);
  }

  if (!abierto) return null;

  const metaCita = [
    fecha,
    formatearHoraLegible(hora),
    estilista?.nombre,
  ].filter(Boolean).join(' · ');

  const metaPago = [abono.entidad, abono.titular].filter(Boolean).join(' · ');

  return (
    <ModalPortal abierto={abierto}>
      <div className="modal-abono" role="dialog" aria-modal="true" aria-labelledby="modal-abono-titulo">
        <button
          type="button"
          className="modal-abono__fondo"
          onClick={onCancelar}
          aria-label="Cerrar"
          disabled={enviando}
        />
        <div className="modal-abono__panel">
          <header className="modal-abono__cabecera">
            <div className="modal-abono__cabecera-textos">
              <h2 id="modal-abono-titulo">Abono para reservar</h2>
              <p>Transfiere el abono y adjunta el comprobante.</p>
            </div>
            <button
              type="button"
              className="modal-abono__cerrar"
              onClick={onCancelar}
              aria-label="Cerrar"
              disabled={enviando}
            >
              ×
            </button>
          </header>

          <div className="modal-abono__cuerpo">
            <section className="modal-abono__cita">
              <div className="modal-abono__cita-textos">
                <strong>{servicio?.nombre || 'Servicio'}</strong>
                {metaCita && <span>{metaCita}</span>}
              </div>
              <p className="modal-abono__monto">
                <span>Abono</span>
                <strong>{formatearPrecio(abono.monto)}</strong>
              </p>
            </section>

            <section className="modal-abono__bloque">
              <h3>Datos de pago</h3>
              <div className="modal-abono__pago">
                {metaPago && <p className="modal-abono__pago-meta">{metaPago}</p>}
                <div className="modal-abono__cuenta-caja">
                  <div className="modal-abono__cuenta-datos">
                    <span>Cuenta / celular</span>
                    <strong>{abono.numeroCuenta || '—'}</strong>
                  </div>
                  {abono.numeroCuenta && (
                    <button type="button" className="modal-abono__copiar" onClick={copiarCuenta}>
                      {copiado ? 'Copiado' : 'Copiar'}
                    </button>
                  )}
                </div>
              </div>
            </section>

            <section className="modal-abono__bloque">
              <div className="modal-abono__bloque-cabecera">
                <h3>Tus datos</h3>
                {datosCompletos && (
                  <button
                    type="button"
                    className="modal-abono__editar"
                    onClick={() => setEditandoDatos((v) => !v)}
                  >
                    {editandoDatos ? 'Listo' : 'Editar'}
                  </button>
                )}
              </div>
              {!editandoDatos && datosCompletos ? (
                <div className="modal-abono__datos-resumen">
                  <strong>{nombre}</strong>
                  <span>{telefono} · {correo}</span>
                </div>
              ) : (
                <div className="modal-abono__form">
                  <CampoFormulario etiqueta="Nombre completo" id="abono-nombre" requerido>
                    <InputTexto
                      id="abono-nombre"
                      capitalizar="palabras"
                      value={nombre}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => onCambiarNombre(e.target.value)}
                      autoComplete="name"
                      required
                      maxLength={120}
                    />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Celular / WhatsApp" id="abono-telefono" requerido>
                    <input
                      id="abono-telefono"
                      type="tel"
                      inputMode="tel"
                      value={telefono}
                      onChange={(e) => onCambiarTelefono(e.target.value)}
                      autoComplete="tel"
                      required
                    />
                  </CampoFormulario>
                  <CampoFormulario etiqueta="Correo" id="abono-correo" requerido>
                    <InputTexto
                      id="abono-correo"
                      type="email"
                      value={correo}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => onCambiarCorreo(e.target.value)}
                      autoComplete="email"
                      required
                      maxLength={180}
                    />
                  </CampoFormulario>
                </div>
              )}
            </section>

            <section className="modal-abono__bloque">
              <h3>Comprobante</h3>
              <label className="modal-abono__archivo">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                  onChange={elegirArchivo}
                  disabled={enviando}
                />
                <span className="modal-abono__archivo-titulo">
                  {archivo ? archivo.name : 'Elegir archivo'}
                </span>
                <span className="modal-abono__archivo-ayuda">
                  JPG, PNG, WEBP o PDF · max. 5 MB
                </span>
              </label>
              {errorArchivo && <p className="modal-abono__error-campo">{errorArchivo}</p>}
              {vistaPrevia && (
                <img
                  className="modal-abono__preview"
                  src={vistaPrevia}
                  alt="Vista previa del comprobante"
                />
              )}
              {archivo && !vistaPrevia && (
                <p className="modal-abono__pdf">{archivo.name}</p>
              )}
            </section>

            {error && <MensajeError mensaje={error} />}
          </div>

          <footer className="modal-abono__acciones">
            <BotonPrincipal
              onClick={enviar}
              anchoCompleto
              deshabilitado={!listo}
            >
              {enviando ? 'Enviando...' : 'Finalizar reserva'}
            </BotonPrincipal>
            <button
              type="button"
              className="modal-abono__cancelar"
              onClick={onCancelar}
              disabled={enviando}
            >
              Cancelar
            </button>
          </footer>
        </div>
      </div>
    </ModalPortal>
  );
}
