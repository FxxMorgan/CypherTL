#!/usr/bin/env python3
"""
migrate_wp2posts.py
Migra wp2posts.sql (Fictioneer WP) → cypher_db (series / capitulos / capitulo_texto)
Solo usa la tabla wp2posts, sin postmeta.

═══════════════════════════════════════════════════════
 INSTRUCCIONES PASO A PASO
═══════════════════════════════════════════════════════

 1. Instalar dependencia (una sola vez):
       pip install mysql-connector-python

 2. Importar el dump de WordPress en tu Docker local
    (abre PowerShell en la carpeta del proyecto):

       # Crear base de datos temporal
       docker compose exec mariadb mysql -uroot -proot_change_me -e "CREATE DATABASE IF NOT EXISTS wp_import CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

       # Importar el dump (ajusta la ruta a donde tienes el archivo)
       Get-Content "C:\\ruta\\a\\wp2posts.sql" | docker compose exec -T mariadb mysql -uroot -proot_change_me wp_import

 3. Ejecutar este script:
       python migrate_wp2posts.py

 4. (Opcional) Borrar la base de datos temporal cuando termines:
       docker compose exec mariadb mysql -uroot -proot_change_me -e "DROP DATABASE wp_import;"

═══════════════════════════════════════════════════════
"""

import re
import math
import json
import mysql.connector

# ──────────────────────────────────────────────
# CONFIGURACIÓN — NO necesitas cambiar nada aquí
# si seguiste los pasos de arriba
# ──────────────────────────────────────────────

# Base de datos de WordPress (importada localmente en el paso 2)
WP_DB = dict(
    host="localhost",
    port=3306,               # Puerto expuesto en tu docker-compose
    user="root",
    password="root_change_me",
    database="wp_import",    # El nombre que usaste en el paso 2
    charset="utf8mb4",
)

# Base de datos destino (tu cypher_db en Docker)
DEST_DB = dict(
    host="localhost",
    port=3306,
    user="root",
    password="root_change_me",
    database="cypher_db",
    charset="utf8mb4",
)

# Si wp2posts y cypher_db están en el MISMO servidor MariaDB puedes
# dejar las dos config iguales y el script hará los INSERTs en destino.
# Si están en servidores distintos, ajusta los puertos/hosts.

# scan_id que se asignará a las series importadas (NULL si no quieres asociar)
SCAN_ID = None

# ──────────────────────────────────────────────
# HELPERS
# ──────────────────────────────────────────────

def wp_a_markdown(texto: str) -> str:
    """
    Convierte post_content de WordPress (Gutenberg HTML) a Markdown limpio.
    Maneja: párrafos, negrita, cursiva, listas, separadores HR, headings, links.
    """
    if not texto:
        return ""

    # 1. Quitar comentarios de bloque Gutenberg
    texto = re.sub(r'<!--\s*/?wp:[^>]*?-->', '', texto, flags=re.DOTALL)

    # 2. Separadores <hr> → línea Markdown
    texto = re.sub(r'<hr[^>]*/?>', '\n\n---\n\n', texto)

    # 3. Headings
    for n in range(6, 0, -1):
        texto = re.sub(
            rf'<h{n}[^>]*>(.*?)</h{n}>',
            lambda m, level=n: '\n\n' + '#' * level + ' ' + m.group(1).strip() + '\n\n',
            texto, flags=re.DOTALL | re.IGNORECASE
        )

    # 4. Negrita e itálica
    texto = re.sub(r'<strong[^>]*>(.*?)</strong>', r'**\1**', texto, flags=re.DOTALL | re.IGNORECASE)
    texto = re.sub(r'<b[^>]*>(.*?)</b>',           r'**\1**', texto, flags=re.DOTALL | re.IGNORECASE)
    texto = re.sub(r'<em[^>]*>(.*?)</em>',          r'*\1*',   texto, flags=re.DOTALL | re.IGNORECASE)
    texto = re.sub(r'<i[^>]*>(.*?)</i>',            r'*\1*',   texto, flags=re.DOTALL | re.IGNORECASE)

    # 5. Links
    texto = re.sub(r'<a[^>]*href=["\']([^"\']*)["\'][^>]*>(.*?)</a>', r'[\2](\1)', texto, flags=re.DOTALL | re.IGNORECASE)

    # 6. Items de lista → guión
    texto = re.sub(r'<li[^>]*>(.*?)</li>', lambda m: '\n- ' + re.sub(r'<[^>]+>', '', m.group(1)).strip(), texto, flags=re.DOTALL | re.IGNORECASE)

    # 7. Quitar etiquetas ul/ol (los ítems ya están convertidos)
    texto = re.sub(r'</?[uo]l[^>]*>', '\n', texto, flags=re.IGNORECASE)

    # 8. Párrafos: </p> → doble salto, quitar <p>
    texto = re.sub(r'</p\s*>', '\n\n', texto, flags=re.IGNORECASE)
    texto = re.sub(r'<p[^>]*>', '', texto, flags=re.IGNORECASE)

    # 9. Saltos de línea explícitos
    texto = re.sub(r'<br\s*/?>', '\n', texto, flags=re.IGNORECASE)

    # 10. Quitar etiquetas HTML restantes
    texto = re.sub(r'<[^>]+>', '', texto)

    # 11. Decodificar entidades HTML comunes
    entidades = {
        '&amp;': '&', '&lt;': '<', '&gt;': '>',
        '&quot;': '"', '&#039;': "'", '&nbsp;': ' ',
        '&mdash;': '—', '&ndash;': '–', '&hellip;': '…',
        '&#8220;': '\u201c', '&#8221;': '\u201d',
        '&#8216;': '\u2018', '&#8217;': '\u2019',
        '&#8212;': '—', '&#8211;': '–',
    }
    for ent, char in entidades.items():
        texto = texto.replace(ent, char)

    # 12. Limpiar líneas y normalizar saltos múltiples
    lineas = [l.rstrip() for l in texto.splitlines()]
    texto = '\n'.join(lineas)
    texto = re.sub(r'\n{3,}', '\n\n', texto)

    return texto.strip()


