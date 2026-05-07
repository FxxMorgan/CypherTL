# Resumen de Implementación: Subida Masiva TXT

La funcionalidad de "Subida Masiva TXT" permite a los administradores arrastrar y soltar hasta 100 archivos `.txt` para crear o actualizar automáticamente múltiples capítulos de una novela.

## 📂 Archivos Modificados / Creados

### Backend
1. **`src/controllers/admin-bulk-upload.controller.js` (Nuevo)**
   - Controlador que procesa los archivos subidos en memoria.
   - Analiza el texto para extraer el número de capítulo, título y contenido.
   - Crea una transacción por cada archivo de forma independiente (si falla uno, los demás se guardan).
   - Inserta los datos en `capitulos` y `capitulo_texto`, y limpia el caché.
2. **`src/routes/admin.routes.js` (Modificado)**
   - Se importó `multer` (configurado en `memoryStorage` limitando a archivos de 5MB).
   - Se registró la ruta **antes** de la ruta de creación individual para evitar conflictos:
     `POST /novels/:novelId/chapters/bulk-txt`

### Frontend
1. **`src/pages/admin/BulkUpload.jsx` (Nuevo)**
   - Interfaz interactiva de "Drag and Drop" (arrastrar y soltar).
   - Permite cargar y remover archivos antes de subirlos.
   - Muestra indicadores de carga (spinners) y un reporte detallado al terminar (cuántos pasaron, cuántos fallaron y por qué).
2. **`src/pages/admin/ChapterList.jsx` (Modificado)**
   - Se agregó el botón **"📄 Subida Masiva TXT"** junto al de crear capítulo de novela.
3. **`src/App.jsx` (Modificado)**
   - Se agregó la ruta `/admin/series/:seriesId/chapters/bulk-upload` con `lazy loading`.

---

## 📝 Formato Esperado del TXT

El sistema utiliza un parser estricto pero sencillo. Todo archivo `.txt` debe cumplir con la siguiente estructura (mínimo 4 líneas):

```text
# Nombre de la Novela (Se le añade " - español" automáticamente en el reporte)

## Capitulo 11 - pensamientos de Chen Sixuan
El contenido del capítulo comienza en esta línea en adelante...
Puede tener saltos de línea y múltiples párrafos sin problema.
```

### Reglas de Procesamiento:
- **Línea 1**: Se extrae el nombre de la serie y se le agrega `" - español"`. *(Nota: Solo aparece en el reporte visual; en la BD el capítulo se asigna al ID de la URL).*
- **Línea 2**: Puede estar en blanco o contener texto, pero el parser recomienda dejarla libre.
- **Línea 3**: Obligatorio que inicie con `## Capitulo N - Titulo`. De aquí se extrae el **número del capítulo** y el **título real** que se guardará en la base de datos (se guarda exactamente como viene, sin el sufijo " - español").
- **Línea 4 en adelante**: Todo se considera como el cuerpo/contenido del capítulo.

---

## ⚙️ Consideraciones Técnicas

- **Reemplazos automáticos**: Si subes un capítulo con el mismo número que uno ya existente, el sistema lo actualiza (`ON DUPLICATE KEY UPDATE` / `UPDATE`) en lugar de arrojar error.
- **Header Multipart**: Se delegó la creación del *boundary* a Axios en el frontend, removiendo explícitamente el header `Content-Type` manual en `BulkUpload.jsx`. Esto previene fallos con el parser de Multer.
- **Cache**: Tras completarse el lote, la caché de Redis se purga para reflejar los nuevos capítulos de inmediato en la API pública.
