# 🎬 GUÍA RÁPIDA: Desplegar CypherTL en Docker

## ⚡ 3 pasos para poner en marcha

### Paso 1: Abre PowerShell o CMD en Windows

```
cd d:\Programacion\CypherTL
```

### Paso 2: Ejecuta el deploy

**Opción A - Automático (Recomendado):**
```
.\deploy.bat
```
Luego selecciona opción `1` para "Iniciar servicios"

**Opción B - Manual:**
```
docker-compose up -d
```

### Paso 3: Espera y accede

Espera 2-3 minutos mientras Docker descarga imágenes y compila.

Luego abre en tu navegador:
- **Frontend**: http://localhost
- **API**: http://localhost:3001/v1
- **Base de Datos**: localhost:3306 (usuario: `cypher_user`, contraseña: `change_me`)

---

## 📊 ¿Qué se despliega?

| Servicio | Puerto | Función |
|----------|--------|---------|
| **Frontend** | 80 | React + Nginx - La interfaz web |
| **Backend** | 3001 | API Node.js/Express |
| **MariaDB** | 3306 | Base de datos MySQL |
| **Redis** | 6379 | Cache en memoria |

---

## 📱 Datos de Prueba Incluidos

La BD viene pre-cargada con **3 series de ejemplo**:

1. **"El Viajero del Tiempo"** (Novela)
   - 5 capítulos de ciencia ficción
   - Contenido de ejemplo completo

2. **"Espadas de Luz"** (Manga)
   - 4 capítulos de acción/fantasía
   - Imágenes de ejemplo

3. **"Corazones en la Nieve"** (Anime)
   - 4 capítulos de romance
   - Thumbnails de episodios

---

## 🛠️ Comandos Útiles

```bash
# Ver estado de todos los servicios
docker-compose ps

# Ver logs de un servicio (reemplaza 'frontend' con backend/mariadb/redis)
docker-compose logs -f frontend

# Detener sin eliminar datos
docker-compose stop

# Reiniciar un servicio
docker-compose restart frontend

# Detener y eliminar contenedores (pero mantiene datos)
docker-compose down

# Limpiar TODO (elimina contenedores, volúmenes e imágenes)
docker-compose down -v
docker rmi cypher_backend cypher_frontend
```

---

## ✅ Verificar que funciona

### Opción 1: Desde el navegador
- Abre http://localhost
- Deberías ver la página de inicio con las series de ejemplo

### Opción 2: Desde la terminal
```bash
# Probar API
curl http://localhost:3001/v1/mangas

# Probar BD
docker-compose exec mariadb mysql -u cypher_user -pchange_me cypher_db -e "SELECT COUNT(*) FROM series;"
```

---

## 🐛 Solución de Problemas

**P: Error "No such file or directory"**
```
Asegúrate de ejecutar los comandos desde la carpeta:
d:\Programacion\CypherTL
```

**P: Puerto 80 ya está en uso**
```
Cambia el puerto en docker-compose.yml:
ports:
  - "8080:80"  # Ahora accede a http://localhost:8080
```

**P: MariaDB no inicia**
```
docker-compose down -v
docker-compose up -d mariadb
docker-compose logs -f mariadb
```

**P: Frontend ve error "No se pudo conectar a API"**
```
1. Verifica que backend está corriendo: docker-compose ps
2. Reinicia frontend: docker-compose restart frontend
```

---

## 📚 Documentación Completa

Ver [DOCKER_DEPLOYMENT.md](DOCKER_DEPLOYMENT.md) para más opciones y detalles técnicos.

---

## 🎯 Próximos Pasos

Una vez que todo está corriendo:

1. **Explora el catálogo** en http://localhost
2. **Prueba un lector** haciendo click en una serie
3. **Accede al admin** (ruta: http://localhost/login -> ingresa como superadmin y elige "Ir al Admin Panel" en tu perfil).
4. **Verifica los datos** en la BD

---

## 💡 Tip Pro

Para **rebuildear solo frontend** después de cambios de código:
```bash
docker-compose up -d --build frontend
```

Para **ver logs en tiempo real**:
```bash
docker-compose logs -f
```

Para **hacer backup de la BD**:
```bash
docker-compose exec -T mariadb mysqldump -u cypher_user -pchange_me cypher_db > backup.sql
```

---

**¿Problemas?** Revisa los logs: `docker-compose logs -f`
