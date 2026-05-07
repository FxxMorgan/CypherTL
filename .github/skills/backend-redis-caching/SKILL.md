# Skill: Patrón Cache-Aside (Redis) para Cypher Backend

## Descripción
Esta habilidad enseña cómo implementar el patrón o bligato de caché en todas las rutas de lectura para el backend de Cypher, minimizando las llamadas la base de datos y esquivando los errores 508 en cPanel.

## Casos de Uso
- Cuando el usuario pida: "crear endpoint para devolver lista de mangas"
- Cuando el usuario pida: "crear ruta para obtener detalles del capítulo"
- Se aplica a **cualquier petición GET** hacia la base de datos MariaDB/MySQL.

## Patrón Estricto Requerido
En cada controlador o manejador de rutas GET, debes implementar exactamente la siguiente lógica:

1. **Generar Key de Caché**: Crea una clave única basada en la URL o parámetros (ej. `cypher:manga:123:caps`).
2. **Consultar Redis**: Intenta buscar la clave en Redis.
   - **Cache Hit**: Si existe, parsea el JSON y retorna la respuesta INMEDIATAMENTE. Fin de la petición.
3. **Cache Miss & DB Fallback**: Si no está en Redis, haz la consulta a MariaDB/MySQL correspondiente a la lógica original.
4. **Guardar en Caché**: Guarda el resultado JSON de MariaDB en Redis con un `EX` (TTL) sensato. 
   - El catálogo maestro: TTL ~ 1 hora
   - Detalles de un capítulo: TTL corto/medio o hasta que haya invalidación manual.
5. **Retornar**: Envía la respuesta al cliente.

## Modelo de Referencia (Express.js)
```javascript
export const getCapitulosManga = async (req, res) => {
  const { mangaId } = req.params;
  const cacheKey = `manga:${mangaId}:capitulos`;

  try {
    // 1. Intentar Redis
    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      return res.status(200).json(JSON.parse(cachedData));
    }

    // 2. Cache Miss -> Consultar BD
    const capitulos = await db.query('SELECT * FROM capitulos WHERE manga_id = ?', [mangaId]);
    
    if (!capitulos.length) {
      return res.status(404).json({ error: "Manga no encontrado" });
    }

    // 3. Guardar en Redis (Ej: 1 hr)
    await redis.set(cacheKey, JSON.stringify(capitulos), 'EX', 3600);

    // 4. Retornar JSON
    return res.status(200).json(capitulos);

  } catch (error) {
    console.error("Error obteniendo capítulos:", error);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
};
```

## Reglas Adicionales
- Nunca hacer joins masivos o queries intensivos si el resultado no va a estar en Redis por un buen tiempo.
- Al crear endpoints de tipo POST/PUT/DELETE que modifican los datos (ej: el script de Python S3 hace POST), **debes invalidar (DEL)** la caché de Redis (`cacheKey` correspondiente) en lugar de actualizarla.