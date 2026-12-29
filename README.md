# appAgendamiento — AGENDAR CITAS

Plataforma SaaS multi-marca para spas de uñas con reservas, galería, blog y panel administrativo por marca.

## Producción: URLs y servicios a vigilar

Si la app “se cae”, no entra el login, no llegan correos o no cargan las fotos, mira **aquí primero**. No hay que adivinar: cada pieza tiene su panel.

### URLs de la app (lo que usa la gente)

| Qué | URL | Dónde vive |
|-----|-----|------------|
| Sitio / landing | https://ritualnails.store/ | Imagina (`public_html`) |
| Landing marca cliente | https://ritualnails.store/m/{slug}/ | Imagina |
| Login dueña de marca | https://ritualnails.store/admin/ | Imagina |
| Plataforma (superadmin) | https://ritualnails.store/plataforma/ | Imagina |
| API (salud) | https://appagendamiento.onrender.com/api/estado | Render |
| Fotos nuevas | https://pub-67dbfa4d4fe94e80826fd95b42e59b24.r2.dev/ | Cloudflare R2 |

`GET /api/estado` debe responder `"conectada": true`. Si dice `false`, el problema es la **base de datos**, no el hosting del frontend.

### Paneles (cuentas)

| Servicio | Panel | Para qué está conectado | ¿De pago? |
|----------|-------|-------------------------|-----------|
| **Imagina / StackCP** | https://www.imaginacolombia.com/ (cPanel del hosting) | Dominio, SSL, Git Deploy del frontend, MySQL, Acceso remoto | **Sí** (plan de hosting) |
| **Render** | https://dashboard.render.com → servicio `appAgendamiento` | API Node, variables de entorno, logs | Free (se duerme) o **sí** si hay plan Starter |
| **Cloudflare R2** | https://dash.cloudflare.com → R2 | Guardar logos, galería, carrusel, blog | Free hasta ~10 GB; luego **sí** (centavos / pocos miles COP) |
| **Resend** | https://resend.com | Correo de recuperar contraseña | Free al inicio; **sí** si se supera el cupo |
| **Wompi** | https://comercios.wompi.co | Cobro del plan de cada marca | **Sí** (comisión por transacción) |
| **Google Cloud** | https://console.cloud.google.com | OAuth de Google Calendar | Gratis (cupo) |
| **Meta / WhatsApp** | https://developers.facebook.com | Confirmación y recordatorio de cita (lo configura **cada marca**) | **Sí**, lo paga la marca en Meta |
| **GitHub** | https://github.com/saritacanosierra/appAgendamiento | Código; Render e Imagina hacen pull de `main` | Gratis (plan actual) |

### Qué revisar si hay desconfiguración

| Síntoma | Dónde mirar | Qué debe estar bien |
|---------|-------------|---------------------|
| `ritualnails.store` no abre o “Brand New” | Imagina → Git / Deploy + `public_html` | Pull + Deploy; raíz del dominio = `public_html` |
| Aviso SSL / `*.stackcp.com` | Imagina → Certificados SSL | Certificado de `ritualnails.store` activo |
| Login 500 / `ECONNREFUSED` / `conectada: false` | Render → Environment + Imagina → Acceso remoto MySQL | `DB_HOST=mysql.us.stackcp.com`, `DB_PUERTO` = el de Acceso remoto (hoy `47227`), `DB_NOMBRE`/`DB_USUARIO`=`agendapp-313930b14d`, `DB_SSL=0`, IP remota `%` |
| `Unknown column` o `doesn't exist` al reservar o cargar una pantalla | Base de datos en phpMyAdmin | Falta aplicar una migración de `base_de_datos/migraciones/` (ver **Desplegar la app**) |
| El panel abre lento la primera vez | Render | Plan free duerme; si ya hay marcas de pago, pasar a plan que no duerma |
| No llega el correo de recuperar clave | Resend → Domains + Render `RESEND_API_KEY` | Dominio `ritualnails.store` **Verified**; remitente `@ritualnails.store` |
| Fotos rotas / 404 en `/subidas/` | Render logs: `almacenamientoImagenes` | Debe decir `"s3"`. Variables `S3_*` y URL pública R2. Fotos viejas hay que **volver a subirlas** |
| Subida de imagen falla | Cloudflare R2 → API Tokens + bucket `ritualnails-imagenes` | Token Read & Write; `ALMACENAMIENTO_IMAGENES=s3`; `S3_PUBLIC_URL_BASE` = URL `pub-….r2.dev` |
| Pago del plan no vuelve a la app | Render `FRONTEND_URL` + Wompi | `FRONTEND_URL=https://ritualnails.store` |
| Google Calendar no conecta | Google Cloud + Render | `GOOGLE_REDIRECT_URI=https://appagendamiento.onrender.com/api/integraciones/google/callback` |
| WhatsApp no avisa la cita | Admin de **esa** marca (no Render global) | Token y número de Meta de la marca |

