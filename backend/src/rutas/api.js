import { Router } from 'express';
import { estado } from '../controladores/estadoControlador.js';
import { obtenerPorSlug } from '../controladores/marcaControlador.js';
import {
  login,
  logout,
  me,
  rotarToken,
  recuperarContrasena,
  restablecerContrasena,
  obtenerPerfilAdmin,
  actualizarPerfilAdmin,
} from '../controladores/autenticacionControlador.js';
import { registrarMarcaPublica } from '../controladores/registroControlador.js';
import {
  crearPagoWompi,
  obtenerPlanMarca,
  webhookWompi,
} from '../controladores/suscripcionPagoControlador.js';
import {
  listarPublicos as listarServiciosPublicos,
  listarAdmin as listarServiciosAdmin,
  listarAdicionalesAdmin as listarServiciosAdicionalesAdmin,
  crearAdmin as crearServicioAdmin,
  actualizarAdmin as actualizarServicioAdmin,
  eliminarAdmin as eliminarServicioAdmin,
} from '../controladores/servicioControlador.js';
import {
  agregarFavoritoCliente,
  quitarFavoritoCliente,
} from '../controladores/clientePerfilControlador.js';
import {
  obtenerDisponibilidad,
  crearReserva,
  obtenerConfirmacion,
  consultarCitas,
  actualizarCelular,
  cancelarReservaPublica,
  confirmarAsistenciaPublica,
  solicitarReagendamiento,
} from '../controladores/reservaControlador.js';
import {
  listarCitas,
  obtenerAgenda,
  crearCitaAdmin,
  actualizarCitaAdmin,
  eliminarCitaAdmin,
  listarClientes,
  crearCliente,
  actualizarCliente,
  entregarPremioCliente,
  desactivarCliente,
} from '../controladores/adminCitaControlador.js';
import {
  listarPublicos as listarBlogPublicos,
  obtenerPublicoPorSlug as obtenerBlogPublico,
  listarAdmin as listarBlogAdmin,
  crearAdmin as crearBlogAdmin,
  actualizarAdmin as actualizarBlogAdmin,
  listarPlataforma as listarBlogPlataforma,
  crearPlataforma as crearBlogPlataforma,
  actualizarPlataforma as actualizarBlogPlataforma,
  eliminarPlataforma as eliminarBlogPlataforma,
} from '../controladores/blogControlador.js';
import {
  listarPublicos as listarGaleriaPublicos,
  listarAdmin as listarGaleriaAdmin,
  crearAdmin as crearGaleriaAdmin,
  actualizarAdmin as actualizarGaleriaAdmin,
  eliminarDisenoAdmin,
  listarVitrinaInicio,
  listarCatalogoPublicos as listarGaleriaCatalogoPublicos,
  listarCatalogoAdmin as listarGaleriaCatalogoAdmin,
  crearCatalogoAdmin as crearGaleriaCatalogoAdmin,
  actualizarCatalogoAdmin as actualizarGaleriaCatalogoAdmin,
  eliminarCatalogoAdmin as eliminarGaleriaCatalogoAdmin,
} from '../controladores/galeriaControlador.js';
import {
  listarEstilistasPublicos,
  listarPortafolioPublico,
  listarEstilistasAdmin,
  crearEstilistaAdmin,
  actualizarEstilistaAdmin,
} from '../controladores/estilistaControlador.js';
import {
  iniciarSesionGaleria,
  listarSeleccionesGaleria,
  agregarSeleccionGaleria,
  quitarSeleccionGaleria,
} from '../controladores/galeriaSeleccionControlador.js';
import {
  listarPublicos as listarCarruselPublicos,
  listarAdmin as listarCarruselAdmin,
  crearAdmin as crearCarruselAdmin,
  actualizarAdmin as actualizarCarruselAdmin,
} from '../controladores/carruselControlador.js';
import {
  obtenerAdmin as obtenerConfiguracionAdmin,
  resumenArranque,
  actualizarAdmin as actualizarConfiguracionAdmin,
  subirArchivo,
  obtenerPoliticaPrivacidad,
  aceptarPoliticaPrivacidad,
} from '../controladores/configuracionControlador.js';
import {
  obtenerResumen,
  listarNotificaciones,
  marcarLeida,
  marcarTodasLeidas,
  limpiarNotificaciones,
} from '../controladores/notificacionControlador.js';
import {
  obtenerClavePushAdmin,
  suscribirPushAdmin,
  desuscribirPushAdmin,
} from '../controladores/pushAdminControlador.js';
import {
  obtenerEstadoGoogle,
  iniciarAutorizacionGoogle,
  desconectarGoogle,
  probarGoogle,
  callbackGoogle,
} from '../controladores/googleCalendarControlador.js';
import {
  obtenerEstadoWhatsappMarca,
  probarWhatsappMarca,
} from '../controladores/whatsappControlador.js';
import {
  obtenerEstadoCorreoMarca,
  probarCorreoMarca,
} from '../controladores/correoMarcaControlador.js';
import { obtenerReporte } from '../controladores/reporteControlador.js';
import {
  listarCitasAtencion,
  cerrarServicioAtencion,
} from '../controladores/atencionControlador.js';
import {
  listarSolicitudesReagendamiento,
  aprobarSolicitudReagendamiento,
  rechazarSolicitudReagendamiento,
} from '../controladores/solicitudReagendamientoControlador.js';
import {
  listarMarcasPlataforma,
  obtenerMarcaPlataforma,
  obtenerResumenPlataforma,
  crearMarcaPlataforma,
  actualizarMarcaPlataforma,
  eliminarMarcaPlataforma,
  impersonarMarcaPlataforma,
  obtenerReportePlataforma,
  resetearContrasenaMarcaPlataforma,
  activarSuscripcionMarcaPlataforma,
  renovarSuscripcionMarcaPlataforma,
  otorgarDiasSuscripcionMarcaPlataforma,
  listarHistorialSuscripcionMarcaPlataforma,
  listarCopiasPlataforma,
  listarCopiasMarcaPlataforma,
  guardarCopiaMarcaPlataforma,
  subirCopiaMarcaPlataforma,
  descargarCopiaMarcaPlataforma,
  eliminarCopiaMarcaPlataforma,
  restaurarCopiaMarcaPlataforma,
  obtenerWompiPlataforma,
  guardarWompiPlataforma,
  obtenerPerfilPlataforma,
  actualizarPerfilPlataforma,
  obtenerCorreoPlataforma,
  guardarCorreoPlataforma,
  probarCorreoPlataforma,
} from '../controladores/plataformaControlador.js';
import {
  listarPublicidadInicio,
  listarPublicidadPublica,
  listarPublicacionesParaPublicidad,
  listarPublicidadPlataforma,
  crearPublicidadPlataforma,
  actualizarPublicidadPlataforma,
} from '../controladores/publicidadControlador.js';
import { autenticacionMiddleware } from '../middlewares/autenticacionMiddleware.js';
import { superadminMiddleware, soloMarcaAdminMiddleware, plataformaDisponibleMiddleware } from '../middlewares/plataformaMiddleware.js';
import { aislamientoMarcaMiddleware } from '../middlewares/aislamientoMarcaMiddleware.js';
import { subidaImagenMiddleware } from '../middlewares/subidaArchivos.js';
import { subidaComprobanteMiddleware } from '../middlewares/subidaComprobante.js';
import { subidaCopiaMarca } from '../middlewares/subidaCopiaMarca.js';
import {
  limitarLogin,
  limitarRegistro,
  limitarReservas,
  limitarConsultasReservas,
  limitarGeneral,
  limitarDisponibilidad,
  limitarRecuperacion,
  limitarRestablecimiento,
  limitarConcurrencia,
} from '../middlewares/limitarTasa.js';
import { cachearRespuestaPublica, invalidarCacheAlEscribir } from '../middlewares/cacheRespuestasPublicas.js';
import { parchearRouterAsync } from '../middlewares/manejoErrores.js';

