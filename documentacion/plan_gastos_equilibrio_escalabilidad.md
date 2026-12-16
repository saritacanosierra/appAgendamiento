# Plan de gastos, escalabilidad y punto de equilibrio

Documento de negocio/operación para **Agenda (ritualnails.store)** — SaaS multi-marca.
Precios en **pesos colombianos (COP)**. Tipo de cambio de referencia: **1 USD ≈ 4.000 COP** (ajustar cuando cambie el dólar).

**Precio de venta base:** 25.000 COP / marca / mes (plan incluido con hasta ~500 fotos).

---

## 1. Ingresos

| Concepto | Valor |
|----------|--------|
| Precio mensual por marca | 25.000 COP |
| Comisión por cita | 0 COP (propuesta actual) |
| Prueba | 8 días gratis |

**Ingreso mensual bruto ≈ marcas_pagando × 25.000**

Ejemplos:

| Marcas que pagan | Ingreso bruto / mes |
|------------------|---------------------|
| 10 | 250.000 COP |
| 30 | 750.000 COP |
| 50 | 1.250.000 COP |
| 100 | 2.500.000 COP |
| 200 | 5.000.000 COP |

---

## 2. Gastos fijos y variables (stack actual)

### 2.1 Costos fijos mensuales (orden de magnitud)

| Rubro | Qué es | Rango mensual (COP) | Notas |
|-------|--------|---------------------|--------|
| Dominio + hosting frontend (Imagina) | `ritualnails.store` + Git Deploy | 30.000 – 80.000 | Según plan Imagina |
| API (Render) | Node backend | 0 – 28.000 | Free duerme; Starter ~7 USD si necesitas siempre on |
| Base de datos MySQL (Imagina) | Remoto hacia Render | Incluido o 20.000 – 60.000 | Depende del plan de hosting |
| Correo auth (Resend) | Recuperar contraseña | 0 – 20.000 | Free tier suele bastar al inicio |
| Imágenes (Cloudflare R2) | Logos, galería, carrusel | 0 – 5.000 | ~10 GB gratis; 200 marcas ≈ pocos cientos de COP |
| WhatsApp / Meta | Por marca (su propia API) | 0 para la plataforma | Lo paga cada dueña si lo activa |
| Wompi | Comisiones de cobro | Variable | % + fijo por transacción de renovación |
| Dominio email / DNS | SPF, DKIM, Resend | 0 – 15.000 | Si usas dominio propio verificado |
| Contingencia / backups externos | Copia BD fuera del hosting | 0 – 40.000 | Muy recomendable |
| **Subtotal fijos “magros”** | Piloto / primeras marcas | **~50.000 – 150.000** | Con Render free + R2 free |
| **Subtotal fijos “serios”** | API siempre on + backups | **~120.000 – 250.000** | Más estable |

### 2.2 Costos variables (crecen con marcas / uso)

| Rubro | Estimación |
|-------|------------|
| R2 almacenamiento | ~25 MB/marca → 200 marcas ≈ 5 GB → **&lt; 400 COP/mes** |
| R2 + tráfico de fotos | Sube con visitas a galerías; vigilar desde 100+ marcas activas |
| Soporte humano | 30–60 min/marca nueva + tickets; el costo real suele ser **tiempo**, no infraestructura |
| Cobro fallido / churn | Reserva 5–10 % de la facturación |
| Impuestos / retención | Según régimen (consultar contador); no incluido aquí |

### 2.3 Gasto de fotos (referencia de producto)

- Hasta **500 fotos/marca** ≈ 100–150 MB tras WebP.
- Costo R2 puro: **&lt; 50 COP/marca/mes**.
- No justifica subir mucho el precio solo por almacenamiento; el margen va en soporte y marca.

---

## 3. Punto de equilibrio

### 3.1 Fórmula simple

```
Marcas_necesarias = Gastos_fijos_mensuales / (Precio − costo_variable_por_marca)
```

Con precio 25.000 y costo variable infra ≈ 500–2.000 COP/marca (holgado):