### Valores de producción (sin secretos)

```env
# Frontend (Imagina, build)
VITE_API_URL=https://appagendamiento.onrender.com/api
VITE_PLATAFORMA_HABILITADA=true

# API (Render)
FRONTEND_URL=https://ritualnails.store
CORS_ORIGENES=https://ritualnails.store,http://ritualnails.store,https://www.ritualnails.store,http://www.ritualnails.store
PUBLIC_URL_BASE=https://appagendamiento.onrender.com
DB_HOST=mysql.us.stackcp.com
DB_PUERTO=47227
# Si Imagina regenera Acceso remoto, copia el puerto nuevo de "Nombre de host"
DB_NOMBRE=agendapp-313930b14d
DB_USUARIO=agendapp-313930b14d
DB_SSL=0
ALMACENAMIENTO_IMAGENES=s3
S3_BUCKET=ritualnails-imagenes
S3_REGION=auto
S3_ENDPOINT=https://57456112fb7a8a5869a66cd661fb1117.r2.cloudflarestorage.com
S3_PUBLIC_URL_BASE=https://pub-67dbfa4d4fe94e80826fd95b42e59b24.r2.dev
```

Secretos (`DB_CONTRASENA`, `RESEND_API_KEY`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, llaves Wompi) solo en Render → **Environment**. Las llaves de Wompi también se pueden guardar en `/plataforma/cobros/`. No van en Git.

Detalle extra:

- Despliegue frontend: [`documentacion/despliegue_imagina_git.md`](documentacion/despliegue_imagina_git.md)
- R2: [`documentacion/almacenamiento_cloudflare_r2.md`](documentacion/almacenamiento_cloudflare_r2.md)
- MySQL remoto: [`documentacion/plan_gastos_equilibrio_escalabilidad.md`](documentacion/plan_gastos_equilibrio_escalabilidad.md) §9
- Correo: [`documentacion/correo_modulos.md`](documentacion/correo_modulos.md)

## Correr la app (backend + frontend juntos)

Desde la **raíz del proyecto** (`appcitas/`), con MySQL encendido y la base de datos ya importada:

```bash
npm run dev
```

Ese comando levanta **los dos servicios a la vez** en la misma terminal:

| Servicio | URL | Qué es |
|----------|-----|--------|
| **Frontend** (React + Vite) | http://localhost:5173 | La app que usa el cliente y el admin |
| **Backend** (Node + Express) | http://localhost:3001/api/estado | La API (el front llama a `/api` por proxy) |

**URLs útiles tras `npm run dev`:**

- App pública demo: http://localhost:5173/m/luna-nails/
- Admin de marca (login): http://localhost:5173/admin/
- Plataforma superadmin (solo desarrollo / operador SaaS): http://localhost:5173/plataforma/

> **No uses** `http://localhost/appcitas` en Apache/XAMPP para ver la app React.  
> Con XAMPP solo necesitas **MySQL**; el front y el back corren con Node (`npm run dev`).

### Correr por separado (dos terminales)

