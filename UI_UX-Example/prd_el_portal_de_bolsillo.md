# PRD: El Portal de Bolsillo - Plataforma de Lectura Inmersiva

## 1. Visión del Proyecto
**Nombre del Producto:** El Portal de Bolsillo
**Norte Creativo:** "Lienzo Inmersivo"
**Propósito:** Crear una plataforma digital premium para el consumo de manga, novelas ligeras y anime que emule la experiencia de una galería de arte moderna. El diseño prioriza la tranquilidad, el enfoque editorial y la eliminación de ruido visual.

---

## 2. Dirección de Arte y UX
### 2.1 Estética "Cinematográfica y Focalizada"
- **Entorno:** Light Mode elegante. Se prohíbe el uso de negro puro (#000000) para evitar la fatiga visual.
- **Espacio Negativo:** Uso generoso de márgenes anchos, inspirados en los libros físicos impresos de alta calidad.
- **Regla de "Cero Líneas":** Prohibido el uso de bordes de 1px. La jerarquía se establece mediante:
    - Cambios tonales sutiles en el fondo.
    - Sombras amplias y difusas (4% de opacidad).
    - Capas de profundidad (tarjetas blancas sobre fondo crema).

### 2.2 Materiales y Efectos
- **Glassmorfismo (Efecto Cristal):** Reservado exclusivamente para elementos flotantes (TopAppBar, menús de lectura y modales).
    - Especificaciones: 40% opacidad blanca, 32px de backdrop-blur, borde blanco semitransparente (1px).

---

## 3. Especificaciones de Diseño (Tokens)
- **Fondo Principal (Surface):** `#FCFBF8` (Crema cálido).
- **Fondo de Apoyo (Surface-Dim):** `#F5F4F0` (Gris crema).
- **Contenedores (Surface-Lowest):** `#FFFFFF` (Blanco puro).
- **Color de Acento (Primary):** `#4338CA` (Índigo profundo).
- **Tipografía UI:** Inter (Limpia, geométrica).
- **Tipografía de Lectura:** Merriweather / Lora (Serif editorial).

---

## 4. Requisitos Funcionales por Módulo

### 4.1 Biblioteca y Exploración
- Barra de búsqueda flotante con glassmorfismo.
- Cuadrícula editorial de obras con proporción 2:3.
- Sistema de filtros por tags y categorías (Manga, Novelas, Anime) integrados mediante espaciado, no líneas.

### 4.2 Experiencia de Lectura (Novelas y Manga)
- **Modos de Lectura:** 
    - Manga: Vista dual (doble página) en escritorio.
    - Webtoon: Scroll vertical continuo sin cortes.
- **Personalización:** Ajuste de tamaño de fuente, selección de tipografía y brillo mediante barra de herramientas flotante.
- **Comentarios:** Caja de comentarios integrada al final del contenido con diseño de cristal.

### 4.3 Reproductor de Anime
- Entorno oscuro focalizado para el video.
- Lista de episodios limpia, con miniaturas en alta resolución y metadatos sutiles.

### 4.4 Panel de Administración
- Gestión centralizada de obras.
- Visualización de métricas de lectura y comunidad.
- Flujo de carga de nuevos capítulos optimizado.

---

## 5. Accesibilidad y Rendimiento
- **Ratio de Contraste:** Mínimo 4.5:1 para legibilidad.
- **Prioridad Mobile First:** Navegación optimizada para uso a una mano.
- **Imágenes:** Uso de portadas en alta resolución para mantener la calidad visual de la "galería".

---

## 6. Mapa del Sitio (Screens Generadas)
1. Landing Page (Enfoque General y Editorial).
2. Biblioteca General con Filtros.
3. Vista de Detalles de Obra.
4. Lector de Novelas (Escritorio/Móvil).
5. Lector de Manga/Webtoon (Escritorio/Móvil).
6. Reproductor de Anime.
7. Dashboard de Administración.