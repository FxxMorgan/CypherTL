SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Limpiar datos existentes (opcional, comentar si quieres mantener los existentes)
-- DELETE FROM capitulo_texto;
-- DELETE FROM capitulo_assets;
-- DELETE FROM capitulos;
-- DELETE FROM series;

-- ===== SERIE 1: NOVELA =====
INSERT INTO series (slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, created_at, updated_at)
VALUES (
  'el-viajero-del-tiempo',
  'El Viajero del Tiempo',
  'novela',
  'en_emision',
  'Una novela de ciencia ficción que sigue a Alexis, un joven que descubre la capacidad de viajar a través del tiempo. Debe deshacer cambios que alteraron su línea temporal mientras lucha contra organizaciones que buscan controlar sus poderes.',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=300&fit=crop',
  '["Ciencia Ficción", "Aventura", "Misterio"]',
  'es',
  1,
  NOW(3),
  NOW(3)
);

SET @novel_id = LAST_INSERT_ID();

-- Capítulos para la novela
INSERT INTO capitulos (serie_id, numero_capitulo, numero_volumen, titulo, resumen, es_publicado, fecha_publicacion, created_at, updated_at)
VALUES
  (@novel_id, 1, 1, 'El Primer Salto', 'Alexis descubre su extraño don cuando un experimento científico sale mal en su universidad.', 1, DATE_SUB(NOW(3), INTERVAL 30 DAY), NOW(3), NOW(3)),
  (@novel_id, 2, 1, 'Consecuencias', 'Al viajar al pasado, Alexis se da cuenta de que sus acciones tienen repercusiones inesperadas.', 1, DATE_SUB(NOW(3), INTERVAL 25 DAY), NOW(3), NOW(3)),
  (@novel_id, 3, 1, 'El Perseguidor', 'Una misteriosa organización comienza a rastrear a Alexis por sus viajes temporales.', 1, DATE_SUB(NOW(3), INTERVAL 20 DAY), NOW(3), NOW(3)),
  (@novel_id, 4, 2, 'Aliados Inesperados', 'Alexis conoce a Marina, una investigadora que sabe más sobre su condición de lo que debería.', 1, DATE_SUB(NOW(3), INTERVAL 15 DAY), NOW(3), NOW(3)),
  (@novel_id, 5, 2, 'La Verdad Oculta', 'Se revelan secretos sobre el origen real de los viajes en el tiempo.', 1, DATE_SUB(NOW(3), INTERVAL 10 DAY), NOW(3), NOW(3));

-- Contenido de texto para los capítulos de la novela
INSERT INTO capitulo_texto (capitulo_id, formato, contenido, palabras, minutos_lectura, created_at, updated_at)
SELECT id, 'markdown', 
  '# El Primer Salto\n\n'
  'La noche era fría cuando Alexis entró al laboratorio de la universidad. Sus pasos resonaban en los pasillos desiertos, iluminados solo por las luces de emergencia.\n\n'
  'El experimento de fusión estaba a punto. Años de investigación, noches sin dormir, todo se resumía en esta noche.\n\n'
  '"Dr. Morrison, ¿estamos listos?" preguntó Alexis, mirando la máquina titilante.\n\n'
  'El vejez investigador asintió. "Hace treinta años que espero este momento. Si funciona..."\n\n'
  'No tuvo tiempo de terminar. El laboratorio se iluminó en un destello blanco cegador. Alexis sintió como si su cuerpo fuera desgarrado en mil pedazos, estirándose a través de una dimensión que no podía comprender.\n\n'
  'Cuando despertó, estaba tendido en el mismo laboratorio. Pero algo era diferente. Las máquinas estaban en posiciones diferentes. Había polvo en lugares que antes estaban limpios.\n\n'
  '"¿Cuánto tiempo pasó?" preguntó Alexis, levantándose lentamente.\n\n'
  'El reloj en la pared decía las 11:47 PM. Había estado inconsciente menos de un minuto.\n\n'
  'O eso pensó, hasta que vio la fecha en el calendario: 15 de Junio de 2015. Diez años atrás.\n\n',
  892, 5,
  NOW(3), NOW(3)
FROM capitulos WHERE serie_id = @novel_id AND numero_capitulo = 1 LIMIT 1;

INSERT INTO capitulo_texto (capitulo_id, formato, contenido, palabras, minutos_lectura, created_at, updated_at)
SELECT id, 'markdown',
  '# Consecuencias\n\n'
  'Alexis caminaba por las calles que conocía tan bien, pero todo era extraño. Los autos eran más antiguos. La gente se vestía diferente. Los teléfonos inteligentes en sus manos eran primitivos comparados a lo que recordaba.\n\n'
  'Diez años atrás. Imposible.\n\n'
  'Encontró un internet café abierto las 24 horas y entró. Con manos temblorosas, buscó noticias. El mundo parecía el mismo, pero había detalles diferentes. Políticos desconocidos. Películas que no recordaba. Peor aún, algunas películas que sí recordaba aún no habían sido lanzadas.\n\n'
  'Fue entonces cuando Alexis entendió el verdadero horror de la situación: ¿Y si él no era el primero? ¿Y si este era el mundo correcto, y el que recordaba era la anomalía?\n\n'
  'La pantalla parpadeó. Noticias sobre un joven científico que fue encontrado en el laboratorio de la universidad, sin pulso. Declarado muerto a la llegada de la ambulancia.\n\n'
  'La foto en el artículo lo dejó sin respiración. Era su propio rostro. La fecha: hace diez años.\n\n',
  456, 3,
  NOW(3), NOW(3)