En Windows, o si prefieres ver los logs de cada servicio aparte, usa dos terminales desde la raíz:

```bash
npm run dev:backend    # terminal 1: solo API
npm run dev:frontend   # terminal 2: solo React
```

También puedes entrar a `backend` o `frontend` y ejecutar `npm run dev`.

## Rutas de la aplicacion

La app tiene **tres zonas** con prefijos fijos. Todas las rutas del front llevan **barra final** (`/`).

| Zona | Prefijo | Ejemplo | Quien accede |
|------|---------|---------|--------------|
| Publica (clientes) | `/m/{slug}/` | `/m/luna-nails/reservar/` | Visitantes |
| Admin de marca | `/admin/` | `/admin/agenda/` | Dueño/admin de una empresa |
| Plataforma SaaS | `/plataforma/` | `/plataforma/marcas/` | Superadmin (operador SaaS; oculto en despliegue solo-marca) |

### Admin de marca

- `/admin/` — login de la empresa
- `/admin/panel/` — inicio del panel
- `/admin/agenda/`, `/admin/servicios/`, `/admin/galeria/`, `/admin/configuracion-marca/`, etc.

#### Acceso rapido en celular (PWA admin)

El panel admin se puede **instalar como acceso directo** en la pantalla de inicio del celular (icono que abre como app, sin barra del navegador).

| Elemento | Ubicacion |
|----------|-----------|
| Icono fijo (celular con flecha) | Barra superior del panel admin, junto a notificaciones — siempre visible |
| Banner automatico | Solo en movil, la primera vez que el navegador permite instalar |
| Manifest | `frontend/public/manifest.webmanifest` (`start_url: /admin/panel`, `scope: /admin`) |
| Icono PWA | `frontend/public/pwa/admin-icon.svg` |

**Como instalar:**

**iPhone (Safari):**
1. Abre el panel en Safari.
2. Toca **Compartir** (abajo, centro).
3. Elige **Agregar a pantalla de inicio**.
4. Toca **Agregar**.
5. Abre el icono **Panel Admin** desde tu inicio.

**Android (Chrome):**
1. Abre el panel en Chrome.
2. Toca el icono de acceso rapido en la barra superior.
3. Si aparece **Instalar icono**, confirmalo; si no, usa el menu (tres puntos) → **Instalar app** o **Agregar a pantalla de inicio**.
4. Abre el icono **Panel Admin** desde tu inicio.

Requisitos: HTTPS en produccion. En `localhost` el prompt nativo de Chrome puede no aparecer; el icono del topbar sigue mostrando las instrucciones.

Si no hay sesion, `/admin/panel/` redirige al login de la marca como siempre.

### Plataforma

- `/plataforma/` — login superadmin
- `/plataforma/panel/`, `/plataforma/marcas/`, `/plataforma/reportes/`, `/plataforma/cobros/`

### Seguridad por rol y aislamiento entre marcas

La app separa **tres zonas** que no deben mezclarse: publica (`/m/{slug}/`), admin de marca (`/admin/`) y operaciones internas del SaaS (`/plataforma/`). Un dueño de marca **no debe saber que existe plataforma** ni acceder a datos de otra empresa.

#### Reglas principales

| Regla | Como se aplica |
|-------|----------------|
| **Datos aislados por marca** | Toda ruta `/api/admin/*` usa el `marca_id` de la sesion (token), nunca un ID enviado por el cliente. Si el body o query traen otro `marca_id`, el backend responde **403 Acceso denegado**. |
| **Sin permiso, sin acceso** | Sin sesion valida no hay panel. Solo roles `admin` y `staff` entran a `/admin/`. Solo `superadmin` entra a `/plataforma/`. Cualquier otro rol recibe error generico. |
| **Login sin filtraciones** | Credenciales de superadmin en `/admin/` → *Credenciales invalidas* (no se menciona plataforma). Credenciales de marca en `/plataforma/` → igual. |
| **UI sin cruces** | El login de marca no enlaza a plataforma. El panel admin no muestra “ir a plataforma”. Mensajes de error no revelan otros paneles. |
| **API admin vs plataforma** | `/api/admin/*` → sesion de marca (`admin`/`staff`). `/api/plataforma/*` → solo `superadmin`. |
| **Sesiones paralelas** | El navegador guarda dos tokens: uno para `/plataforma/` (superadmin) y otro para `/admin/` (marca). Puedes tener ambas pestañas abiertas a la vez; cerrar sesion en una no afecta la otra. |