def contar_palabras(texto: str) -> int:
    """Cuenta palabras en texto plano/markdown."""
    sin_md = re.sub(r'[*_#\[\]()>`~-]', ' ', texto)
    return len(sin_md.split())


def minutos_lectura(palabras: int, wpm: int = 200) -> int:
    """Estima minutos de lectura (mínimo 1)."""
    return max(1, math.ceil(palabras / wpm))


def extraer_numero_capitulo(titulo: str) -> float:
    """
    Extrae el número de capítulo del título.
    Ejemplos:
      'Capitulo 1 – Nombre'   → 1.0
      'Capitulo 8.1 – Nombre' → 8.1
      'Capitulo 10  – Nombre' → 10.0
      'Capítulo 2'            → 2.0
    Devuelve None si no se puede extraer.
    """
    match = re.search(r'[Cc]ap[ií]tulo\s+(\d+(?:[.,]\d+)?)', titulo)
    if not match:
        return None
    num_str = match.group(1).replace(',', '.')
    return float(num_str)


def slugify(texto: str) -> str:
    """Convierte texto a slug seguro."""
    texto = texto.lower()
    texto = re.sub(r'[áàäâ]', 'a', texto)
    texto = re.sub(r'[éèëê]', 'e', texto)
    texto = re.sub(r'[íìïî]', 'i', texto)
    texto = re.sub(r'[óòöô]', 'o', texto)
    texto = re.sub(r'[úùüû]', 'u', texto)
    texto = re.sub(r'[ñ]', 'n', texto)
    texto = re.sub(r'[^a-z0-9]+', '-', texto)
    texto = texto.strip('-')
    return texto[:180]


# ──────────────────────────────────────────────
# MIGRACIÓN
# ──────────────────────────────────────────────

