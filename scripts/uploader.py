import os
import re
import time
import logging
import concurrent.futures
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import boto3
import requests
from botocore.client import Config
from botocore.exceptions import BotoCoreError, ClientError
from dotenv import load_dotenv
from PIL import Image

# ==========================================
# CONFIGURACIÓN DE LOGGING
# ==========================================
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler("manga_pipeline.log", encoding="utf-8"),
    ],
)
log = logging.getLogger(__name__)

# ==========================================
# CONFIGURACIÓN DESDE .env
# ==========================================
load_dotenv()

DIRECTORIO_BASE = Path(os.getenv("DIRECTORIO_BASE", r"C:\Users\Feer\Downloads\ripsm32\Release\Descargas"))

# NUEVA ARQUITECTURA: API Headless Node.js/Python en lugar de WordPress
URL_BASE        = os.getenv("API_URL_BASE", "https://api.cypher.cl/v1")
API_TOKEN       = os.getenv("API_TOKEN", "") # Usaremos un Bearer Token en vez de HTTPBasicAuth

# Credenciales Cloudflare R2
R2_ACCOUNT_ID   = os.getenv("R2_ACCOUNT_ID", "")
R2_ACCESS_KEY   = os.getenv("R2_ACCESS_KEY", "")
R2_SECRET_KEY   = os.getenv("R2_SECRET_KEY", "")

# Credenciales Garage (Local)
GARAGE_ACCESS_KEY = os.getenv("GARAGE_ACCESS_KEY", "")
GARAGE_SECRET_KEY = os.getenv("GARAGE_SECRET_KEY", "")
GARAGE_ENDPOINT   = os.getenv("GARAGE_ENDPOINT", "https://s3.cypher.cl")
GARAGE_PUBLIC_CDN = os.getenv("GARAGE_PUBLIC_CDN", "https://cdn2.cypher.cl")

BUCKET_NAME     = os.getenv("R2_BUCKET_NAME", "manga") # Mismo nombre para ambos

# Parámetros ajustables
MAX_UPLOAD_WORKERS  = int(os.getenv("MAX_UPLOAD_WORKERS", 10))
MAX_RETRY_ATTEMPTS  = int(os.getenv("MAX_RETRY_ATTEMPTS", 3))
RETRY_DELAY_SECONDS = float(os.getenv("RETRY_DELAY_SECONDS", 2.0))
WEBP_QUALITY        = int(os.getenv("WEBP_QUALITY", 85))

# ==========================================
# DATACLASS DE RESULTADO DE SUBIDA
# ==========================================
@dataclass
class UploadResult:
    index: int
    nombre_archivo: str
    url: str
    exitoso: bool
    error: Optional[str] = None

# ==========================================
# CONVERSIÓN A WEBP 
# ==========================================
def convertir_a_webp(ruta_imagen: str) -> bool:
    ruta_webp = os.path.splitext(ruta_imagen)[0] + ".webp"
    try:
        with Image.open(ruta_imagen) as img:
            img.save(ruta_webp, "webp", quality=WEBP_QUALITY)
        os.remove(ruta_imagen)
        return True
    except Exception as e:
        log.error(f"Error al convertir {ruta_imagen}: {e}")
        return False

# ==========================================
# RETRY GENÉRICO
# ==========================================
def con_reintentos(func, *args, intentos=MAX_RETRY_ATTEMPTS, delay=RETRY_DELAY_SECONDS, **kwargs):
    ultimo_error = None
    for intento in range(1, intentos + 1):
        try:
            return func(*args, **kwargs)
        except Exception as e:
            ultimo_error = e
            log.warning(f"Intento {intento}/{intentos} fallido: {e}")
            if intento < intentos:
                time.sleep(delay * intento) 
    raise RuntimeError(f"Todos los intentos fallaron. Último error: {ultimo_error}")

