# Despliegue frontend en Imagina Colombia (Git)

## Carpetas (no confundirlas)

| Carpeta | Para qué |
|---------|----------|
| Repo Git `appAgendamiento` | Copia del código (Git Version Control). Ahí haces pull. Ruta típica bajo `/home/sites/42b/a/a7378e7271/…` |
| `public_html` | Sitio que abre `ritualnails.store`. Solo archivos del build. |

El dominio **no** debe apuntar a la carpeta del repositorio Git. Raíz del documento: `public_html`.
Si ves “This Site is Brand New”, la raíz está vacía: falta **Deploy** o el dominio no apunta a `public_html`.

## Flujo correcto (solo Git)

### 1. Push a `main` (tu PC o PR)

```bash
git push origin main
```

GitHub Actions (workflow `deploy-dist`) hace `npm run build:imagina` y, si cambió `frontend/dist`, hace commit + push automático con mensaje `Publicar build de Imagina (CI). [skip ci]`.

**Ya no hace falta** construir el `dist` en tu PC salvo emergencias. La URL de la API va en el build de CI (`VITE_API_URL` → Render). Opcional: secret `VITE_SENTRY_DSN` en el repo para errores del navegador.

Si necesitas un build local de emergencia:

```bash
npm run build:imagina
git add frontend/dist .cpanel.yml
git commit -m "Publicar build de Imagina"
git push origin main
```

### 2. En cPanel → Git Version Control → `appAgendamiento`

1. Pestaña **Información básica**: rama de despliegue **`main`**.
2. Campo **Script de despliegue** — obligatorio en Imagina (si está vacío, Deploy no publica):
   ```
   scripts/desplegar_frontend_imagina.sh
   ```
   Guarda / Actualizar.
3. Espera el commit automático del `dist` en GitHub (Actions → Deploy dist Imagina).
4. Pestaña **Despliegue** → **Pull or Update** / Actualizar desde remoto.
5. **Deploy HEAD Commit** / Desplegar.

Eso borra `public_html/index.php` (página Brand New) y copia `frontend/dist/` → `$HOME/public_html/`.

Sin el paso **Deploy**, el pull solo actualiza el código del repo y el dominio sigue con “This Site is Brand New”.
Si Deploy deja `index.html` pero sigue Brand New, quedó un `index.php`: el script ya lo elimina.

### 3. Verificar

- https://ritualnails.store/ (Ctrl+F5)
- Login vacío con guía “Escribe tu WhatsApp o correo”
- Assets en `/assets/...` (sin prefijo `/agenda/`)
- Superadmin: https://ritualnails.store/plataforma/ (`VITE_PLATAFORMA_HABILITADA=true` en build y `PLATAFORMA_HABILITADA=true` en Render)

## Variables en Render (backend)

```env
PLATAFORMA_HABILITADA=true
CORS_ORIGENES=https://ritualnails.store,http://ritualnails.store,https://www.ritualnails.store,http://www.ritualnails.store,https://agenda.nuncajamasropa.com,http://agenda.nuncajamasropa.com
FRONTEND_URL=https://ritualnails.store
# Recuperar contraseña (obligatorio en Render: Gmail SMTP no sale)
RESEND_API_KEY=re_xxxxxxxx
EMAIL_REMITENTE=Agenda <onboarding@resend.dev>
# Errores 5xx (opcional; vacio = desactivado)
SENTRY_DSN=https://...@o....ingest.sentry.io/...
# Push al celular de la dueña (si usas notificaciones admin)
# VAPID_PUBLIC_KEY=...
# VAPID_PRIVATE_KEY=...
# VAPID_SUBJECT=mailto:tu@correo.com
```

Tras un push con SQL nuevo: en Render Shell, `cd backend && npm run migrar:all`.

Sin `RESEND_API_KEY`, la recuperación responde que falta el buzón. En modo prueba Resend
solo entrega al correo de la cuenta Resend; para cualquier Gmail verifica un dominio en
https://resend.com/domains.

El backend incluye esos orígenes por defecto. Preferible HTTPS (AutoSSL + redirección en `.htaccess` del dist).

### Google Calendar (OAuth)

En [Google Cloud Console](https://console.cloud.google.com/) crea credenciales OAuth y agrega en Render:

```env
GOOGLE_CLIENT_ID=tu-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu-client-secret
GOOGLE_REDIRECT_URI=https://appagendamiento.onrender.com/api/integraciones/google/callback
```

URI autorizada en Google Cloud debe coincidir con `GOOGLE_REDIRECT_URI`.

Tras el redeploy, cada marca conecta su calendario en **Admin → Mi marca → Google Calendar**.

## Si el Deploy falla

- Error `pathspec 'master'`: en cPanel cambia la rama a `main`.
- El sitio no cambia tras el pull: falta pulsar **Deploy HEAD Commit**.
- Raíz del dominio mal puesta: Administrar dominios → `ritualnails.store` → `public_html`.
- “This Site is Brand New”: falta Deploy, o el dominio aún no está en esta cuenta / SSL pendiente (AutoSSL).
- Tras el Deploy, en Administrador de archivos debes ver `public_html/index.html` y `public_html/assets/`.