const router = parchearRouterAsync(Router());

router.use(limitarConcurrencia());
router.get('/estado', estado);
router.use(limitarGeneral);

// Publicos
router.get('/marcas/slug/:slug', obtenerPorSlug);
router.get('/marcas/:marca_id/servicios', cachearRespuestaPublica(listarServiciosPublicos));
router.get('/marcas/:marca_id/estilistas', cachearRespuestaPublica(listarEstilistasPublicos));
router.get('/marcas/:marca_id/portafolio', cachearRespuestaPublica(listarPortafolioPublico));
router.get('/marcas/:marca_id/disponibilidad', limitarDisponibilidad, obtenerDisponibilidad);
router.get('/marcas/:marca_id/blog', cachearRespuestaPublica(listarBlogPublicos));
router.get('/publicidad/inicio', cachearRespuestaPublica(listarPublicidadInicio));
router.get('/publicidad/blog', cachearRespuestaPublica(listarPublicidadPublica, ['publicacion_id']));
router.get('/marcas/:marca_id/blog/slug/:slug', obtenerBlogPublico);
router.get('/marcas/:marca_id/galeria/inicio', cachearRespuestaPublica(listarVitrinaInicio));
router.get('/marcas/:marca_id/galeria', cachearRespuestaPublica(listarGaleriaPublicos, ['limite']));
router.get('/marcas/:marca_id/galeria/catalogo', cachearRespuestaPublica(listarGaleriaCatalogoPublicos, ['tipo']));
router.post('/marcas/:marca_id/galeria/sesion', limitarConsultasReservas, iniciarSesionGaleria);
router.get('/marcas/:marca_id/galeria/selecciones', limitarConsultasReservas, listarSeleccionesGaleria);
router.post('/marcas/:marca_id/galeria/selecciones', limitarConsultasReservas, agregarSeleccionGaleria);
router.delete('/marcas/:marca_id/galeria/selecciones', limitarConsultasReservas, quitarSeleccionGaleria);
router.get('/marcas/:marca_id/carrusel-inicio', cachearRespuestaPublica(listarCarruselPublicos));
router.post(
  '/marcas/:marca_id/subidas/comprobante',
  limitarReservas,
  subidaComprobanteMiddleware,
  subirArchivo
);
router.post('/reservas', limitarReservas, crearReserva);
router.post('/reservas/consultar', limitarConsultasReservas, consultarCitas);
router.post('/reservas/actualizar-celular', limitarConsultasReservas, actualizarCelular);
router.post('/reservas/favoritos', limitarConsultasReservas, agregarFavoritoCliente);
router.delete('/reservas/favoritos', limitarConsultasReservas, quitarFavoritoCliente);
router.get('/reservas/confirmacion/:codigo', obtenerConfirmacion);
router.post('/reservas/:codigo/confirmar', limitarConsultasReservas, confirmarAsistenciaPublica);
router.post('/reservas/:codigo/cancelar', limitarConsultasReservas, cancelarReservaPublica);
router.post('/reservas/:codigo/reagendar', limitarConsultasReservas, solicitarReagendamiento);