# ==========================================
# SUBIDA INDIVIDUAL A S3 (R2 o GARAGE)
# ==========================================
def subir_imagen(args: tuple) -> UploadResult:
    s3_config, ruta_local, bucket, ruta_r2, url_publica, indice, nombre_archivo = args

    def _upload():
        extra_args = {}
        if s3_config.get("is_garage"):
            extra_args["config"] = Config(s3={'addressing_style': 'path'})

        s3 = boto3.client(
            "s3",
            endpoint_url=s3_config["endpoint_url"],
            aws_access_key_id=s3_config["access_key"],
            aws_secret_access_key=s3_config["secret_key"],
            region_name=s3_config["region_name"],
            **extra_args
        )
        s3.upload_file(str(ruta_local), bucket, ruta_r2)

    try:
        con_reintentos(_upload)
        return UploadResult(indice, nombre_archivo, url_publica, exitoso=True)
    except Exception as e:
        return UploadResult(indice, nombre_archivo, url_publica, exitoso=False, error=str(e))

# ==========================================
# CREAR MANGA EN API HEADLESS 
# ==========================================
def crear_historia_api(titulo: str, sinopsis: str = "") -> Optional[int]:
    datos = {
        "title": titulo,
        "synopsis": sinopsis,
        "status": "published"
    }

    def _post_story():
        respuesta = requests.post(
            f"{URL_BASE}/mangas",
            json=datos,
            headers={"Authorization": f"Bearer {API_TOKEN}"} if API_TOKEN else {},
            timeout=30,
        )
        if respuesta.status_code not in [200, 201]:
            raise RuntimeError(f"HTTP {respuesta.status_code}: {respuesta.text[:300]}")
        return respuesta.json()

    try:
        log.info(f"-> Creando nuevo manga en API: '{titulo}'...")
        resultado = con_reintentos(_post_story)
        historia_id = resultado.get("id")
        if not historia_id:
            log.error("La API respondió existósamente pero no devolvió un ID de historia.")
            return None
        return historia_id
    except Exception as e:
        log.error(f"Error al crear la historia en la API: {e}")
        return None

# ==========================================
# PUBLICAR CAPÍTULO EN API HEADLESS 
# ==========================================
def publicar_capitulo_api(numero_cap: str, urls_imagenes: list, id_manga: int) -> Optional[int]:
    datos = {
        "manga_id": id_manga,
        "chapter_number": float(numero_cap) if '.' in numero_cap else int(numero_cap),
        "pages": urls_imagenes # EN LUGAR DE HTML, ENVIAMOS EL ARRAY DE URLs DIRECTO
    }

    def _post():
        respuesta = requests.post(
            f"{URL_BASE}/chapters",
            json=datos,
            headers={"Authorization": f"Bearer {API_TOKEN}"} if API_TOKEN else {},
            timeout=30,
        )
        if respuesta.status_code not in [200, 201]:
            raise RuntimeError(f"HTTP {respuesta.status_code}: {respuesta.text[:300]}")
        return respuesta.json()

    try:
        resultado = con_reintentos(_post)
        cap_id = resultado.get("id")
        if not cap_id:
            log.error("La API respondió existósamente pero no devolvió un ID de capítulo.")
            return None
        return cap_id
    except Exception as e:
        log.error(f"Error al publicar capítulo en la API: {e}")
        return None

