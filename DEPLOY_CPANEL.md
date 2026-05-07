# Guía de Despliegue: CypherTL en cPanel (Hosting Compartido)

Esta guía detalla paso a paso cómo subir el proyecto CypherTL a tu hosting compartido utilizando cPanel. Como cPanel no utiliza Docker, debemos desplegar el frontend (sitio estático) y el backend (App de Node.js) por separado.

---

## 1. Preparar la Base de Datos

1. Ingresa a tu cPanel y ve a la sección **Bases de Datos MySQL** (o MySQL Databases).
2. **Crea una nueva base de datos**, por ejemplo `cyphercl_db`.
3. **Crea un nuevo usuario de base de datos** (ej: `cyphercl_user`) y asóciale una contraseña segura.
4. **Asocia el usuario a la base de datos** y otórgale todos los privilegios (ALL PRIVILEGES).
5. Ve a **phpMyAdmin** en cPanel, selecciona la base de datos recién creada y exporta/importa las tablas de tu entorno local (haciendo un Dump de tu MariaDB local e importándolo allí).

---

## 2. Preparar y Subir el Frontend

El frontend desarrollado en React (Vite) no necesita un servidor Node.js para funcionar, solo requiere un servidor web (Apache/LiteSpeed) que sirva archivos estáticos.

### Paso A: Compilar el proyecto en tu PC local
1. Abre el archivo `frontend/.env` en tu computadora.
2. Configura la URL de tu API para producción. Para cPanel con “Setup Node.js App” montado en `/api`, lo recomendado es **usar una ruta relativa** para que quede en el mismo origen (sin CORS) bajo `cypher.cl`:
   ```env
   VITE_API_URL=/api/v1
   ```
   *(Si decides montar la API en otra ruta o subdominio, ajusta este valor acorde.)*
3. Abre una terminal en la carpeta `frontend` y ejecuta:
   ```bash
   npm run build
   ```
4. Se generará una carpeta llamada `dist`. Entra a la carpeta `dist` y comprime todos los archivos en un `.zip`.

### Paso B: Subir a cPanel
1. En cPanel, ve al **Administrador de Archivos** (File Manager).
2. Entra a la carpeta `public_html` (la raíz de tu dominio web).
3. Sube el `.zip` que creaste con el `dist` y extráelo dentro de `public_html`.
4. **¡Importante!** Crea o edita un archivo llamado `.htaccess` en `public_html` y añade el siguiente código para que las rutas de React funcionen (React Router no arroje error 404):

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

---

## 3. Desplegar el Backend (Node.js App)

Para esto, tu hosting debe soportar Node.js (usualmente a través de Phusion Passenger / Setup Node.js App).

### Paso A: Preparar la App en cPanel
1. En cPanel, busca la sección **Setup Node.js App**.
2. Haz clic en **Create Application** (Crear Aplicación).
3. Configura lo siguiente:
   - **Node.js version**: Selecciona la `20.20`
   - **Application mode**: `Production`.
   - **Application root**: Escribe `backend` (esto creará una carpeta fuera de public_html, más seguro).
   - **Application URL**: Selecciona tu dominio **`cypher.cl`** y escribe en el subdirectorio **`api`** (quedará `https://cypher.cl/api`).
   - **Application startup file**: `src/server.js`
4. Haz clic en **Create** y copia el comando virtualenv que te mostrará arriba.

### Paso B: Subir los Archivos del Backend
1. En tu PC local, ve a la carpeta `backend`. Selecciona todos los archivos y carpetas (excepto `node_modules`) y mételos en un `.zip`.
2. En el **Administrador de Archivos** de cPanel, ve a la carpeta `backend`.
3. Sube el `.zip` y extráelo ahí.

source /home/caktevsq/nodevenv/backend/20/bin/activate && cd /home/caktevsq/backend

### Paso C: Archivo `.env` de Producción
Crea o edita el archivo `.env` en la carpeta `backend` del cPanel:
```env

PORT=3001
NODE_ENV=development
API_TOKEN=

ALLOWED_ORIGINS=https://cypher.cl,https://www.cypher.cl,http://localhost,http://127.0.0.1,http://10.66.66.2

DB_HOST=mariadb
DB_PORT=3306
DB_USER=caktevsq_cypher
DB_PASSWORD=78411973aA.-@#
DB_NAME=caktevsq_cypher
DB_CONNECTION_LIMIT=8

REDIS_HOST=redis
REDIS_PORT=41857
REDIS_PASSWORD=HvzwDA7VCdVLM6RfNgI
REDIS_DB=0
REDIS_KEY_PREFIX=cypher:

# CORS (si usas VITE_API_URL=/api/v1 en el mismo dominio, normalmente ni lo necesitarás,
# pero se recomienda dejarlo restringido igual)
ALLOWED_ORIGINS=https://cypher.cl

# Redis (cPanel)
# En cPanel normalmente te entregan IP/PORT/PASSWORD. Usa esos datos tal cual:
REDIS_HOST=127.0.0.1
REDIS_PORT=41857
REDIS_PASSWORD=HvzwDA7VCdVLM6RfNgI
# Opcional (por defecto 0):
REDIS_DB=0

# Alternativas (si tu hosting lo entrega así):
# - URL:
# REDIS_URL=redis://:PASSWORD@HOST:PORT/0
# - Socket:
# REDIS_SOCKET_PATH=/path/to/redis.sock

JWT_SECRET=super_secret_production_key_aqui
```

> Nota sobre `PORT`: en **Setup Node.js App**, Passenger suele inyectar automáticamente la variable `PORT`.  
> Por eso es mejor **no fijarla** en tu `.env` a menos que tu hosting te lo pida explícitamente.

### Paso D: Instalar Dependencias y Arrancar
1. Vuelve a **Setup Node.js App**, entra a tu App y haz clic en **Run NPM Install**.
2. Una vez finalizado, haz clic en **Restart**.

### Paso E: Verificación rápida
- **Health check**: abre `https://cypher.cl/api/health` y confirma que `ok` sea `true` (DB y Redis en verde).
- **API base**: prueba un endpoint público, por ejemplo `https://cypher.cl/api/v1/mangas` (debe responder JSON, aunque sea vacío).

---

## 4. Gestión de Redis
Tu cPanel ofrece Redis, así que úsalo primero.

Si por alguna razón Redis no está disponible, el backend **arranca igual** y simplemente seguirá sin caché (ver logs `[boot] Redis no disponible...`).

Alternativas si no tienes Redis en el hosting:
1. **Redis en la Nube (Upstash)**: usa `REDIS_URL=...`.
2. **Servidor Local (Garage)**: expón Redis y configura `REDIS_HOST/REDIS_PORT` (y `REDIS_PASSWORD` si aplica).

---

## 5. Solución de Problemas
- **Error 503 en `/api`**: Revisa `stderr.log` en la carpeta `backend`.
- **Error 404 al recargar el frontend**: Falta o está mal configurado el archivo `.htaccess`.
- **Las imágenes (portadas/avatars) dan 404 (`/uploads/*.jpg`)**:
  - El backend sirve archivos desde **`/uploads`** leyendo la carpeta **`backend/uploads/`** (ruta real: `process.cwd()/uploads`).
  - En cPanel debes **asegurarte de que exista la carpeta `uploads` dentro de `backend/`** y que tenga permisos de lectura/escritura para el usuario de la app.
  - Si vienes de otro servidor/instancia, **copia tu carpeta `uploads/` antigua** al nuevo `backend/uploads/` o volverás a ver 404 en portadas existentes.
   - Verifica abriendo una imagen directamente: `https://cypher.cl/api/uploads/<archivo>.jpg`.
