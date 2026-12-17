# Módulos de correo (separación estricta)

Dos buzones. Las credenciales de recuperación y el SMTP de marca no se mezclan al enviar.

| Módulo | Quién | Para qué | Credenciales | Servicio |
|--------|-------|----------|--------------|----------|
| **1. Auth sistema** | Superadmin y dueños de marca | Recuperar / restablecer contraseña | Resend o SMTP de **plataforma** (`configuracion_plataforma` + `RESEND_*` / `SMTP_*`) | `correoAuthSistemaServicio` |
| **2. Citas** | Cliente final de la tienda | Confirmación de reserva; cancelación por abono no validado | Buzón de **plataforma** (Resend en Render). Si ese envío falla y la marca tiene canal correo + SMTP listo, respaldo con el SMTP de esa `marca_id` | `avisosConfirmacionServicio` / `emailServicio` |

Render bloquea SMTP saliente. Por eso el correo de cita no depende del Gmail de la marca.

## Esquema (mapeo al stack actual)

No usamos nombres anglosajones (`users`, `password_resets`, `brand_email_configs`). Equivalentes:

| Objetivo | En este proyecto |
|----------|------------------|
| `users` | `usuarios` (`correo`, `contrasena_hash`, `rol`, `marca_id`) |
| `password_resets` | `recuperaciones_contrasena` (`usuario_id`, `token_hash` SHA-256, `expira_en`, `usado_en`) — TTL **30 min** |
| `brand_email_configs` | JSON en `configuraciones_marca.configuracion_json`: claves `correo_smtp` y `notificaciones_cita` |
| Config correo maestro | `configuracion_plataforma` (`resend_api_key`, `smtp_*`, `smtp_celular_recuperacion`) |

### Validación recuperación (2FA lógico)

1. Body: `correo` + `celular` + `contexto` (`marca` \| `plataforma`).
2. Misma fila en `usuarios`; celular vs teléfono/WhatsApp de la marca o celular de plataforma.
3. Si no coinciden → **422** genérico (`El correo y el celular no coinciden…`). No revela cuál falló.
4. Si coinciden → token opaco 64 hex, hash en BD, correo **solo** con módulo 1.

## Endpoints

| Objetivo | Ruta real |
|----------|-----------|
| `POST /auth/forgot-password` | `POST /api/auth/recuperar-contrasena` |
| `POST /auth/reset-password` | `POST /api/auth/restablecer-contrasena` |
| Correo maestro | `GET/PUT /api/plataforma/correo`, `POST .../probar` |
| Confirmar asistencia | `POST /api/reservas/{codigo}/confirmar` con `{ slug }` |
| `PUT /brands/:id/email-config` | `PUT /api/admin/configuracion-marca` (campos `correo_smtp_*`) o `GET/POST /api/admin/integraciones/correo` |

`marca_id` sale de la sesión admin; no del body.

## Confirmación de cita

La reserva pública y la cita manual piden el correo de la clienta.

El mensaje nombra la tienda, el servicio, la fecha, la hora y el código. Si la cita está `pendiente`, el botón **Confirmar asistencia** abre `/m/{slug}/confirmar/{codigo}`. Al cargar esa página el front confirma sola con `POST /api/reservas/{codigo}/confirmar` (el GET del enlace no cambia el estado: un lector de correo que solo abre la URL no confirma). Si ya estaba `confirmada`, no se muestra el botón de confirmar otra vez.

Si la cita ya está `confirmada` (alta manual o confirmación del salón), el botón es **Ver mi cita**.

`FRONTEND_URL` arma esos enlaces. En producción debe ser el dominio público del frontend.

Si el correo de plataforma no sale:

- Estado `error` u `omitido`.
- La cita se crea igual; el front puede mostrar “contactar directo”.
- El SMTP de marca solo entra como respaldo si el canal correo está activo y las credenciales están listas.

Un SMTP de marca mal configurado **no** afecta login ni recuperación de cuenta.

Resend en modo prueba solo entrega al correo de la cuenta Resend, salvo que el dominio esté verificado.

## Archivos clave

- `backend/src/servicios/correoAuthSistemaServicio.js`
- `backend/src/servicios/correoNotificacionMarcaServicio.js`
- `backend/src/servicios/correoMarcaServicio.js` (cifrado al guardar)
- `backend/src/utilidades/cifradoSecretos.js`
- `backend/src/servicios/emailServicio.js` (`enviarConfirmacionReservaPlataforma`)
- `backend/src/utilidades/correoConfirmacionCita.js`
- `frontend/src/vistas/publico/confirmar/ConfirmarAsistenciaVista.jsx`