def migrar():
    print("=" * 60)
    print("  Migración wp2posts → cypher_db")
    print("=" * 60)

    # ── Conexiones ──────────────────────────────
    print("\n[1/5] Conectando a bases de datos...")
    wp_conn = mysql.connector.connect(**WP_DB)
    dest_conn = mysql.connector.connect(**DEST_DB, autocommit=False)
    wp_cur = wp_conn.cursor(dictionary=True)
    dest_cur = dest_conn.cursor()
    print("      ✓ Conexiones OK")

    # ── Leer series (fcn_story) ──────────────────
    print("\n[2/5] Leyendo series (fcn_story) desde wp2posts...")
    wp_cur.execute("""
        SELECT id, post_name, post_title, post_content, post_status, post_date
        FROM wp2posts
        WHERE post_type = 'fcn_story'
          AND post_status IN ('publish', 'draft')
        ORDER BY id
    """)
    stories = wp_cur.fetchall()
    print(f"      Encontradas: {len(stories)} serie(s)")

    # ── Insertar series ──────────────────────────
    print("\n[3/5] Insertando series en cypher_db...")
    wp_id_to_serie_id = {}   # wp_post_id → nuevo serie_id

    for story in stories:
        slug = story['post_name'] or slugify(story['post_title'])
        titulo = story['post_title']
        sinopsis = wp_a_markdown(story['post_content'])
        es_publica = 1 if story['post_status'] == 'publish' else 0
        payload = json.dumps({
            "wp_id": story['id'],
            "wp_post_name": story['post_name'],
        }, ensure_ascii=False)

        # Verificar si ya existe
        dest_cur.execute("SELECT id FROM series WHERE slug = %s", (slug,))
        existing = dest_cur.fetchone()
        if existing:
            serie_id = existing[0]
            print(f"      SKIP  [{story['id']}] '{titulo}' → ya existe (serie_id={serie_id})")
            wp_id_to_serie_id[story['id']] = serie_id
            continue

        dest_cur.execute("""
            INSERT INTO series
                (slug, titulo, tipo, estado, sinopsis, es_publica, scan_id, aprobada,
                 created_at, updated_at)
            VALUES
                (%s,   %s,     'novela', 'en_emision', %s, %s, %s, 1,
                 %s, %s)
        """, (
            slug, titulo, sinopsis, es_publica, SCAN_ID,
            story['post_date'], story['post_date'],
        ))
        serie_id = dest_cur.lastrowid
        wp_id_to_serie_id[story['id']] = serie_id
        print(f"      OK    [{story['id']}] '{titulo}' → serie_id={serie_id}")

    # ── Leer capítulos (fcn_chapter) ─────────────
    print("\n[4/5] Leyendo capítulos (fcn_chapter) desde wp2posts...")
    wp_cur.execute("""
        SELECT id, post_parent, post_title, post_content,
               post_status, post_date, post_name
        FROM wp2posts
        WHERE post_type = 'fcn_chapter'
          AND post_status IN ('publish', 'draft')
        ORDER BY post_parent, post_date, id
    """)
    chapters = wp_cur.fetchall()
    print(f"      Encontrados: {len(chapters)} capítulo(s)")

    # ── Insertar capítulos + contenido ───────────
    print("\n[5/5] Insertando capítulos y contenido...")
    ok = skip = err = 0

    # Contadores por serie para asignar número automático si falla el parsing
    auto_num = {}

    for cap in chapters:
        wp_parent = cap['post_parent']
        serie_id = wp_id_to_serie_id.get(wp_parent)

        if serie_id is None:
            print(f"      WARN  [{cap['id']}] '{cap['post_title']}' — "
                  f"parent wp_id={wp_parent} no mapeado, saltando")
            err += 1
            continue

        titulo = cap['post_title']
        numero = extraer_numero_capitulo(titulo)

        if numero is None:
            # fallback: auto-incremento por serie
            auto_num.setdefault(serie_id, 0)
            auto_num[serie_id] += 0.01
            # buscar el max actual en la db
            dest_cur.execute(
                "SELECT COALESCE(MAX(numero_capitulo), 0) FROM capitulos WHERE serie_id=%s",
                (serie_id,)
            )
            max_num = float(dest_cur.fetchone()[0])
            numero = max_num + 1
            print(f"      WARN  [{cap['id']}] '{titulo}' — no se pudo extraer número, "
                  f"asignando {numero:.2f}")

        # Limpiar contenido
        contenido = wp_a_markdown(cap['post_content'])
        palabras = contar_palabras(contenido)
        mins = minutos_lectura(palabras)
        es_publicado = 1 if cap['post_status'] == 'publish' else 0
        payload = json.dumps({
            "wp_id": cap['id'],
            "wp_post_name": cap['post_name'],
        }, ensure_ascii=False)

        # Verificar duplicado (UNIQUE serie_id + numero_capitulo)
        dest_cur.execute(
            "SELECT id FROM capitulos WHERE serie_id=%s AND numero_capitulo=%s",
            (serie_id, numero)
        )
        if dest_cur.fetchone():
            print(f"      SKIP  [{cap['id']}] '{titulo}' cap {numero} — ya existe")
            skip += 1
            continue

        try:
            # INSERT capitulo
            dest_cur.execute("""
                INSERT INTO capitulos
                    (serie_id, numero_capitulo, titulo, es_publicado,
                     fecha_publicacion, payload_json, created_at, updated_at)
                VALUES
                    (%s, %s, %s, %s,
                     %s, %s, %s, %s)
            """, (
                serie_id, numero, titulo, es_publicado,
                cap['post_date'], payload,
                cap['post_date'], cap['post_date'],
            ))
            cap_id = dest_cur.lastrowid

            # INSERT capitulo_texto
            dest_cur.execute("""
                INSERT INTO capitulo_texto
                    (capitulo_id, formato, contenido, palabras, minutos_lectura,
                     created_at, updated_at)
                VALUES
                    (%s, 'markdown', %s, %s, %s, %s, %s)
            """, (
                cap_id, contenido, palabras, mins,
                cap['post_date'], cap['post_date'],
            ))

            print(f"      OK    [{cap['id']}] '{titulo}' cap {numero:.2f} "
                  f"→ cap_id={cap_id} ({palabras} palabras, ~{mins} min)")
            ok += 1

        except mysql.connector.Error as e:
            print(f"      ERROR [{cap['id']}] '{titulo}' — {e}")
            dest_conn.rollback()
            err += 1
            continue

    # ── Commit ───────────────────────────────────
    dest_conn.commit()

    # ── Resumen ──────────────────────────────────
    print("\n" + "=" * 60)
    print("  RESUMEN")
    print("=" * 60)
    print(f"  Series insertadas / ya existían : {len(stories)}")
    print(f"  Capítulos OK      : {ok}")
    print(f"  Capítulos SKIP    : {skip}")
    print(f"  Capítulos ERROR   : {err}")
    print("=" * 60)

    wp_cur.close()
    wp_conn.close()
    dest_cur.close()
    dest_conn.close()
    print("\n✓ Migración completada.\n")


if __name__ == "__main__":
    migrar()
