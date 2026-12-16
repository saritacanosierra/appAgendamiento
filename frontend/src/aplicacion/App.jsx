import { BrowserRouter } from 'react-router-dom';
import { ProveedorAuth } from './proveedores/ProveedorAuth';
import { ProveedorAvisos } from './proveedores/ProveedorAvisos';
import { ProveedorVisorImagen } from './proveedores/ProveedorVisorImagen';
import LimiteError from '../compartido/componentes/limite_error/LimiteError';
import AvisoAlmacenamiento from '../componentes/publico/aviso_almacenamiento/AvisoAlmacenamiento';
import RutasApp from './rutas/RutasApp';

const basenameRouter = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

export default function App() {
  return (
    <BrowserRouter basename={basenameRouter}>
      <LimiteError>
        <ProveedorAuth>
          <ProveedorAvisos>
            <ProveedorVisorImagen>
              <RutasApp />
              <AvisoAlmacenamiento />
            </ProveedorVisorImagen>
          </ProveedorAvisos>
        </ProveedorAuth>
      </LimiteError>
    </BrowserRouter>
  );
}