# ==========================================
# PIPELINE POR CAPÍTULO
# ==========================================
def procesar_capitulo(
    ruta_carpeta: Path,
    nombre_manga: str,
    slug_cdn: str,
    numero_cap: str,
    id_historia: int,
    s3_config: dict,
):
    titulo_capitulo = f"{nombre_manga} - Capítulo {numero_cap}"

    log.info(f"\n{'='*50}")
    log.info(f"Procesando: {titulo_capitulo}")
    log.info(f"{'='*50}")

    nuevo_nombre = f"{nombre_manga.lower()} - español capitulo {numero_cap}"
    nueva_ruta = ruta_carpeta.parent / nuevo_nombre
    if ruta_carpeta != nueva_ruta:
        try:
            ruta_carpeta.rename(nueva_ruta)
            ruta_carpeta = nueva_ruta
            log.info(f"-> Carpeta renombrada a: {nuevo_nombre}")
        except Exception as e:
            log.warning(f"⚠️ No se pudo renombrar la carpeta: {e}")

    convertibles = [str(p) for p in ruta_carpeta.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png")]
    if convertibles:
        log.info(f"-> Convirtiendo {len(convertibles)} imágenes a WebP...")
        with concurrent.futures.ProcessPoolExecutor() as executor:
            resultados_conv = list(executor.map(convertir_a_webp, convertibles))
        exitosas = sum(resultados_conv)
        log.info(f"-> Conversión: {exitosas}/{len(convertibles)} exitosas.")

    def _natural_key(p: Path) -> list:
        return [int(c) if c.isdigit() else c.lower() for c in re.split(r"(\d+)", p.stem)]

    archivos_webp = sorted([p for p in ruta_carpeta.iterdir() if p.suffix.lower() == ".webp"], key=_natural_key)

    temp_paths = []
    for indice, archivo in enumerate(archivos_webp, start=1):
        temp = ruta_carpeta / f"__tmp_{indice:03d}.webp"
        archivo.rename(temp)
        temp_paths.append(temp)

    for indice, temp in enumerate(temp_paths, start=1):
        temp.rename(ruta_carpeta / f"{indice:03d}.webp")

    archivos_webp = sorted([p for p in ruta_carpeta.iterdir() if p.suffix.lower() == ".webp"], key=lambda p: p.name)
    total_paginas = len(archivos_webp)

    if total_paginas == 0:
        log.warning("-> ⚠️ Sin imágenes válidas. Saltando capítulo.")
        return

    log.info(f"-> Subiendo {total_paginas} páginas a {s3_config['nombre_red']} (workers={MAX_UPLOAD_WORKERS})...")
    tareas = []
    for i, ruta_local in enumerate(archivos_webp, start=1):
        nombre_archivo = ruta_local.name
        ruta_r2 = f"{slug_cdn}/{numero_cap}/{nombre_archivo}"
        url_publica = f"{s3_config['public_cdn']}/{ruta_r2}"
        tareas.append((s3_config, ruta_local, BUCKET_NAME, ruta_r2, url_publica, i, nombre_archivo))

    resultados_subida: list[UploadResult] = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_UPLOAD_WORKERS) as executor:
        futuros = {executor.submit(subir_imagen, t): t for t in tareas}
        for futuro in concurrent.futures.as_completed(futuros):
            resultado = futuro.result()
            resultados_subida.append(resultado)

    subidas_ok = sum(1 for r in resultados_subida if r.exitoso)
    log.info(f"-> Subida completa: {subidas_ok}/{total_paginas} exitosas.")

    if subidas_ok == 0:
        log.error("-> ❌ No se subió ninguna imagen. Saltando publicación en la API.")
        return

    # NUEVA ARQUITECTURA: Extraer solo las URls (saltando construir_html)
    resultados_ok = sorted([r for r in resultados_subida if r.exitoso], key=lambda r: r.index)
    urls_imagenes = [r.url for r in resultados_ok]

    log.info("-> Publicando en la API Headless...")
    cap_id = publicar_capitulo_api(numero_cap, urls_imagenes, id_historia)

    if cap_id:
        log.info(f"-> ✅ Publicado con éxito en API (ID: {cap_id}).")
    else:
        log.error("-> ❌ Falló la publicación en la API.")

# ==========================================
# SELECTOR DE CARPETA
# ==========================================
def seleccionar_directorio() -> Path:
    try:
        import tkinter as tk
        from tkinter import filedialog
        inicial = str(os.getenv("DIRECTORIO_BASE", str(Path.home())))
        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        ruta = filedialog.askdirectory(title="Selecciona la carpeta de capítulos", initialdir=inicial)
        root.destroy()
        if not ruta:
            log.error("No se seleccionó ninguna carpeta. Abortando.")
            raise SystemExit(1)
        return Path(ruta)
    except ImportError:
        log.warning("tkinter no disponible. Ingresa la ruta manualmente.")
        ruta = input("Ruta de la carpeta: ").strip()
        if not ruta or not Path(ruta).is_dir():
            log.error("Ruta inválida. Abortando.")
            raise SystemExit(1)
        return Path(ruta)