#### Frontend (guards)

- `RutaProtegidaAdmin` — exige sesion; solo `admin`/`staff` con `marcaId`; superadmin redirigido fuera del panel de marca.
- `RutaProtegidaPlataforma` — exige `superadmin`; cualquier otro rol va a `/` (no al panel de marca).

Constantes de rutas: `frontend/src/compartido/constantes/index.js` (`RUTAS_PUBLICAS`, `RUTAS_ADMIN`, `RUTAS_PLATAFORMA`).

Rutas antiguas (`/admin/login`, `/plataforma/login`) redirigen a `/admin/` y `/plataforma/`.

#### Backend (middlewares)

| Middleware | Funcion |
|------------|---------|
| `autenticacionMiddleware` | Valida token; relee usuario en BD; comprueba que `marca_id` del token coincida con el usuario activo. |
| `soloMarcaAdminMiddleware` | Bloquea superadmin y roles no autorizados en `/api/admin/*`. |
| `aislamientoMarcaMiddleware` | Rechaza peticiones con `marca_id` distinto al de la sesion. |
| `plataformaDisponibleMiddleware` | Si la plataforma esta deshabilitada, `/api/plataforma/*` responde **404** (como si no existiera). |
| `superadminMiddleware` | Solo superadmin en rutas de plataforma. |

Archivos clave: `backend/src/middlewares/autenticacionMiddleware.js`, `plataformaMiddleware.js`, `aislamientoMarcaMiddleware.js`.

#### Deshabilitar plataforma (despliegue solo-marca)

Para entregar la app a **una marca** sin exponer el panel de operaciones del SaaS, desactiva plataforma en **frontend y backend**:

**Frontend** — `frontend/.env`:

```env
VITE_PLATAFORMA_HABILITADA=false
```

**Backend** — `backend/.env`:

```env
NODE_ENV=produccion
PLATAFORMA_HABILITADA=false
```

| Variable | Comportamiento por defecto |
|----------|----------------------------|
| `VITE_PLATAFORMA_HABILITADA` | En **desarrollo**: habilitada salvo `false`. En **build produccion**: deshabilitada salvo `true`. |
| `PLATAFORMA_HABILITADA` | En **desarrollo** (`NODE_ENV` ≠ `produccion`): habilitada salvo `false`. En **produccion**: deshabilitada salvo `true`. |

**Con plataforma deshabilitada:**

- Frontend: rutas `/plataforma/*` redirigen a `/`; no hay enlaces ni tarjetas de superadmin en la home.
- Backend: `/api/plataforma/*` → **404**; login superadmin → *Credenciales invalidas*; tokens superadmin existentes → **401** (excepto logout).

Reinicia frontend y backend tras cambiar las variables.

#### Dominios recomendados en produccion

| Audiencia | Ruta / subdominio sugerido |
|-----------|----------------------------|
| Clientes finales | `app.tudominio.com/m/{slug}/` |
| Admin de la marca | `app.tudominio.com/admin/` |
| Operador SaaS (solo interno) | Subdominio restringido, p. ej. `ops.tudominio.com/plataforma/` con `PLATAFORMA_HABILITADA=true` |

Entrega a cada dueño de marca **solo** la URL `/admin/` y su usuario; no compartas la URL de plataforma.

#### Servicios: reserva vs adicional

En **Admin → Servicios** cada item tiene tipo:

- **`marca`** — servicio reservable (agenda publica y citas).
- **`adicional`** — cargo rapido en **Atencion** (botones configurables); no aparece en reservas publicas.

