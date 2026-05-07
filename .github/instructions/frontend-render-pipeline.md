# Frontend Subida Tareas (Pipeline Automático)

Cuando se estén desarrollando las vistas para renderizar los mangas y capítulos en React (o similar), es importante comprender cómo trabaja el `uploader.py` interno:
    
1. **Script:** Todos los mangas se suben a través de un Uploader en Python de forma concurrente, el cual deposita las imágenes pre-optimizadas (.webp) en nuestro CDN (Storage S3 local).
2. **Payload Esperado (Backend/Frontend):**
    - En lugar de almacenar un campo `html_content` en la DB como se hace en WordPress.
    - El Uploader va a inyectar/llamar a nuestra API Headless mediante peticiones POST con el parámetro JSON explícito `pages: [ url_1, url_2, url_3... ]` que corresponde a las rutas estáticas directas hacia el CDN.
3. **Rol del Frontend:**
    - El Frontend ya no utiliza librerías riesgosas como `dangerouslySetInnerHTML`. Recibirá simplemente un JSON array con enlaces.
    - Se debe iterar y dibujar etiquetas nativas `<img />` con `loading="lazy"` o usando componentes de Next.js `Image` en las vistas de lectura adaptables usando dicho array limpio con URLs hacia `https://cdn2.cypher.cl/manga/...`