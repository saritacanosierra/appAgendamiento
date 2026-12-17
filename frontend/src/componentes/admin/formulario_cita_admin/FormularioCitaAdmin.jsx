import { useEffect, useState } from 'react';
import {
  BotonPrincipal,
  CampoFormulario,
  InputTexto,
  MensajeError,
  SelectorFecha,
  SelectorHora,
} from '../../../compartido/componentes';
import { useAuth } from '../../../aplicacion/proveedores/ProveedorAuth';
import { listarClientes } from '../../../modulos/clientes/servicios/clientesServicio';
import { obtenerServiciosAdmin } from '../../../modulos/reservas/servicios/serviciosServicio';
import { listarEstilistasAdmin } from '../../../modulos/reservas/servicios/estilistasServicio';
import { obtenerDisponibilidad } from '../../../modulos/reservas/servicios/reservasServicio';
import { crearCita } from '../../../modulos/agenda/servicios/agendaServicio';
import { formatearFechaLegible } from '../../../modulos/reservas/utilidades/calendarioCliente';
import '../../../estilos/componentes/formulario_cita_admin/formulario_cita_admin.css';

export default function FormularioCitaAdmin({ fechaInicial, onCreada, onCancelar, zona }) {
  const { marca } = useAuth();
  const marcaId = marca?.id;
  const [servicios, setServicios] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [estilistas, setEstilistas] = useState([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  const [servicioId, setServicioId] = useState('');
  const [estilistaId, setEstilistaId] = useState('');
  const [modoCliente, setModoCliente] = useState('existente');
  const [clienteId, setClienteId] = useState('');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [fecha, setFecha] = useState(fechaInicial);
  const [horaInicio, setHoraInicio] = useState('');
  const [horarios, setHorarios] = useState([]);
  const [mensajeHorarios, setMensajeHorarios] = useState('');
  const [cargandoHorarios, setCargandoHorarios] = useState(false);
  const [notasInternas, setNotasInternas] = useState('');

  const requiereEstilista = estilistas.length > 0;
  const servicioElegido = servicios.find((s) => String(s.id) === String(servicioId));
  const clienteElegido = clientes.find((c) => String(c.id) === String(clienteId));

  useEffect(() => {
    setFecha(fechaInicial);
    setHoraInicio('');
  }, [fechaInicial]);

  useEffect(() => {
    async function cargar() {
      setCargandoDatos(true);
      try {
        const [sv, cl, equipo] = await Promise.all([
          obtenerServiciosAdmin('marca'),
          listarClientes(''),
          listarEstilistasAdmin().catch(() => []),
        ]);
        const activos = (Array.isArray(sv) ? sv : []).filter((s) => s.activo && s.tipo !== 'adicional');
        setServicios(activos);
        setClientes(Array.isArray(cl) ? cl : []);
        setEstilistas((Array.isArray(equipo) ? equipo : []).filter((item) => item.activo));
      } catch (err) {
        setError(err.message);
      } finally {
        setCargandoDatos(false);
      }
    }
    cargar();
  }, []);

  useEffect(() => {
    if (estilistas.length === 1 && !estilistaId) {
      setEstilistaId(String(estilistas[0].id));
    }
  }, [estilistas, estilistaId]);

  useEffect(() => {
    if (!marcaId || !servicioId || !fecha || (requiereEstilista && !estilistaId)) {
      setHorarios([]);
      setHoraInicio('');
      setMensajeHorarios('');
      return undefined;
    }

    let vigente = true;
    setCargandoHorarios(true);
    setMensajeHorarios('');
    obtenerDisponibilidad(marcaId, servicioId, fecha, estilistaId || null)
      .then((datos) => {
        if (!vigente) return;
        const lista = datos.horarios ?? [];
        setHorarios(lista);
        setMensajeHorarios(datos.mensaje ?? '');
        setHoraInicio((previa) => (previa && lista.includes(previa) ? previa : ''));
      })
      .catch((err) => {
        if (!vigente) return;
        setHorarios([]);
        setHoraInicio('');
        setMensajeHorarios(err.message || 'No se pudieron cargar los horarios.');
      })
      .finally(() => {
        if (vigente) setCargandoHorarios(false);
      });

    return () => {
      vigente = false;
    };
  }, [marcaId, servicioId, fecha, estilistaId, requiereEstilista]);

  async function manejarEnviar(e) {
    e.preventDefault();
    if (!horaInicio) {
      setError('Elige un horario libre de la lista.');
      return;
    }
    if (requiereEstilista && !estilistaId) {
      setError('Elige con quien sera la cita.');
      return;
    }

    setEnviando(true);
    setError(null);

    const payload = {
      servicio_id: Number(servicioId),
      fecha,
      hora_inicio: horaInicio,
      estado: 'confirmada',
      notas_internas: notasInternas.trim() || null,
    };

    if (estilistaId) payload.estilista_id = Number(estilistaId);

    const correoLimpio = correo.trim().toLowerCase();
    if (!correoLimpio && (modoCliente === 'nuevo' || !clienteElegido?.correo)) {
      setError('Escribe el correo de la clienta para enviarle la confirmacion.');
      setEnviando(false);
      return;
    }

    if (correoLimpio) payload.correo = correoLimpio;

    if (modoCliente === 'existente') {
      payload.cliente_id = Number(clienteId);
    } else {
      payload.nombre = nombre.trim();
      payload.telefono = telefono.trim();
    }

    try {
      await crearCita(payload);
      onCreada?.(fecha);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (cargandoDatos) {
    return <p className="formulario-cita-admin__cargando">Cargando datos...</p>;
  }

  const listoParaHorarios = Boolean(servicioId && fecha && (!requiereEstilista || estilistaId));

  return (
    <form className="formulario-cita-admin" onSubmit={manejarEnviar}>
      <h2>Nueva cita</h2>
      <p className="formulario-cita-admin__ayuda">
        Elige el servicio y el dia. Solo aparecen las horas libres, igual que en la reserva de la clienta.
      </p>

      {error && <MensajeError mensaje={error} />}

      <CampoFormulario etiqueta="Servicio" id="cita-servicio" requerido>
        <select
          id="cita-servicio"
          value={servicioId}
          onChange={(e) => setServicioId(e.target.value)}
          required
        >
          <option value="">Selecciona un servicio</option>
          {servicios.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre} ({s.duracionMinutos} min)
            </option>
          ))}
        </select>
      </CampoFormulario>

      {requiereEstilista && (
        <CampoFormulario etiqueta="Profesional" id="cita-estilista" requerido>
          <select
            id="cita-estilista"
            value={estilistaId}
            onChange={(e) => setEstilistaId(e.target.value)}
            required
          >
            <option value="">Selecciona una profesional</option>
            {estilistas.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </select>
        </CampoFormulario>
      )}

      <fieldset className="formulario-cita-admin__cliente">
        <legend>Cliente</legend>
        <div className="formulario-cita-admin__modo-cliente">
          <label>
            <input
              type="radio"
              name="modo-cliente"
              checked={modoCliente === 'existente'}
              onChange={() => {
                setModoCliente('existente');
                setCorreo('');
              }}
            />
            Cliente registrado
          </label>
          <label>
            <input
              type="radio"
              name="modo-cliente"
              checked={modoCliente === 'nuevo'}
              onChange={() => {
                setModoCliente('nuevo');
                setCorreo('');
              }}
            />
            Cliente nuevo
          </label>
        </div>

        {modoCliente === 'existente' ? (
          <>
            <CampoFormulario etiqueta="Cliente" id="cita-cliente" requerido>
              <select
                id="cita-cliente"
                value={clienteId}
                onChange={(e) => {
                  const id = e.target.value;
                  setClienteId(id);
                  const cliente = clientes.find((c) => String(c.id) === String(id));
                  setCorreo(cliente?.correo ?? '');
                }}
                required
              >
                <option value="">Selecciona un cliente</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} — {c.telefono}
                  </option>
                ))}
              </select>
            </CampoFormulario>
            <CampoFormulario
              etiqueta="Correo"
              id="cita-correo-existente"
              requerido={!clienteElegido?.correo}
            >
              <input
                id="cita-correo-existente"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tu@correo.com"
                required={!clienteElegido?.correo}
              />
            </CampoFormulario>
          </>
        ) : (
          <>
            <CampoFormulario etiqueta="Nombre" id="cita-nombre" requerido>
              <InputTexto
                id="cita-nombre"
                capitalizar="palabras"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Telefono" id="cita-tel" requerido>
              <input
                id="cita-tel"
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                required
              />
            </CampoFormulario>
            <CampoFormulario etiqueta="Correo" id="cita-correo" requerido>
              <input
                id="cita-correo"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tu@correo.com"
                required
              />
            </CampoFormulario>
          </>
        )}
      </fieldset>

      <div className="formulario-cita-admin__calendario">
        <SelectorFecha valor={fecha} onChange={setFecha} etiqueta="Fecha" zona={zona} />
      </div>

      <div className="formulario-cita-admin__horarios">
        {!servicioId && (
          <p className="formulario-cita-admin__hint">Elige un servicio para ver las horas libres.</p>
        )}
        {servicioId && requiereEstilista && !estilistaId && (
          <p className="formulario-cita-admin__hint">Elige una profesional para ver las horas libres.</p>
        )}
        {listoParaHorarios && cargandoHorarios && (
          <p className="formulario-cita-admin__hint">Buscando horarios...</p>
        )}
        {listoParaHorarios && !cargandoHorarios && horarios.length === 0 && (
          <p className="formulario-cita-admin__hint">
            {mensajeHorarios
              || `No hay horarios disponibles para ${formatearFechaLegible(fecha)}. Elige otro dia.`}
          </p>
        )}
        {listoParaHorarios && !cargandoHorarios && horarios.length > 0 && (
          <SelectorHora
            valor={horaInicio}
            onChange={setHoraInicio}
            opciones={horarios}
            etiqueta={
              servicioElegido
                ? `Horarios libres · ${servicioElegido.nombre}`
                : 'Horarios disponibles'
            }
          />
        )}
      </div>

      <CampoFormulario etiqueta="Notas internas" id="cita-notas">
        <textarea
          id="cita-notas"
          value={notasInternas}
          onChange={(e) => setNotasInternas(e.target.value)}
        />
      </CampoFormulario>

      <div className="formulario-cita-admin__acciones">
        <BotonPrincipal variante="texto" tipo="button" onClick={onCancelar}>
          Cancelar
        </BotonPrincipal>
        <BotonPrincipal
          tipo="submit"
          deshabilitado={enviando || servicios.length === 0 || !horaInicio}
        >
          {enviando ? 'Guardando...' : 'Crear cita'}
        </BotonPrincipal>
      </div>
    </form>
  );
}