// OAuth callback (publico)
router.get('/integraciones/google/callback', callbackGoogle);

// Auth
router.post('/registro', limitarRegistro, registrarMarcaPublica);
router.post('/webhooks/wompi', webhookWompi);
router.post('/auth/login', limitarLogin, login);
router.post('/auth/recuperar-contrasena', limitarRecuperacion, recuperarContrasena);
router.post('/auth/restablecer-contrasena', limitarRestablecimiento, restablecerContrasena);
router.post('/auth/logout', autenticacionMiddleware, logout);
router.post('/auth/rotar', autenticacionMiddleware, rotarToken);
router.get('/auth/me', autenticacionMiddleware, me);

// Admin protegido (solo admin de marca)
router.use('/admin', autenticacionMiddleware, soloMarcaAdminMiddleware, aislamientoMarcaMiddleware, invalidarCacheAlEscribir);

router.get('/admin/suscripcion', obtenerPlanMarca);
router.post('/admin/suscripcion/wompi', crearPagoWompi);
router.get('/admin/agenda', obtenerAgenda);
router.get('/admin/atencion/citas', listarCitasAtencion);
router.post('/admin/atencion/citas/:id/cerrar', cerrarServicioAtencion);
router.get('/admin/citas', listarCitas);
router.post('/admin/citas', crearCitaAdmin);
router.put('/admin/citas/:id', actualizarCitaAdmin);
router.delete('/admin/citas/:id', eliminarCitaAdmin);
router.get('/admin/solicitudes-reagendamiento', listarSolicitudesReagendamiento);
router.put('/admin/solicitudes-reagendamiento/:id/aprobar', aprobarSolicitudReagendamiento);
router.put('/admin/solicitudes-reagendamiento/:id/rechazar', rechazarSolicitudReagendamiento);
router.get('/admin/clientes', listarClientes);
router.post('/admin/clientes', crearCliente);
router.put('/admin/clientes/:id', actualizarCliente);
router.post('/admin/clientes/:id/premio', entregarPremioCliente);
router.delete('/admin/clientes/:id', desactivarCliente);
router.get('/admin/servicios', listarServiciosAdmin);
router.get('/admin/estilistas', listarEstilistasAdmin);
router.post('/admin/estilistas', crearEstilistaAdmin);
router.put('/admin/estilistas/:id', actualizarEstilistaAdmin);
router.get('/admin/servicios/adicionales', listarServiciosAdicionalesAdmin);
router.post('/admin/servicios', crearServicioAdmin);
router.put('/admin/servicios/:id', actualizarServicioAdmin);
router.delete('/admin/servicios/:id', eliminarServicioAdmin);
router.get('/admin/blog', listarBlogAdmin);
router.post('/admin/blog', crearBlogAdmin);
router.put('/admin/blog/:id', actualizarBlogAdmin);
router.get('/admin/galeria', listarGaleriaAdmin);
router.post('/admin/galeria', crearGaleriaAdmin);
router.put('/admin/galeria/:id', actualizarGaleriaAdmin);
router.delete('/admin/galeria/:id', eliminarDisenoAdmin);
router.get('/admin/galeria/catalogo', listarGaleriaCatalogoAdmin);
router.post('/admin/galeria/catalogo', crearGaleriaCatalogoAdmin);
router.put('/admin/galeria/catalogo/:id', actualizarGaleriaCatalogoAdmin);
router.delete('/admin/galeria/catalogo/:id', eliminarGaleriaCatalogoAdmin);
router.get('/admin/carrusel-inicio', listarCarruselAdmin);
router.post('/admin/carrusel-inicio', crearCarruselAdmin);
router.put('/admin/carrusel-inicio/:id', actualizarCarruselAdmin);
router.get('/admin/perfil', obtenerPerfilAdmin);
router.put('/admin/perfil', actualizarPerfilAdmin);
router.get('/admin/configuracion-marca', obtenerConfiguracionAdmin);
router.get('/admin/puesta-en-marcha', resumenArranque);
router.put('/admin/configuracion-marca', actualizarConfiguracionAdmin);
router.get('/admin/politica-privacidad', obtenerPoliticaPrivacidad);
router.post('/admin/politica-privacidad', aceptarPoliticaPrivacidad);
router.get('/admin/notificaciones/resumen', obtenerResumen);
router.put('/admin/notificaciones/marcar-todas-leidas', marcarTodasLeidas);
router.delete('/admin/notificaciones', limpiarNotificaciones);
router.put('/admin/notificaciones/:id/leida', marcarLeida);
router.get('/admin/notificaciones', listarNotificaciones);
router.get('/admin/push/clave-publica', obtenerClavePushAdmin);
router.post('/admin/push/suscribir', suscribirPushAdmin);
router.delete('/admin/push/suscribir', desuscribirPushAdmin);
router.get('/admin/reportes', obtenerReporte);
router.get('/admin/integraciones/google', obtenerEstadoGoogle);
router.post('/admin/integraciones/google/autorizar', iniciarAutorizacionGoogle);
router.post('/admin/integraciones/google/probar', probarGoogle);
router.delete('/admin/integraciones/google', desconectarGoogle);
router.get('/admin/integraciones/whatsapp', obtenerEstadoWhatsappMarca);
router.post('/admin/integraciones/whatsapp/probar', probarWhatsappMarca);
router.get('/admin/integraciones/correo', obtenerEstadoCorreoMarca);
router.post('/admin/integraciones/correo/probar', probarCorreoMarca);
router.post('/admin/subidas/galeria', subidaImagenMiddleware('galeria'), subirArchivo);
router.post('/admin/subidas/blog', subidaImagenMiddleware('blog'), subirArchivo);
router.post('/admin/subidas/logos', subidaImagenMiddleware('logos'), subirArchivo);
router.post('/admin/subidas/carrusel', subidaImagenMiddleware('carrusel'), subirArchivo);
router.post('/admin/subidas/servicios', subidaImagenMiddleware('servicios'), subirArchivo);
router.post('/admin/subidas/equipo', subidaImagenMiddleware('equipo'), subirArchivo);

