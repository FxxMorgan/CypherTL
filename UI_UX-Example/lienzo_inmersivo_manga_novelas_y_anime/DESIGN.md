---
name: Lienzo Inmersivo (Manga, Novelas y Anime)
colors:
  surface: '#FCFBF8'
  surface-dim: '#dcd8e4'
  surface-bright: '#fcf8ff'
  surface-container-lowest: '#FFFFFF'
  surface-container-low: '#F5F4F0'
  surface-container: '#f0ecf8'
  surface-container-high: '#eae6f3'
  surface-container-highest: '#e4e1ed'
  on-surface: '#1E293B'
  on-surface-variant: '#334155'
  inverse-surface: '#302f39'
  inverse-on-surface: '#f3effb'
  outline: '#777586'
  outline-variant: '#c7c4d7'
  surface-tint: '#5148d7'
  primary: '#2a14b4'
  on-primary: '#ffffff'
  primary-container: '#4338ca'
  on-primary-container: '#c1beff'
  inverse-primary: '#c3c0ff'
  secondary: '#ba0035'
  on-secondary: '#ffffff'
  secondary-container: '#e21e49'
  on-secondary-container: '#fffbff'
  tertiary: '#692400'
  on-tertiary: '#ffffff'
  tertiary-container: '#8f3400'
  on-tertiary-container: '#ffb393'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e3dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#100069'
  on-primary-fixed-variant: '#372abf'
  secondary-fixed: '#ffdada'
  secondary-fixed-dim: '#ffb3b6'
  on-secondary-fixed: '#40000c'
  on-secondary-fixed-variant: '#920028'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb597'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#fcf8ff'
  on-background: '#1b1b23'
  surface-variant: '#e4e1ed'
  glass-bg: rgba(255, 255, 255, 0.4)
  glass-border: rgba(255, 255, 255, 0.3)
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Newsreader
    fontSize: 20px
    fontWeight: '400'
    lineHeight: 32px
  body-md:
    fontFamily: Newsreader
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.01em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 64px
---