Migracion: `cd backend && npm run migrar:servicios-tipo`


### Primera vez (instalación)

Ejecuta esto **una sola vez** antes del primer `npm run dev`:

```bash
# 1. Base de datos (phpMyAdmin o consola MySQL)
#    Importar: base_de_datos/esquema_inicial.sql
#    Opcional: base_de_datos/datos_prueba.sql

# 2. Backend
cd backend
npm install
cp .env.example .env    # en Windows: copy .env.example .env
cd ..

# 3. Frontend
cd frontend
npm install
cd ..

# 4. Arrancar todo
npm run dev
```

Si importaste `datos_prueba.sql` antes de configurar contraseñas del admin:

```bash
cd backend && npm run semilla:admin
```

Migraciones (instalacion existente o tras actualizar codigo):

```bash
npm run migrar:all
```

Ese comando aplica las migraciones de `base_de_datos/migraciones/` en orden y registra lo ejecutado en la tabla `schema_migraciones`. Es idempotente: las ya aplicadas se omiten.

Instalacion **nueva** (recomendado): importa `base_de_datos/esquema_inicial.sql` (ya incluye el esquema completo) y luego, si quieres registrar migraciones:

```bash
cd backend && npm run migrar:all
```

## Tests

```bash
npm test                              # unitarios + HTTP (sin MySQL)
cd backend && npm run test:integracion   # con BD demo (login + aislamiento)
npm run test:e2e                      # Playwright (requiere BD demo + servidores; en CI automatico)
```

Plataforma superadmin (solo primera vez):

```bash
cd backend && npm run semilla:superadmin
```

Migraciones individuales (legacy; preferir `migrar:all`):

```bash
cd backend && npm run migrar:plataforma
cd backend && npm run migrar:suscripcion-marca
# etc. — ver backend/package.json
```

## Desplegar la app

Todo se publica desde la rama `main` de GitHub. Las URLs y los valores de cada variable están al inicio de este README, en **Producción: URLs y servicios a vigilar**.

| Pieza | Dónde | Cómo se actualiza |
|-------|-------|-------------------|
| API (Node) | Render | Automático tras el push a `main` |
| Web (React) | Imagina, carpeta `public_html` | GitHub Actions compila `frontend/dist`; luego **Pull** y **Deploy** en Imagina |
| Base de datos | MySQL de Imagina / StackCP | Manual: las migraciones no se aplican solas |

### 1. Publicar un cambio

1. Prueba en local (`npm run dev`, `npm test`).
2. Si el cambio trae un archivo nuevo en `base_de_datos/migraciones/`, aplícalo primero en la base de producción (paso 2).
3. Sube el código:

```bash
git push origin main
```

4. Espera a que Render marque el despliegue como **Live**. Si solo cambió el backend, aquí termina.
5. Si cambió el frontend, espera a que termine el workflow **Deploy dist Imagina** en GitHub → Actions. Cuando el build cambia, agrega el commit `Publicar build de Imagina (CI). [skip ci]`.
6. En Imagina → **Git Version Control** → `appAgendamiento` → **Despliegue**, pulsa **Pull or Update** y después **Deploy HEAD Commit**. Sin el Deploy, el sitio sigue mostrando la versión anterior.
7. Abre https://ritualnails.store/ con Ctrl+F5 y prueba lo que cambiaste.

Antes del siguiente push, trae el commit automático con `git pull`.

### 2. Migraciones en producción

Un error como `Unknown column '...'` o `Table '...' doesn't exist` suele indicar una migración pendiente.

1. Haz un respaldo de la base desde phpMyAdmin.
2. Ejecuta en phpMyAdmin, sobre la base de producción, el contenido del archivo pendiente de `base_de_datos/migraciones/`.

`npm run migrar:all` aplica todas las pendientes y necesita las variables `DB_*` de producción. **Ojo:** las migraciones `025_agenda_candados` y `030_push_suscripciones_admin` crean tablas que las copias por empresa todavía no reconocen. Mientras `backend/src/repositorios/copiaMarcaRepositorio.js` no las incluya, aplicarlas hace fallar esas copias.