// Plataforma (superadmin) — deshabilitable en despliegues solo-marca
router.use('/plataforma', plataformaDisponibleMiddleware, autenticacionMiddleware, superadminMiddleware, invalidarCacheAlEscribir);
router.get('/plataforma/resumen', obtenerResumenPlataforma);
router.get('/plataforma/reportes', obtenerReportePlataforma);
router.get('/plataforma/marcas', listarMarcasPlataforma);
router.get('/plataforma/marcas/:id', obtenerMarcaPlataforma);
router.post('/plataforma/marcas', crearMarcaPlataforma);
router.put('/plataforma/marcas/:id', actualizarMarcaPlataforma);
router.delete('/plataforma/marcas/:id', eliminarMarcaPlataforma);
router.post('/plataforma/marcas/:id/impersonar', impersonarMarcaPlataforma);
router.put('/plataforma/marcas/:id/reset-contrasena', resetearContrasenaMarcaPlataforma);
router.post('/plataforma/marcas/:id/suscripcion/activar', activarSuscripcionMarcaPlataforma);
router.post('/plataforma/marcas/:id/suscripcion/renovar', renovarSuscripcionMarcaPlataforma);
router.post('/plataforma/marcas/:id/suscripcion/otorgar-dias', otorgarDiasSuscripcionMarcaPlataforma);
router.get('/plataforma/marcas/:id/suscripcion/historial', listarHistorialSuscripcionMarcaPlataforma);
router.get('/plataforma/marcas/:id/copias', listarCopiasMarcaPlataforma);
router.post('/plataforma/marcas/:id/copias', guardarCopiaMarcaPlataforma);
router.post('/plataforma/marcas/:id/copias/:archivo/restaurar', restaurarCopiaMarcaPlataforma);
router.get('/plataforma/copias', listarCopiasPlataforma);
router.post('/plataforma/copias', subidaCopiaMarca, subirCopiaMarcaPlataforma);
router.get('/plataforma/copias/:archivo', descargarCopiaMarcaPlataforma);
router.delete('/plataforma/copias/:archivo', eliminarCopiaMarcaPlataforma);
router.post('/plataforma/copias/:archivo/restaurar', restaurarCopiaMarcaPlataforma);
router.get('/plataforma/blog', listarBlogPlataforma);
router.post('/plataforma/blog', crearBlogPlataforma);
router.put('/plataforma/blog/:id', actualizarBlogPlataforma);
router.delete('/plataforma/blog/:id', eliminarBlogPlataforma);
router.post('/plataforma/subidas/blog', subidaImagenMiddleware('blog'), subirArchivo);
router.get('/plataforma/publicidad/publicaciones', listarPublicacionesParaPublicidad);
router.get('/plataforma/publicidad', listarPublicidadPlataforma);
router.post('/plataforma/publicidad', crearPublicidadPlataforma);
router.put('/plataforma/publicidad/:id', actualizarPublicidadPlataforma);
router.post('/plataforma/subidas/publicidad', subidaImagenMiddleware('publicidad'), subirArchivo);
router.get('/plataforma/wompi', obtenerWompiPlataforma);
router.put('/plataforma/wompi', guardarWompiPlataforma);
router.get('/plataforma/perfil', obtenerPerfilPlataforma);
router.put('/plataforma/perfil', actualizarPerfilPlataforma);
router.get('/plataforma/correo', obtenerCorreoPlataforma);
router.put('/plataforma/correo', guardarCorreoPlataforma);
router.post('/plataforma/correo/probar', probarCorreoPlataforma);

export default router;