**Margen por marca ≈ 23.000 – 24.500 COP**

### 3.2 Escenarios de equilibrio

| Escenario de gastos fijos | Marcas que deben pagar | Ingreso en equilibrio |
|---------------------------|-------------------------|------------------------|
| Magro (80.000 COP) | **4 marcas** | 100.000 COP |
| Operativo (150.000 COP) | **7 marcas** | 175.000 COP |
| Serio + tu tiempo valorado en 500.000 COP/mes | **~22–25 marcas** | ~550.000 – 625.000 COP |
| Serio + sueldo mínimo de operación 1.500.000 COP/mes | **~65–70 marcas** | ~1.625.000 – 1.750.000 COP |

### 3.3 Meta de “app exitosa” (negocio, no solo equilibrio técnico)

| Fase | Marcas pagando | Ingreso / mes | Qué significa |
|------|----------------|---------------|---------------|
| Validación | 5 – 10 | 125k – 250k | Cubre infra + aprendes soporte |
| Sostenible | 30 – 50 | 750k – 1,25M | Puedes dedicar tiempo parcial serio |
| Negocio claro | 100 | 2,5M | Escala soporte, automatiza cobros |
| Escala | 200+ | 5M+ | Revisar API, BD, colas, monitoreo 24/7 |

**Objetivo práctico a 6–12 meses:** **30 marcas pagando** (≈ 750.000 COP/mes) con churn &lt; 10 % mensual.

---

## 4. Escalabilidad técnica (para no caerse al crecer)

| Capas | Ahora | Cuando crecer (aprox.) |
|-------|--------|-------------------------|
| Frontend | Imagina `public_html` + Deploy Git | CDN / cache estático si hay mucho tráfico de landing |
| API | Render (un servicio) | Plan de pago + 2 instancias o VPS cuando &gt; 80–100 marcas activas concurrentes |
| BD | MySQL Imagina remoto | Monitorear conexiones; subir a plan con más RAM/conexiones; a 200+ marcas valorar MySQL dedicado |
| Imágenes | Cloudflare R2 | Mantener R2; dominio `cdn.ritualnails.store` |
| Colas / jobs | Cron en Render o scripts | WhatsApp recordatorios y suscripciones: no depender solo del free (se duerme) |
| Caché | Opcional Redis | Obligatorio si hay picos de agenda pública |

### Señales de que hay que escalar infra

- `/api/estado` falla o tarda &gt; 2–3 s a menudo.
- Timeouts al reservar en horas pico.
- Render free “duerme” y las dueñas se quejan del primer login lento.
- MySQL `Too many connections` o `ETIMEDOUT` frecuente.
- Disco/R2 o facturación de egress sube sin control.

### Capacidad orientativa (misma arquitectura bien cuidada)

| Marcas activas | Viabilidad |
|----------------|------------|
| 1 – 30 | Stack actual OK (API de pago recomendado) |
| 30 – 100 | API siempre on + backups + monitoreo |
| 100 – 200 | Revisar pool MySQL, rate limits, R2, logs |
| 200+ | Plan de capacidad formal (BD dedicada, Redis, alertas) |

---

## 5. Seguridad: no caerse, no ser vulnerable a daños / robos

### 5.1 Datos y acceso (robo de cuentas / filtraciones)

| Riesgo | Qué hacer |
|--------|-----------|
| Contraseñas filtradas | Hash bcrypt; recuperación solo con Resend + celular; nunca loguear claves |
| Tokens de sesión | Claves distintas plataforma vs marca; rotación; `CLAVE_SECRETA_SESION` fuerte y secreta en Render |
| SMTP de marcas | Cifrado AES; no mezclar con correo de auth |
| Impersonación | Token de marca separado del de plataforma |
| Multi-marca | Siempre filtrar por `marca_id` de sesión; 403 si el body trae otra marca |
| Secrets en capturas | No pegar contraseñas de BD/FTP en chats; rotar si se filtraron |
| Acceso MySQL remoto | Preferir IP controladas o `%` solo si no hay alternativa; `DB_SSL` según proveedor; usuario ≠ root |
| Panel Imagina / Render / Cloudflare | 2FA en todas las cuentas admin |
| Wompi / Resend / R2 keys | Solo en Environment de Render; nunca en el repo Git |

