# Imágenes en Cloudflare R2 (sin FTP de nuncajamasropa)

La API guarda fotos en **R2** (compatible S3). El frontend en `ritualnails.store` solo las muestra por URL pública.

## 1. Crear bucket

1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com) → **R2 Object Storage**.
2. **Create bucket** → nombre: `ritualnails-imagenes`.
3. Create.

## 2. Acceso público (URL de las fotos)

1. Abre el bucket → **Settings**.
2. **Public access** → Allow Access.
3. Opción rápida: **R2.dev subdomain** → copia la URL  
   `https://pub-xxxxxxxx.r2.dev`
4. Opción recomendada después: Custom Domain `cdn.ritualnails.store` (DNS en Imagina/Cloudflare).

Esa URL es `S3_PUBLIC_URL_BASE` (sin `/` final).

## 3. API Token

1. R2 → **Manage R2 API Tokens** → **Create API token**.
2. Permissions: **Object Read & Write** (solo este bucket).
3. Guarda:
   - Access Key ID → `S3_ACCESS_KEY_ID`
   - Secret Access Key → `S3_SECRET_ACCESS_KEY`
4. En la portada de R2 copia el **Account ID** → va en el endpoint.

## 4. Variables en Render

| Key | Value |
|-----|--------|
| `ALMACENAMIENTO_IMAGENES` | `s3` |
| `S3_BUCKET` | `ritualnails-imagenes` |
| `S3_REGION` | `auto` |
| `S3_ENDPOINT` | `https://ACCOUNT_ID.r2.cloudflarestorage.com` |
| `S3_ACCESS_KEY_ID` | *(Access Key ID)* |
| `S3_SECRET_ACCESS_KEY` | *(Secret)* |
| `S3_PUBLIC_URL_BASE` | `https://pub-xxxxxxxx.r2.dev` |

Mantén también:

| Key | Value |
|-----|--------|
| `PUBLIC_URL_BASE` | `https://appagendamiento.onrender.com` |
| `FRONTEND_URL` | `https://ritualnails.store` |

**Borrar** (ya no aplican): `FTP_HOST`, `FTP_USUARIO`, `FTP_CONTRASENA`, `FTP_RUTA_REMOTA`, `FTP_PUERTO`, `FTP_SEGURO`.

**Save, rebuild, and deploy.**

## 5. Probar

1. Entra al admin de una marca → sube logo o foto de galería.
2. La URL de la imagen debe empezar por `S3_PUBLIC_URL_BASE` (pub-… o cdn…).
3. Abre esa URL en una pestaña privada: debe verse sin login.

## 6. Notas

- Tope de subida en la app: 5 MB; se optimiza a WebP.
- Fotos viejas en `/subidas/` del disco de Render siguen sirviéndose desde el API hasta que se re-suban.
- No subas el Secret al chat ni al repo Git.
