# Cypher: Plataforma de Lectura de Novelas y Mangas

## Resumen del Proyecto
Cypher es una plataforma personalizada para la lectura de novelas web, mangas y visualizacion de anime. El objetivo principal es ofrecer un sistema Headless propio, altamente optimizado para un entorno hibrido: backend centralizado para la logica web, base de datos MariaDB, cache con Redis y un almacenamiento S3 local (Garage) para el alojamiento pesado de medios.

## Arquitectura de Infraestructura
El sistema se divide en cuatro pilares principales, diseñados para garantizar la escalabilidad y velocidad de carga.

### Frontend
- **Tecnologia**: React con Vite.
- **Estrategia (Client-Side Rendering)**: Todo el renderizado de datos y consumo de la API se hace en el navegador del cliente para reducir la carga del servidor y aprovechar el Nginx interno.
- **Estilos**: Tailwind CSS con un motor de temas personalizados basado en variables CSS puras.
- **Renderizado Markdown**: Integracion con `@uiw/react-md-editor` para la edicion y `marked` para el renderizado de novelas con soporte completo para Markdown.

### Backend / API
- **Tecnologia**: Node.js (Express).
- **Cache (Obligatorio)**: Rutas criticas de lectura y metadatos se mantienen cacheadas en Redis para minimizar la carga de la base de datos relacional y acelerar la respuesta de la API.
- **Arquitectura**: Logica desacoplada. El backend actua estrictamente como una API RESTful entregando JSON, permitiendo el despliegue separado del frontend.

### Base de Datos
- **Motor**: MariaDB.
- **Uso**: Almacenamiento relacional ligero, incluyendo usuarios con RBAC (superadmin, admin, editor, scan member), progreso de lectura, metadatos de obras, lista de capitulos, perfiles extendidos y motor de insignias.

### Almacenamiento y CDN
- **Tecnologia**: Sistema S3-compatible (Garage) para el hospedaje de contenido pesado (imagenes de manga, archivos de video).
- **Enrutamiento**: Proxy inverso con Cloudflare Tunnels para exponer el almacenamiento a traves de subdominios, liberando al servidor web principal de la carga de ancho de banda.

## Funcionalidades Actuales (MVP)

### Gestión de Contenido Multi-Formato
- **Novelas**: Lector con soporte para saltos de linea, negritas, encabezados y formato enriquecido via Markdown.
- **Manga / Webtoon**: Visor de imagenes con soporte para paginacion o lectura vertical tipo scroll.
- **Anime**: Integracion de reproductor de video para enlaces alojados remotamente.

### Panel Administrativo y Moderacion
- **Dashboard Analitico**: Metricas de crecimiento, actividad reciente y estado del servidor.
- **Gestion de Series y Capitulos**: CRUD completo para todas las obras del sistema.
- **Flujo de Aprobacion**: Los capitulos o series creados por grupos de Scan entran a una cola de moderacion para su aprobacion o rechazo (soft-delete).

### Sistema de Scanlation (Scans)
- **Grupos Independientes**: Creacion de perfiles de grupos de traduccion.
- **Manejo de Roles**: Roles internos de scan (owner, editor, member) para gestion de permisos.
- **Dashboard Propio**: Panel privado para los Scans donde pueden postular proyectos, gestionar sus series y utilizar el editor WYSIWYG de Markdown para subir capitulos.

### Interaccion Social y UX
- **Motor de Comentarios Anidados**: Posibilidad de responder, dar like y reportar comentarios.
- **Motor de Insignias (Badges)**: Logros automatizados que los usuarios pueden ganar por actividad (ej. "Comentarista") y equipar en sus perfiles.
- **Perfiles Publicos**: Exhibidor de obras favoritas, muro de comentarios, personalizacion de biografia.
- **Sistema de Temas**: Soporte para Light, Dark y System mode, con memoria de eleccion en base de datos.
- **Favoritos y Seguimiento**: Funcionalidad de marcadores para guardar el progreso en las series.

## Entorno de Desarrollo (Docker)

El proyecto esta completamente contenerizado para un desarrollo local identico a produccion.

### Requisitos
- Docker
- Docker Compose

### Levantar el Entorno
Ejecuta el siguiente comando en la raiz del proyecto para levantar Nginx, Node.js, MariaDB y Redis simultaneamente:

```bash
docker-compose up -d --build
```

- **Frontend**: http://localhost (Puerto 80 proxy-pass)
- **Backend API**: http://localhost:3001
- **Base de Datos**: Puerto 3306
- **Redis**: Puerto 6379

### Variables de Entorno (.env)
Se deben definir los siguientes valores para desarrollo:

#### Frontend (`frontend/.env`)
```env
VITE_API_URL=/v1
```
*(Nota: El uso de rutas relativas permite que el frontend funcione desde cualquier IP gracias al proxy Nginx).*

#### Backend (`backend/.env`)
```env
PORT=3001
DB_HOST=mariadb
DB_USER=cypher_user
DB_PASSWORD=change_me
DB_NAME=cypher_db
REDIS_HOST=redis
REDIS_PORT=6379
JWT_SECRET=super_secret_dev_key
ALLOWED_ORIGINS=http://localhost,http://127.0.0.1
```