### 5.2 Disponibilidad (que no se “caiga”)

| Riesgo | Qué hacer |
|--------|-----------|
| Render free dormido | Plan de pago cuando haya clientes de pago |
| BD inaccesible | Host/puerto de **Acceso remoto** correctos; documentar valores; prueba `/api/estado` |
| Deploy a medias | Pull + Deploy Imagina; verificar `index.html` y assets nuevos |
| SSL del dominio | Certificado de `ritualnails.store` (no `*.stackcp.com`) |
| Pérdida de imágenes en disco local | Usar **R2** (`ALMACENAMIENTO_IMAGENES=s3`) |
| Pérdida de BD | Backup automático semanal (mínimo) + 1 copia fuera de Imagina |
| Migraciones faltantes | Checklist: correr migraciones (ej. `agenda_candados`) tras cada release que toque BD |

### 5.3 Abuso y fraude

| Riesgo | Qué hacer |
|--------|-----------|
| Fuerza bruta login | Rate limit en `/auth/login` (ya existe) |
| Spam de reservas | Rate limit reservas + validación WhatsApp |
| Scraping / bots | WAF Imagina/Cloudflare en el dominio; no exponer phpMyAdmin a internet sin IP |
| Marcas que no pagan | Bloqueo por vigencia de plan (ya modelado) |
| Webhooks Wompi falsos | Validar firma/secreto de eventos |

### 5.4 Checklist semanal mínimo (operación)

1. Abrir `https://appagendamiento.onrender.com/api/estado` → `conectada: true`.
2. Entrar a `/plataforma/` y `/admin` con una marca piloto.
3. Confirmar que Resend / dominio de correo sigue verificado.
4. Revisar errores en logs de Render (5xx).
5. Verificar que el último Deploy de Imagina corresponde al commit esperado.
6. (Mensual) Restaurar un backup de BD en ambiente de prueba.

### 5.5 Checklist tras incidente

1. Rotar contraseñas BD, Render, Imagina, Resend, R2 si hubo sospecha de filtración.
2. Invalidar sesiones (rotar `CLAVE_SECRETA_SESION` implica re-login).
3. Revisar usuarios `superadmin` y admins de marca.
4. Comunicar a marcas solo si hubo exposición real de datos de clientas.

---

## 6. Qué debe tener la app para ser exitosa (producto + negocio)

1. **Onboarding en &lt; 30 minutos** (marca, servicios, enlace WhatsApp).
2. **Cobro claro** (Wompi) + renovación manual/cortesía documentada en plataforma.
3. **Soporte** con canal único (WhatsApp tuyo) y FAQ corta.
4. **Uptime percibido:** API que no duerma cuando ya cobran.
5. **Datos a salvo:** R2 + backups BD.
6. **Confianza:** SSL correcto. Recuperación de contraseña: ✅ llega (Resend, `ritualnails.store` verificado, diciembre 2026).
7. **Límite de fotos** comunicado (ej. 500) y upsell simple si aplica.
8. **Métricas:** marcas activas, % que renuevan, tickets/semana, tiempo de respuesta API.

---

## 7. Resumen ejecutivo

| Pregunta | Respuesta corta |
|----------|-----------------|
| ¿Cuánto cuesta operar al inicio? | ~50.000 – 150.000 COP/mes (magro) |
| ¿Cuántas marcas para equilibrar infra? | **4 – 7** |
| ¿Cuántas para vivir del producto? | **~30** (≈ 750.000 COP) o **~65–70** si te pagas un sueldo de 1,5M |
| ¿Las 500 fotos encarecen mucho? | No; centavos de dólar en R2 |
| ¿Qué más puede tumbar el negocio? | BD mal configurada, API dormida, sin backups, secrets filtrados, soporte sin proceso |

---

## 8. Próximos pasos recomendados

