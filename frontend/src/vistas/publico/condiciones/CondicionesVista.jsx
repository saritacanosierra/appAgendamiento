import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../aplicacion/proveedores/ProveedorAuth';
import { RUTAS_ADMIN, RUTAS_PLATAFORMA } from '../../../compartido/constantes';
import '../../../estilos/publico/condiciones/condiciones.css';

const WHATSAPP_SOPORTE = '573025374202';

function destinoVolver(valor) {
  if (!valor || !valor.startsWith('/') || valor.startsWith('//')) return null;
  const ruta = valor.split('?')[0];
  if (ruta.startsWith('/m/') || ruta.startsWith('/admin/') || ruta.startsWith('/plataforma/')) return valor;
  return null;
}

export default function CondicionesVista() {
  const [params] = useSearchParams();
  const { autenticadoMarca, autenticadoPlataforma, sesionMarca, sesionPlataforma } = useAuth();
  const pedido = destinoVolver(params.get('volver'));
  const cargando = sesionMarca.cargando || sesionPlataforma.cargando;
  const volver = pedido
    || (autenticadoMarca ? RUTAS_ADMIN.panel : null)
    || (autenticadoPlataforma ? RUTAS_PLATAFORMA.panel : null)
    || (cargando ? null : '/');
  const textoVolver = volver === '/' ? 'Volver al inicio' : 'Volver al panel';

  return (
    <article className="condiciones">
      <div className="condiciones__ancho">
        {volver && (
          <Link className="condiciones__volver" to={volver}>{textoVolver}</Link>
        )}
        <p className="condiciones__etiqueta">Condiciones</p>
        <h1>Condiciones y acceso</h1>
        <p className="condiciones__bajada">
          Aquí está cómo funciona la agenda, qué puede hacer cada persona y cómo se guarda la información de cada empresa.
        </p>

        <section>
          <h2>Tres entradas, separadas</h2>
          <p>Hay tres puertas. No comparten sesión ni ven los mismos datos.</p>
          <ul>
            <li>La clienta entra por el enlace de una tienda, <strong>/m/nombre</strong>. No crea cuenta ni usa contraseña.</li>
            <li>El propietario de la marca entra por <strong>/admin</strong> con el correo y la contraseña de su perfil. Solo ve su marca.</li>
            <li>Quien administra la plataforma entra por <strong>/plataforma</strong>. Ve las empresas de una en una.</li>
          </ul>
        </section>

        <section>
          <h2>Qué puede hacer la clienta</h2>
          <ul>
            <li>Ver esa tienda, sus servicios, su equipo, su galería y su blog.</li>
            <li>Pedir una cita, consultarla, cancelarla o pedir otro horario con el WhatsApp de esa tienda.</li>
            <li>El mismo celular en dos tiendas son dos fichas distintas. Una no muestra las citas de la otra.</li>
            <li>El código de una cita solo abre la tienda que está en el enlace. El código de otra tienda no aparece.</li>
          </ul>
        </section>

        <section>
          <h2>Qué puede hacer el propietario de la marca</h2>
          <ul>
            <li>Gestionar la agenda, las clientas, los servicios, la galería, el blog, el equipo y los datos de su marca.</li>
            <li>No ve las clientas, las citas ni las fotos de otra empresa.</li>
            <li>Entra con el correo y la contraseña del registro. Si la cuenta es anterior y solo tenía WhatsApp, también puede entrar con ese número.</li>
            <li>Para recuperar la contraseña necesita el correo de la cuenta y el WhatsApp de la marca.</li>
            <li>Los primeros 8 días son gratis, una sola vez por cuenta. Después el periodo se paga con Wompi.</li>
          </ul>
        </section>

        <section>
          <h2>Qué puede hacer la plataforma</h2>
          <ul>
            <li>Crear, revisar y, si hace falta, eliminar una empresa.</li>
            <li>Entrar al panel de una empresa sin mezclar esa sesión con la de plataforma.</li>
            <li>Guardar y restaurar la copia de una empresa. Esa acción no escribe en las demás.</li>
            <li>Borrar la copia de una empresa que ya no está. Esa copia no vuelve.</li>
            <li>Configurar la cuenta de Wompi con la que se cobran las suscripciones de todas las marcas.</li>
          </ul>
        </section>

        <section>
          <h2>Cómo se guarda la información</h2>
          <p>
            Una cita, una clienta o un cambio quedan guardados en el momento. Además, una vez por semana se guarda sola una copia de cada empresa, separada de las otras. También se puede guardar una copia a mano desde la plataforma.
          </p>
          <p>
            De cada empresa se conservan las últimas 8 copias automáticas y las últimas 8 copias hechas a mano. La copia incluye los datos de esa empresa. Las fotos siguen en su archivo; la copia guarda la dirección, no el archivo.
          </p>
        </section>

        <section>
          <h2>Qué pasa al restaurar</h2>
          <p>
            Restaurar devuelve solo esa empresa a la fecha de la copia. Las demás quedan como están. Las citas de esa empresa hechas después de la copia se reemplazan por las de la copia.
          </p>
          <p>
            Si algo se borró y todavía no existía una copia, no hay de dónde recuperarlo. La copia de la semana siguiente no reconstruye lo que ya no estaba.
          </p>
        </section>

        <section>
          <h2>Responsabilidad</h2>
          <p>
            Al usar la agenda, crear la cuenta o pagar el plan, el propietario de la marca acepta que la aplicación y quien la administra quedan liberados de toda responsabilidad por cualquier problema del uso, del cobro, de los avisos o de la información.
          </p>
          <p>Esa liberación incluye, entre otros casos:</p>
          <ul>
            <li>Pérdida, alteración, filtración o imposibilidad de recuperar citas, clientas, fotos o copias.</li>
            <li>Que no exista una copia, que la copia no alcance, o que el propietario o su equipo borre un dato.</li>
            <li>Fallas del equipo, de la red, del correo, de WhatsApp, de Wompi o de otro proveedor.</li>
            <li>Que un pago no se refleje al momento, se rechace, se demore o no abra la agenda.</li>
            <li>Que la agenda se pause por falta de pago, que una clienta no reserve, no llegue o no reciba el aviso.</li>
            <li>El cupo de 500 fotos y cualquier acuerdo de almacenamiento extra.</li>
            <li>Cualquier daño directo o indirecto, incluido el lucro cesante.</li>
          </ul>
          <p>
            La aplicación no es parte del servicio que la marca presta a sus clientas. Lo que se cobra en el salón, las quejas de las clientas y las normas del negocio son de la marca.
          </p>
          <p>
            La copia semanal es una ayuda, no una garantía ni un seguro. Lo que el propietario no puede perder debe guardarlo también por su cuenta.
          </p>
        </section>

        <section className="condiciones__banda">
          <h2>Precio y fotos</h2>
          <p className="condiciones__precio">$25.000 al mes</p>
          <p>
            Incluye hasta 500 fotos de esa marca: galería, servicios y lo demás que suba al panel. Ese cupo es el que cubre el precio. No hay comisión por cita.
          </p>
          <p>
            Si la marca necesita más de 500 fotos, el almacenamiento extra se cobra aparte. Se acuerda por el WhatsApp de ayuda. Las fotos que ya están no se borran por llegar al cupo.
          </p>
        </section>

        <section>
          <h2>Cobro con Wompi</h2>
          <p>
            Wompi es la pasarela con la que la marca paga el plan. El cobro lo abre el propietario desde su panel. Las clientas no pagan la app: ellas solo reservan.
          </p>
          <ul className="condiciones__planes">
            <li>Mensual: $25.000</li>
            <li>Trimestral: $90.000</li>
            <li>Semestral: $180.000</li>
            <li>Anual: $360.000</li>
          </ul>
        </section>

        <section>
          <h2>Si no renueva</h2>
          <p>
            Cuando se acaba la prueba o el periodo pago, la agenda pública de esa tienda se pausa. Las clientas no pueden pedir cita hasta que haya un pago nuevo.
          </p>
          <ul>
            <li>El propietario sigue entrando al panel para pagar con Wompi.</li>
            <li>Las citas, las clientas y las fotos no se borran por falta de pago.</li>
            <li>Al pagar, la agenda vuelve a recibir reservas.</li>
          </ul>
        </section>

        <section>
          <h2>Ayuda</h2>
          <p>
            Hay un solo WhatsApp de ayuda, el de quien administra la plataforma. Sirve para el cobro, el acceso y las fotos. No es el WhatsApp de cada tienda: por ese escriben las clientas de esa marca.
          </p>
          <p>
            <a
              className="condiciones__ayuda"
              href={`https://wa.me/${WHATSAPP_SOPORTE}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribir por WhatsApp
            </a>
          </p>
        </section>

        <section className="condiciones__faq">
          <h2>Preguntas frecuentes</h2>
          <div>
            <details>
              <summary>¿Cuánto cuesta?</summary>
              <p>$25.000 al mes, con hasta 500 fotos y sin comisión por cita. También se puede pagar por trimestre, semestre o año.</p>
            </details>
            <details>
              <summary>¿Qué pasa si no pago?</summary>
              <p>Se pausan las reservas nuevas. Los datos siguen guardados. El propietario entra al panel y paga con Wompi.</p>
            </details>
            <details>
              <summary>¿Las clientas pagan la app?</summary>
              <p>No. El plan lo paga la marca.</p>
            </details>
            <details>
              <summary>¿A quién escribo si algo falla?</summary>
              <p>Por el enlace de WhatsApp de esta página.</p>
            </details>
          </div>
        </section>
      </div>
    </article>
  );
}
