# 🚀 Despliegue con Docker - CypherTL

Este documento describe cómo desplegar la aplicación CypherTL usando Docker.

## 📋 Requisitos Previos

- Docker instalado (versión 20.10+)
- Docker Compose instalado (versión 1.29+)
- Al menos 2GB de RAM disponible

## 🎯 Servicios Incluidos

La composición de Docker incluye:

1. **MariaDB 10.11** - Base de datos principal (Puerto 3306)
2. **Redis 7** - Cache en memoria (Puerto 6379)
3. **Backend** - API Node.js/Express (Puerto 3001)
4. **Frontend** - React + Nginx (Puerto 80)

## 🚀 Cómo Desplegar

### Opción 1: Despliegue Rápido (Recomendado)

```bash
# En el directorio raíz del proyecto (donde está docker-compose.yml)
docker-compose up -d
```

El sistema tardará entre 2-5 minutos en estar completamente listo (compilar y descargar imágenes).

### Opción 2: Despliegue con Reconstrucción

```bash
# Reconstruir todas las imágenes
docker-compose up -d --build
```

### Opción 3: Despliegue Paso a Paso

```bash
# Iniciar solo la base de datos
docker-compose up -d mariadb redis

# Esperar a que MariaDB esté listo (10-15 segundos)
docker-compose logs -f mariadb

# Iniciar backend
docker-compose up -d backend

# Esperar a que backend esté listo
docker-compose logs -f backend

# Finalmente, iniciar frontend
docker-compose up -d frontend
```

## 🌐 Acceso a la Aplicación

Una vez que los contenedores estén corriendo:

- **Frontend**: http://localhost
- **API Backend**: http://localhost:3001/v1
- **Base de Datos**: localhost:3306 (usuario: `cypher_user`, contraseña: `change_me`)
- **Redis**: localhost:6379

## 📝 Datos de Prueba

La base de datos se pre-carga automáticamente con:

- **3 Series de ejemplo**:
  - "El Viajero del Tiempo" (Novela de Ciencia Ficción)
  - "Espadas de Luz" (Manga de Acción/Fantasía)
  - "Corazones en la Nieve" (Anime de Romance)
- **5 capítulos por serie** con contenido y assets de ejemplo

## 📊 Monitoreo

### Ver logs de todos los servicios
```bash
docker-compose logs -f
```

### Ver logs de un servicio específico
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mariadb
```

### Ver estado de los contenedores
```bash
docker-compose ps
```

## 🛑 Detener los Servicios

```bash
# Detener pero mantener los datos
docker-compose stop

# Detener y eliminar contenedores (mantiene datos en volúmenes)
docker-compose down

# Detener y eliminar TODO (incluyendo datos)
docker-compose down -v
```

## 🔄 Reconstruir Servicios Individuales

```bash
# Reconstruir solo frontend
docker-compose up -d --build frontend

# Reconstruir solo backend
docker-compose up -d --build backend
```

## 🐛 Solución de Problemas

### Frontend muestra error de conexión a API

```bash
# Verificar que backend está corriendo
docker-compose logs backend

# Reiniciar frontend
docker-compose restart frontend
```

### MariaDB no inicia

```bash
# Ver logs completos
docker-compose logs mariadb

# Eliminar volumen de datos y reiniciar
docker-compose down -v
docker-compose up -d mariadb
```

### Limpiar todo y empezar de nuevo

```bash
# Eliminar contenedores, volúmenes e imágenes
docker-compose down -v
docker rmi cypher-backend cypher-frontend

# Reiniciar
docker-compose up -d --build
```

## 🔐 Cambiar Contraseñas

Editar `docker-compose.yml` antes de ejecutar por primera vez:

```yaml
environment:
  MYSQL_ROOT_PASSWORD: tu_nueva_contraseña_root
  MYSQL_PASSWORD: tu_nueva_contraseña_usuario
```

## 📦 Variables de Entorno Importantes

Para el frontend en producción, la URL de la API se configura en nginx.conf:
```
proxy_pass http://backend:3001/v1/;
```

## 🎨 Build Optimizado

El Dockerfile del frontend usa multi-stage build:
1. **Stage 1**: Compila React con Vite
2. **Stage 2**: Sirve archivos estáticos con Nginx

Esto resulta en imágenes más pequeñas (~50MB vs ~500MB con Node).

## 📱 Verificación de Conectividad

```bash
# Desde dentro del contenedor de frontend
docker-compose exec frontend wget -O- http://backend:3001/v1/mangas

# Desde tu máquina
curl http://localhost:3001/v1/mangas
```

## 💾 Backup de Base de Datos

```bash
# Hacer backup de MariaDB
docker-compose exec mariadb mysqldump -u cypher_user -pchange_me cypher_db > backup.sql

# Restaurar backup
docker-compose exec -T mariadb mysql -u cypher_user -pchange_me cypher_db < backup.sql
```

---

**¿Necesitas ayuda?** Revisa los logs: `docker-compose logs -f`
