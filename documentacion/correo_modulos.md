# Módulos de correo (separación estricta)

Dos buzones, dos flujos. Las credenciales **nunca** se cruzan.

| Módulo | Quién | Para qué | Credenciales | Servicio |
|--------|-------|----------|--------------|----------|
| **1. Auth sistema** | Superadmin y dueños de marca | Recuperar / restablecer contraseña | Resend o SMTP de **plataforma** (`configuracion_plataforma` + `RESEND_*` / `SMTP_*`) | `correoAuthSistemaServicio` |
| **2. Citas por marca** | Cliente final de la tienda | Confirmación de reserva | SMTP de **esa** `marca_id` en `configuraciones_marca.configuracion_json.correo_smtp` (contraseña cifrada AES-256-GCM) | `correoNotificacionMarcaServicio` / `avisosConfirmacionServicio` |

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
| `PUT /brands/:id/email-config` | `PUT /api/admin/configuracion-marca` (campos `correo_smtp_*`) o `GET/POST /api/admin/integraciones/correo` |

`marca_id` sale de la sesión admin; no del body.

## Fallback citas

Si la marca tiene canal correo activo pero **sin SMTP listo**, o el cliente no tiene correo:

- Estado `omitido` (`smtp_no_configurado` / `cliente_sin_correo`).
- **No** se usa el correo de plataforma.
- La cita se crea igual; el front puede mostrar “contactar directo”.

Un SMTP de marca mal configurado **no** afecta login ni recuperación de cuenta.

## Archivos clave

- `backend/src/servicios/correoAuthSistemaServicio.js`
- `backend/src/servicios/correoNotificacionMarcaServicio.js`
- `backend/src/servicios/correoMarcaServicio.js` (cifrado al guardar)
- `backend/src/utilidades/cifradoSecretos.js`
- `backend/src/servicios/emailServicio.js` (`enviarConfirmacionReserva` bloqueado a propósito)
