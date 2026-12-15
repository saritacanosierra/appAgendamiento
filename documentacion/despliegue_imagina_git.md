# Despliegue frontend en Imagina Colombia (Git)

## Carpetas (no confundirlas)

| Carpeta | Para qué |
|---------|----------|
| Repo Git `appAgendamiento` | Copia del código (Git Version Control). Ahí haces pull. Ruta típica bajo `/home/sites/42b/a/a7378e7271/…` |
| `public_html/agenda` | Sitio que abre `ritualnails.store`. Solo archivos del build. |

El dominio **no** debe apuntar a la carpeta del repositorio Git. Raíz del documento: `public_html/agenda`.

## Flujo correcto (solo Git)

### 1. En tu PC

```bash
npm run build:imagina
git add frontend/dist .cpanel.yml
git commit -m "Publicar build de Imagina"
git push origin main
```

La URL de la API está en `frontend/.env.production` (`VITE_API_URL`).

### 2. En cPanel → Git Version Control → `appAgendamiento`

1. Pestaña **Información básica**: rama de despliegue **`main`**.
2. Campo **Script de despliegue** (si está vacío):  
   `scripts/desplegar_frontend_imagina.sh`  
   (o deja vacío si el panel ejecuta `.cpanel.yml` al hacer Deploy).
3. Pestaña **Despliegue** → **Pull or Update** / Actualizar desde remoto.
4. **Deploy HEAD Commit** / Desplegar.

Eso ejecuta `.cpanel.yml` (o el script), que copia `frontend/dist/` →  
`/home/sites/42b/a/a7378e7271/public_html/agenda/`.

Sin el paso **Deploy**, el pull solo actualiza el código del repo y `ritualnails.store` sigue con la web vieja.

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
```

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
- Raíz del dominio mal puesta: Administrar dominios → `ritualnails.store` → `public_html/agenda`.
- Deploy copia a carpeta vacía o 404: confirma que existe `public_html/agenda` en la cuenta `42b/a/a7378e7271` (hosting actual).