FROM capitulos WHERE serie_id = @novel_id AND numero_capitulo = 2 LIMIT 1;

-- ===== SERIE 2: MANGA =====
INSERT INTO series (slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, created_at, updated_at)
VALUES (
  'espadas-de-luz',
  'Espadas de Luz',
  'manga',
  'en_emision',
  'En un mundo donde la magia y la tecnología coexisten, Kuro es un joven maestro espadachín que descubre un antiguo arte que puede canalizar la energía cósmica. Su destino lo enfrentará contra fuerzas oscuras que buscan destruir el equilibrio del mundo.',
  'https://images.unsplash.com/photo-1526243741027-444110adaf2e?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1491246558033-eeca81d25f2f?w=1200&h=300&fit=crop',
  '["Acción", "Fantasía", "Aventura"]',
  'es',
  1,
  NOW(3),
  NOW(3)
);

SET @manga_id = LAST_INSERT_ID();

INSERT INTO capitulos (serie_id, numero_capitulo, numero_volumen, titulo, resumen, es_publicado, fecha_publicacion, created_at, updated_at)
VALUES
  (@manga_id, 1, 1, 'El Renacimiento', 'Kuro despierta sus poderes ocultos después de un encuentro con un misterioso viajero.', 1, DATE_SUB(NOW(3), INTERVAL 28 DAY), NOW(3), NOW(3)),
  (@manga_id, 2, 1, 'Entrenamiento Brutal', 'Bajo la tutela del maestro Tenshi, Kuro aprende los fundamentos del arte olvidado.', 1, DATE_SUB(NOW(3), INTERVAL 21 DAY), NOW(3), NOW(3)),
  (@manga_id, 3, 1, 'Los Enemigos Oscuros', 'Aparecen criaturas de shadow que buscan destruir a todos los que conocen el antiguo arte.', 1, DATE_SUB(NOW(3), INTERVAL 14 DAY), NOW(3), NOW(3)),
  (@manga_id, 4, 2, 'Alianza Inesperada', 'Yuki, una hechicera, se une a Kuro para enfrentar la amenaza que crece.', 1, DATE_SUB(NOW(3), INTERVAL 7 DAY), NOW(3), NOW(3));

-- Assets para el manga (imágenes de páginas)
INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion, mime_type, ancho, alto, created_at)
SELECT id, 'imagen', 
  CONCAT('https://images.unsplash.com/photo-1606401543149-81e4de20ba3c?w=600&h=900&fit=crop&t=', FLOOR(RAND()*10000)),
  1, 'image/jpeg', 600, 900, NOW(3)
FROM capitulos WHERE serie_id = @manga_id AND numero_capitulo = 1 LIMIT 1;

INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion, mime_type, ancho, alto, created_at)
SELECT id, 'imagen',
  CONCAT('https://images.unsplash.com/photo-1538545181-fae8f2f49c6d?w=600&h=900&fit=crop&t=', FLOOR(RAND()*10000)),
  2, 'image/jpeg', 600, 900, NOW(3)
FROM capitulos WHERE serie_id = @manga_id AND numero_capitulo = 1 LIMIT 1;

-- ===== SERIE 3: ANIME =====
INSERT INTO series (slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, created_at, updated_at)
VALUES (
  'corazones-en-la-nieve',
  'Corazones en la Nieve',
  'anime',
  'en_emision',
  'Una historia de romance y amistad ambientada en una pequeña ciudad de montaña. Yuki y Haruto deben superar sus diferencias y sus miedos para descubrir si existe algo más profundo entre ellos durante el invierno más frío que jamás hayan vivido.',
  'https://images.unsplash.com/photo-1578375050582-246e147e60f0?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=300&fit=crop',
  '["Romance", "Slice of Life", "Drama"]',
  'es',
  1,
  NOW(3),
  NOW(3)
);

SET @anime_id = LAST_INSERT_ID();

INSERT INTO capitulos (serie_id, numero_capitulo, numero_volumen, titulo, resumen, es_publicado, fecha_publicacion, created_at, updated_at)
VALUES
  (@anime_id, 1, 1, 'El Primer Encuentro', 'Yuki llega a la ciudad de montaña y se encuentra accidentalmente con Haruto en la nieve.', 1, DATE_SUB(NOW(3), INTERVAL 22 DAY), NOW(3), NOW(3)),
  (@anime_id, 2, 1, 'Bajo el Cielo Estrellado', 'Ambos jóvenes comparten historias de sus pasados mientras contemplan las estrellas.', 1, DATE_SUB(NOW(3), INTERVAL 15 DAY), NOW(3), NOW(3)),
  (@anime_id, 3, 1, 'La Verdad Duele', 'Secretos son revelados que podrían cambiar su relación para siempre.', 1, DATE_SUB(NOW(3), INTERVAL 8 DAY), NOW(3), NOW(3)),
  (@anime_id, 4, 2, 'Reunión en Primavera', 'Cuando la nieve se derrite, ambos deben decidir si sus sentimientos pueden perdurar.', 1, DATE_SUB(NOW(3), INTERVAL 1 DAY), NOW(3), NOW(3));

-- Assets para el anime (imágenes de portadas de episodios)
INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion, mime_type, ancho, alto, created_at)
SELECT id, 'thumbnail',
  'https://images.unsplash.com/photo-1533004238206-e1400ad617b1?w=1280&h=720&fit=crop',
  1, 'image/jpeg', 1280, 720, NOW(3)
FROM capitulos WHERE serie_id = @anime_id AND numero_capitulo = 1 LIMIT 1;

SET FOREIGN_KEY_CHECKS = 1;
