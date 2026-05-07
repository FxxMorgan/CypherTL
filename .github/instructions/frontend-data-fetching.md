# Instrucciones de Fetching de Datos para Frontend

Este documento define el estándar a seguir al crear llamadas a la API en el frontend de Cypher.

## Reglas Críticas
1. **Cero SSR (Server-Side Rendering)**: El frontend está desplegado estáticamente en un hosting compartido (`public_html/`). Nunca sugieras ni utilices métodos como `getServerSideProps` en Next.js. Todo debe renderizarse en el cliente (Client-Side Rendering) tras descargar los estáticos HTML/JS.
2. **Caché Local Estricta**: Para reducir la carga sobre el backend de cPanel y evitar superar el límite de 30 Entry Processes, **todas las peticiones GET transversales deben estar fuertemente cacheadas en el cliente**. 
   - Utiliza librerías como **SWR** o **Act Query** (con `stale-while-revalidate`).
   - Ajusta los tiempos de caché (`dedupingInterval`, `revalidateOnFocus`, etc.) para evitar llamadas innecesarias a la misma ruta durante la navegación del usuario.
3. **Manejo de Errores Silencioso**: En caso de que el backend devuelva un error 508 (Process Limit) o 503, el frontend debe manejar el error silenciosamente (mostrar un skeleton o un mensaje amigable de "Cargando...") y opcionalmente reintentar con backoff exponencial.
4. **URLs Absolutas de Medios**: La base de datos devuelve las URLs absolutas hacia nuestro CDN en S3 (`https://cdn2.cypher.cl/...`). El frontend NO debe prefijarlas ni modificarlas. Simplemente pásalas al tag `<img>`, `<video>` o al reproductor `Plyr.io`.

## Ejemplo Recomendado (React + SWR)
```javascript
import useSWR from 'swr';

const fetcher = (...args) => fetch(...args).then(res => res.json());

export function useCapitulo(mangaId, capituloId) {
  const { data, error, isLoading } = useSWR(
    `/api/v1/mangas/${mangaId}/capitulos/${capituloId}`,
    fetcher,
    {
      revalidateOnFocus: false, // Evitar refetch innecesario al cambiar de pestaña
      dedupingInterval: 60000, // Mantener en memoria 60 segundos mínimo
    }
  );

  return { capitulo: data, error, isLoading };
}
```