# ==========================================
# PIPELINE PRINCIPAL
# ==========================================
def ejecutar_pipeline_completo():
    log.info("=== SISTEMA DE PUBLICACIÓN AUTOMÁTICO (API HEADLESS) ===")

    faltantes = [v for v, k in [
        ("API_TOKEN", API_TOKEN)
    ] if not k]
    if faltantes:
        log.warning(f"⚠️ Faltan variables de entorno: {faltantes}. Asegúrate de que la API no requiere token o configúralo en tu .env")

    print("\n¿A qué infraestructura vas a subir este capítulo?")
    print("[1] Cloudflare R2 (Nube global)")
    print("[2] Garage (Servidor local Tomé)")
    opcion_nube = input("Elige (1 o 2): ").strip()

    if opcion_nube == "2":
        if not GARAGE_ACCESS_KEY or not GARAGE_SECRET_KEY:
            log.error("Faltan las credenciales de Garage en tu archivo .env. Abortando.")
            return
        s3_config = {
            "nombre_red": "Garage Local",
            "endpoint_url": GARAGE_ENDPOINT,
            "access_key": GARAGE_ACCESS_KEY,
            "secret_key": GARAGE_SECRET_KEY,
            "region_name": "garage",
            "is_garage": True,
            "public_cdn": GARAGE_PUBLIC_CDN
        }
    else:
        if not R2_ACCOUNT_ID or not R2_ACCESS_KEY:
            log.error("Faltan las credenciales de Cloudflare R2 en tu archivo .env. Abortando.")
            return
        s3_config = {
            "nombre_red": "Cloudflare R2",
            "endpoint_url": f"https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
            "access_key": R2_ACCESS_KEY,
            "secret_key": R2_SECRET_KEY,
            "region_name": "auto",
            "is_garage": False,
            "public_cdn": "https://cdn.cypher.cl"
        }

    nombre_manga = input("\nIngresa el nombre del manga (ej. Nihonkoku Shoukan): ").strip()
    slug_cdn     = input("Ingresa la carpeta CDN en minúsculas (ej. nihon): ").strip()
    id_input     = input("Ingresa el ID de la historia (deja en blanco para crear una nueva en la API): ").strip()

    if not id_input:
        log.info(f"No se proporcionó ID. Procediendo a crear la historia '{nombre_manga}' en la API...")
        sinopsis = input("Ingresa una sinopsis para la historia (opcional, presiona Enter para omitir): ").strip()
        id_historia = crear_historia_api(nombre_manga, sinopsis)
        
        if not id_historia:
            log.error("No se pudo crear la historia base. Abortando proceso.")
            return
        log.info(f"✅ ¡Historia base creada en API con éxito! ID asignado: {id_historia}")
    else:
        id_historia = int(id_input)

    log.info("Abriendo selector de carpeta...")
    directorio_base = seleccionar_directorio()
    log.info(f"Carpeta seleccionada: {directorio_base}")

    patron_capitulo = re.compile(r"Cap[íi]tulo\s+(\d+(?:\.\d+)?)", re.IGNORECASE)

    carpetas = sorted(
        [p for p in directorio_base.iterdir() if p.is_dir()],
        key=lambda p: float(m.group(1)) if (m := patron_capitulo.search(p.name)) else 9999.0,
    )

    if not carpetas:
        log.warning("No se encontraron carpetas en el directorio base.")
        return

    for ruta_carpeta in carpetas:
        coincidencia = patron_capitulo.search(ruta_carpeta.name)
        if not coincidencia:
            log.info(f"Saltando carpeta sin número de capítulo: {ruta_carpeta.name}")
            continue

        numero_cap = coincidencia.group(1)
        procesar_capitulo(
            ruta_carpeta=ruta_carpeta,
            nombre_manga=nombre_manga,
            slug_cdn=slug_cdn,
            numero_cap=numero_cap,
            id_historia=id_historia,
            s3_config=s3_config,
        )

    log.info("\n¡Pipeline maestro finalizado con éxito!")

if __name__ == "__main__":
    ejecutar_pipeline_completo()