1. ~~Cerrar conexión estable Render ↔ MySQL Imagina~~ ✅ (`conectada: true`, puerto Acceso remoto `47227`, `DB_SSL=0`, IP `%`).
2. ~~Activar **Cloudflare R2**~~ ✅ (log Render: `almacenamientoImagenes: "s3"`). Fotos viejas en `/subidas/` hay que volver a subirlas. → `documentacion/almacenamiento_cloudflare_r2.md`
3. ~~Verificar dominio en Resend y recuperación de contraseña~~ ✅ (diciembre 2026: el enlace llega desde `@ritualnails.store`).
4. Backup semanal de MySQL. ← **siguiente operativo (se puede hacer ya)** ver §10
5. Pasar API a plan que **no duerma** en cuanto haya &gt; 5 marcas de pago. ← **siguiente de pago**
6. Meta comercial: **30 marcas pagando en 6–12 meses**.

---

## 9. Conexión Render ↔ MySQL Imagina (valores verificados)

Probado en diciembre 2026: la base **sí acepta** conexiones remotas con estos datos.
Si `/api/estado` dice `Connection lost` o el login da 500, casi siempre es `DB_SSL=1` o puerto incorrecto.

### En Imagina

| Dato | Valor |
|------|--------|
| Base / usuario | `agendapp-313930b14d` |
| Servidor interno (solo phpMyAdmin) | `sdb-j.hosting.stackcp.net` — **no usar en Render** |
| Acceso remoto — host | `mysql.us.stackcp.com` |
| Acceso remoto — puerto | el de la columna **Nombre de host** (verificado: `47227`; puede cambiar) |
| IPs remotas | debe existir **`%`** para ese usuario |
| SSL remoto StackCP | **No soportado** → en Render `DB_SSL=0` |

### En Render → Environment (copiar exacto)

| Key | Value |
|-----|--------|
| `DB_HOST` | `mysql.us.stackcp.com` |
| `DB_PUERTO` | *(el número tras `:` en Acceso remoto; verificado abierto: `47227`)* |
| `DB_NOMBRE` | `agendapp-313930b14d` |
| `DB_USUARIO` | `agendapp-313930b14d` |
| `DB_CONTRASENA` | la de Imagina → Bases de datos MySQL (misma fila) |
| `DB_SSL` | `0` |
| `FRONTEND_URL` | `https://ritualnails.store` |

Luego **Save, rebuild, and deploy**.

### Verificación

1. `https://appagendamiento.onrender.com/api/estado` → `"conectada": true`
2. Login `/plataforma/` con el superadmin (`saritacanosierra@gmail.com`)
3. Login marca Beauty Nails: `saritacanosierra15@gmail.com`

Si el puerto de Acceso remoto cambia, actualizar solo `DB_PUERTO` y redeploy.

---

## 10. Backup semanal de MySQL (Imagina)

La API en Render **no** guarda copia de la base. Si se borra MySQL, hay que restaurar desde un archivo `.sql`.

### Cada semana (o antes de un cambio grande)

1. Imagina → **Bases de datos MySQL** → `agendapp-313930b14d` → **Iniciar sesión** (phpMyAdmin).
2. Clic en la base a la izquierda.
3. Pestaña **Exportar**.
4. Método: **Rápido**. Formato: **SQL**.
5. **Continuar** / Exportar.
6. Guarda el archivo en el PC y una copia fuera (Drive, disco). Nombre: `agendapp-YYYY-MM-DD.sql`.
7. Conserva al menos **4 semanas**.

### Copia por empresa (ya está en la app)

En `/plataforma/` → la marca → **Guardar copia de esta empresa**. Sirve si se daña **una** marca. No sustituye el export de toda la base.

### Restaurar toda la base (solo emergencia)

En phpMyAdmin de esa misma base → **Importar** el `.sql`. Reemplaza los datos actuales.

---

*Última actualización: diciembre 2026. Ajustar cifras de hosting/dólar cuando cambien los planes reales de Imagina, Render, Resend y Cloudflare.*