### 3. Configurar el backend en Render (una sola vez)

1. Crea un **Web Service** desde el repositorio, rama `main`. Con **Root Directory** `backend`, usa `npm install` para compilar y `npm start` para arrancar.
2. En **Environment** agrega los valores de producción del inicio de este README, sus secretos y además:

```env
NODE_ENV=produccion
PLATAFORMA_HABILITADA=true
CLAVE_SECRETA_SESION=una-clave-larga-y-aleatoria
EMAIL_REMITENTE=Agenda <tu-remitente@ritualnails.store>
```

   Usa exactamente `produccion`. Con otro valor, como `production`, la API muestra a los usuarios los errores internos.
3. La lista completa de variables (push, Sentry, Google Calendar) está en `backend/.env.example`.
4. Comprueba que https://appagendamiento.onrender.com/api/estado responda `"conectada": true`.
5. En una base nueva, crea el superadmin con `npm run semilla:superadmin` dentro de `backend`.

**Cobros con Wompi:** guarda la llave pública y los secretos en `/plataforma/cobros/`. En Wompi, configura esta URL de eventos:

`https://appagendamiento.onrender.com/api/webhooks/wompi`

Las variables `WOMPI_*` en Render son opcionales. Lo guardado en `/plataforma/cobros/` tiene prioridad.

### 4. Configurar el frontend en Imagina (una sola vez)

- El dominio `ritualnails.store` apunta a `public_html`.
- En **Git Version Control**, la rama de despliegue es `main` y el script de despliegue es `scripts/desplegar_frontend_imagina.sh`.

Si GitHub Actions falla, puedes compilar en tu computador con Node 22:

```bash
npm ci --prefix frontend
npm run build:imagina
git add frontend/dist
git commit -m "Publicar build de Imagina"
git push origin main
```

Luego haz **Pull** y **Deploy** en Imagina. Más detalle en [`documentacion/despliegue_imagina_git.md`](documentacion/despliegue_imagina_git.md).

### 5. Alternativa: VPS propio

Para correr Node, Nginx y MySQL en un solo servidor, sigue [`documentacion/despliegue_produccion_vps.md`](documentacion/despliegue_produccion_vps.md).

- **Tareas programadas:** la API ejecuta por sí misma los recordatorios de WhatsApp, las suscripciones y las copias mientras está encendida. En un VPS también puedes usar cron.
- **Imágenes:** disco local (`ALMACENAMIENTO_IMAGENES=local`) o S3/R2 (`s3` y las variables `S3_*`).
- **Logs:** JSON estructurado (Pino); el nivel se ajusta con `LOG_NIVEL`.

Otras guías: [secretos antes de lanzar](documentacion/checklist_secrets_produccion.md), [salud y respaldos](documentacion/operacion_produccion.md) y [alta de una marca piloto](documentacion/checklist_piloto_marca.md).

## Estructura del proyecto

```
appAgendamiento/
├── frontend/          # React + Vite
├── backend/           # Node.js + Express + MySQL
├── base_de_datos/     # Esquema SQL y migraciones
└── documentacion/     # Arquitectura, endpoints, instalacion, despliegue
```

Guías de producción:

- Sección **Producción: URLs y servicios a vigilar** (arriba en este README)
- Sección **Desplegar la app** (arriba en este README)
- `documentacion/despliegue_imagina_git.md` — frontend en ritualnails.store
- `documentacion/almacenamiento_cloudflare_r2.md` — fotos en R2
- `documentacion/plan_gastos_equilibrio_escalabilidad.md` — gastos, comisión Wompi, equilibrio y MySQL remoto
- `documentacion/operacion_produccion.md` — salud, backups, Wompi
- `documentacion/despliegue_produccion_vps.md` — runbook VPS (alternativa)
- `documentacion/checklist_secrets_produccion.md` — secrets antes de lanzar
- `documentacion/evaluacion_calidad_mercado.md` — auditoría de readiness

