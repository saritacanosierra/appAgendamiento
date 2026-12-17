export type RolUsuario = 'superadmin' | 'admin' | 'staff';

export interface UsuarioSesion {
  id: number;
  marcaId: number | null;
  nombre: string;
  correo: string;
  rol: RolUsuario;
}

export interface AbonoConfig {
  requiereAbono: boolean;
  monto: number;
  entidad: string;
  numeroCuenta: string;
  titular: string;
}

export interface AbonoPublico {
  requiereAbono: boolean;
  monto?: number;
  entidad?: string;
  numeroCuenta?: string;
  titular?: string;
}

export interface RespuestaJson<T = unknown> {
  exito: boolean;
  mensaje: string;
  datos?: T;
  errores?: Record<string, string>;
}

/** Entrada tipica de reserva publica (body). */
export interface ReservaEntradaPublica {
  marca_id?: number;
  marcaId?: number;
  servicio_id?: number;
  servicioId?: number;
  fecha?: string;
  hora_inicio?: string;
  horaInicio?: string;
  nombre?: string;
  telefono?: string;
  correo?: string;
  estilista_id?: number;
  estilistaId?: number;
  abono_monto?: number;
  abonoMonto?: number;
  abono_entidad?: string;
  abonoEntidad?: string;
  abono_numero_cuenta?: string;
  abonoNumeroCuenta?: string;
  abono_titular?: string;
  abonoTitular?: string;
  comprobante_ruta?: string;
  comprobanteRuta?: string;
}

export interface ReservaErrorValidacion {
  error: string;
  errores?: Record<string, string>;
  codigoHttp?: number;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioSesion;
      marcaId?: number | null;
      marca?: unknown;
      token?: string;
      log?: { error: (...args: unknown[]) => void };
    }
  }
}

export {};