Documento de Sistema de Diseño: Lienzo Inmersivo (Manga, Novelas y Anime)
1. Visión General y Norte Creativo
Norte Creativo: "El Portal de Bolsillo"
Este sistema de diseño se aleja de las bibliotecas digitales desordenadas y abrumadoras, abrazando una estética "Cinematográfica y Focalizada". Nuestro objetivo es transportar al usuario a otro mundo desde el primer segundo. La interfaz debe sentirse como un cine oscuro o una habitación de lectura silenciosa: el entorno desaparece y la historia toma el control.
Rompemos el molde tradicional al establecer una paleta clara y cremosa como base del diseño (Light Mode elegante), potenciada con efectos de cristal (glassmorfismo) para crear un espacio que respira. Las portadas de los mangas y los fotogramas del anime son los verdaderos héroes. La UI está diseñada para sesiones largas, garantizando que pasar de un capítulo a otro o ajustar el tamaño de la letra en una novela web sea fluido, sin distracciones visuales.
2. Colores: Una Paleta para la Inmersión
Nuestra paleta se basa en la elegancia y la limpieza visual. Usamos tonos crema cálidos y blancos puros como base, creando un lienzo sofisticado donde los colores del arte (portadas y anime) son los que realmente resaltan.
La Regla del "Cero Líneas"
Instrucción Explícita: Está prohibido usar bordes sólidos de 1px para dividir capítulos o secciones. Los límites deben definirse únicamente mediante cambios sutiles en el color de fondo, espacios en blanco (whitespace) o efectos de cristal esmerilado.
Una tarjeta de manga (surface_container_lowest) flota sobre el fondo de la página (surface_container_low).
Una lista de capítulos se separa mediante un ligero cambio de tono al pasar el cursor, no con líneas divisorias.
Las líneas distraen al ojo durante la lectura; los cambios tonales y las transparencias dan un "respiro".
Jerarquía de Superficies y Anidación
Trata la UI como hojas de papel de alta calidad y paneles de cristal.
Nivel Base: surface (#FCFBF8) – El lienzo principal, un tono crema muy sutil y cálido.
Nivel de Sección: surface_container_low (#F5F4F0) – Un gris crema ligeramente más oscuro para agrupar listas de lectura o barras laterales.
Nivel Interactivo: surface_container_lowest (#FFFFFF) – Tarjetas de novelas o mangas destacadas en blanco puro para que resalten sobre el fondo crema.
Anidación: Nunca pongas un contenedor del mismo color dentro de otro. Si tienes un bloque de sinopsis dentro de la página de la obra, el fondo principal es surface, y la sinopsis debe ir en surface_container_low o usar un panel de glassmorfismo.
La Regla del "Cristal Premium" (Glassmorfismo)
Para darle ese acabado elegante y moderno de galería:
Navegación Flotante (Lectura): La barra superior y los menús flotantes usan un fondo blanco al 40% de opacidad (rgba(255, 255, 255, 0.4)) con un fuerte desenfoque (backdrop blur) de 32px y un borde blanco semitransparente (rgba(255, 255, 255, 0.3)) de 1px para simular el canto del cristal.
Llamados a la Acción (CTAs): Usa un color primary elegante, como un índigo profundo (#4338CA) o un tono terracota suave, que contraste maravillosamente con los fondos crema sin perder legibilidad.
3. Tipografía: Legibilidad de Maratón
Utilizamos un sistema dual: una fuente limpia para la interfaz y una fuente serifa optimizada para las largas sesiones de lectura de novelas ligeras.
UI / Interfaz (Inter o Outfit): Limpia, geométrica y fácil de escanear.
Display (lg, md, sm): Para los títulos de las obras en la cabecera. Pueden solaparse ligeramente con la imagen del banner (Hero) para un toque editorial.
Headline & Title: headline-lg para secciones como "Últimos Capítulos" o "Recomendados".
Labels: label-md para metadata esencial (ej. "Sci-Fi", "Capítulo 45", "Hace 2 horas").
Lectura de Novelas (Lora o Merriweather): - Body: body-lg es tu caballo de batalla aquí. El texto nunca debe ser negro puro (#000000), sino un gris carbón muy oscuro on_surface (#1E293B o #334155) para mantener la elegancia y suavizar el contraste al leer.

4. Elevación y Profundidad
En este entorno claro, la profundidad se logra mediante Sombras Difusas y paneles de Cristal Esmerilado.
El Principio de Capas: Las tarjetas blancas sobre el fondo crema ya generan un nivel natural. Para darles más altura, no oscurezcas los bordes.
Sombras Ambientales Suaves: Usa sombras muy amplias y suaves. Por ejemplo, un Y-offset de 12px, un blur de 40px, y un color gris azulado oscuro al 4% de opacidad. Debe sentirse como la sombra natural de un papel flotando bajo la luz del día.
Glassmorfismo en Controles: Los menús superpuestos sobre las imágenes de los mangas o el anime deben ser paneles de cristal (blanco semitransparente con mucho blur). Esto permite ver los colores del arte debajo, integrando la UI con el contenido de forma orgánica.

5. Componentes
Tarjetas (Cards): Las Portadas
Las tarjetas mantienen la proporción clásica 2:3 del formato físico de mangas y libros.
Estilo: Bordes redondeados md (0.5rem) o lg (1rem). La imagen ocupa la mayor parte de la tarjeta. En lugar de un fondo oscuro para el texto, la tarjeta es blanca (#FFFFFF) y el título se sitúa debajo de la imagen con texto gris oscuro (on_surface).
Sin Divisores: Agrupa los volúmenes usando una escala de espaciado (16px o 24px) en formato grid, dejando que el fondo crema haga el trabajo de separación.
Botones de Acción (A una mano)
Principal (Leer / Ver / Retomar): Usa el primary (ej. Índigo profundo #4338CA). Forma de píldora (full rounded). Altura: 56px para que sea fácil de tocar desde el móvil.
Secundario (Marcar Favorito / Descargar):
Favorito: Usa un fondo de cristal translúcido con el ícono en secondary (#E11D48 - Rosa suave/elegante).
Descargar: Usa un fondo surface_container_low con el texto/ícono en tono oscuro.
Posicionamiento: Los controles de lectura siempre van en el tercio inferior de la pantalla, idealmente en una barra flotante con efecto glassmorfismo.
Chips: Las Etiquetas (Géneros)
Chips de Selección: Usa el color primary para el fondo y blanco para el texto al estar seleccionados.
Chips de Filtro: Fondo blanco (#FFFFFF) con un borde sutil al 10% de opacidad. Redondeado full.
Campos de Entrada (Buscador)
Sin bordes duros. Usa un fondo blanco o un panel de glassmorfismo muy suave.
Al hacer foco, añade una sombra exterior difusa y un ligero resaltado inferior de 2px del color primary.

6. Qué Hacer y Qué Evitar (Do’s and Don’ts)
Hacer (Do):
Do usar las imágenes de portada y banners en la mayor calidad posible. Al tener un diseño tan minimalista y limpio, las imágenes de baja calidad se notarán más.
Do utilizar generosamente el espacio en blanco (o espacio crema) para dar una sensación de paz y amplitud, imitando los márgenes de un buen libro impreso.
Do aprovechar los paneles de glassmorfismo para mantener la interfaz visible pero no intrusiva sobre las obras de arte a pantalla completa.
Evitar (Don't):
Don't usar negro puro (#000000) para textos largos. Usa grises profundos para mantener el contraste suave y elegante.
Don't abusar del efecto glassmorfismo. Úsalo solo para elementos flotantes (menús, barras de navegación, modales); si lo usas en todas las tarjetas de contenido, la página se verá recargada y pesada.
Don't forzar recargas de página para pasar de capítulo. Usa transiciones suaves o carga infinita para mantener al usuario sumergido en la historia.
Accesibilidad y Legibilidad:
Mantén el contraste para el texto principal en al menos 4.5:1, comprobando que los grises oscuros sean suficientemente legibles sobre el fondo crema.
Las interacciones de lectura deben sentirse naturales. Ofrece siempre opciones para cambiar a un modo oscuro nativo si el usuario va a leer en la cama a oscuras, aunque el diseño por defecto sea luminoso.