## Requisitos

- **Node.js 22** (la versión que usa GitHub Actions)
- **MySQL/MariaDB** (XAMPP u otro servidor local)
- **npm**

## Base de datos (detalle)

1. Inicia **MySQL** en XAMPP.
2. Importa en phpMyAdmin:
   - `base_de_datos/esquema_inicial.sql`
   - (Opcional) `base_de_datos/datos_prueba.sql`
3. Revisa `backend/.env` (host, usuario, contraseña y nombre de BD).

El proxy de Vite redirige `/api/*` al backend en el puerto **3001**.

## Verificacion

| Servicio | URL |
|----------|-----|
| API | http://localhost:3001/api/estado |
| Frontend | http://localhost:5173 |
| Demo marca | http://localhost:5173/m/luna-nails/ |

## Credenciales de prueba

| Rol | Correo | Contrasena | Panel |
|-----|--------|------------|-------|
| Admin marca (Luna Nails) | admin@lunanails.test | Admin123! | `/admin/panel/` |
| Superadmin plataforma | Ver `.env` (`SUPERADMIN_CORREO`) | Ver `.env` | `/plataforma/` |

Crear o actualizar superadmin:

```bash
npm run migrar:all
cd backend && npm run semilla:superadmin
```

Define credenciales en `backend/.env` **antes** de la semilla:

```env
SUPERADMIN_CORREO=operador@tuempresa.com
SUPERADMIN_CONTRASENA=contrasena-segura-min-16-chars
```

En desarrollo, si no defines `SUPERADMIN_CONTRASENA`, la semilla usa una contrasena temporal local (cambiar antes de produccion). Ver `documentacion/checklist_secrets_produccion.md`.

## Panel plataforma (superadmin — uso interno)

> Visible solo si `VITE_PLATAFORMA_HABILITADA` / `PLATAFORMA_HABILITADA` estan activos. Ver seccion **Seguridad por rol y aislamiento entre marcas**.

Gestiona empresas (marcas), reportes globales y control de planes:

- `/plataforma/marcas/` — crear empresas, activar/suspender, habilitar plan, **entrar al panel** de cada marca (modo soporte)
- `/plataforma/reportes/` — reportes globales de todas las marcas
- `/plataforma/cobros/` — cuenta de Wompi para cobrar los planes

Cada empresa conecta **su propio** Google Calendar en **Admin → Configuracion** (cuenta Google independiente por marca).

## Fases

| Fase | Estado |
|------|--------|
| Fase 1 | Completada — estructura, API Node, esquema BD |
| Fase 2 | Completada — reservas, clientes, citas, auth admin |
| Fase 3 | Completada — blog, galeria, config, notificaciones |
| Fase 4 | Casi completa — reportes, tokens, email, WhatsApp, optimizacion, panel plataforma, control de plan |

Ver `documentacion/` para detalles. Google Calendar: `documentacion/google_calendar.md`.

## Reportes admin

Ruta: `/admin/reportes/` — resumen de citas, ingresos (COP) y clientes por periodo.

## Email de confirmacion

El correo es obligatorio al reservar. La confirmación sale del buzón de la plataforma: Resend (`RESEND_API_KEY`) en Render, o SMTP (`SMTP_HOST`, `SMTP_USUARIO`, `SMTP_CONTRASENA`) en local o en un VPS. Ver `documentacion/correo_modulos.md`.

## WhatsApp de confirmacion (opcional)

Cada marca configura su token y número de Meta en **Admin → Mi marca**, siguiendo `documentacion/whatsapp.md`.

```bash
cd backend && npm run verificar:whatsapp
```

## Google Calendar (opcional)

1. Configura las credenciales OAuth de la app en `backend/.env` (una sola vez por servidor).
2. Cada empresa conecta **su propia cuenta** en **Admin → Configuracion**.

Ver `documentacion/google_calendar.md` y `documentacion/modelo_multi_marca.md`.
