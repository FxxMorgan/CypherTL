import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";

const fetcher = (url) => api.get(url);
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.readAsDataURL(file);
  });
}

export default function SeriesForm() {
  const { seriesId } = useParams();
  const isEdit = Boolean(seriesId);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorDesc, setErrorDesc] = useState("");
  const [portadaFile, setPortadaFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);

  const { data: seriesResponse, isLoading: loadingSeries } = useSWR(
    isEdit ? `/admin/series/${seriesId}` : null,
    fetcher
  );

  const [formData, setFormData] = useState({
    titulo: "",
    slug: "",
    tipo: "novela",
    estado: "en_emision",
    sinopsis: "",
    portada_url: "",
    banner_url: "",
    es_publica: true,
  });

  useEffect(() => {
    if (!seriesResponse?.data) return;
    const item = seriesResponse.data;
    setFormData({
      titulo: item.titulo || "",
      slug: item.slug || "",
      tipo: item.tipo || "novela",
      estado: item.estado || "en_emision",
      sinopsis: item.sinopsis || "",
      portada_url: item.portada_url || "",
      banner_url: item.banner_url || "",
      es_publica: Number(item.es_publica) === 1,
    });
  }, [seriesResponse]);

  const handleTitleChange = (e) => {
    const val = e.target.value;
    const slug = val.toLowerCase().trim().replace(/[\s\W-]+/g, "-");
    setFormData((prev) => ({ ...prev, titulo: val, slug }));
  };

  const validateImage = (file, label) => {
    if (!file) return true;
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorDesc(`La ${label} no debe superar los 12MB`);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorDesc("");

    try {
      const payload = { ...formData };

      if (portadaFile) {
        payload.portada_upload = await fileToDataUrl(portadaFile);
      }

      if (bannerFile) {
        payload.banner_upload = await fileToDataUrl(bannerFile);
      }

      if (isEdit) {
        await api.put(`/admin/series/${seriesId}`, payload);
      } else {
        await api.post("/admin/series", payload);
      }

      navigate("/admin/series");
    } catch (error) {
      setErrorDesc(error.message || "Error al guardar la obra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-5xl font-bold tracking-tight text-slate-900">{isEdit ? "Editar Obra" : "Crear Nueva Obra"}</h1>
          <p className="mt-2 text-slate-600">{isEdit ? "Actualiza estado y metadata real de la serie." : "Carga novela, manga o anime en el portal."}</p>
        </div>
        <button onClick={() => navigate("/admin/series")} className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700">
          Volver
        </button>
      </div>

      {errorDesc ? <p className="rounded-xl bg-red-50 p-4 text-red-700">{errorDesc}</p> : null}

      {loadingSeries ? <p className="rounded-xl bg-white p-4 text-slate-600">Cargando datos de la serie...</p> : null}

      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Titulo</span>
              <input
                required
                value={formData.titulo}
                onChange={handleTitleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Slug</span>
              <input
                required
                value={formData.slug}
                onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">Tipo</span>
                <select
                  value={formData.tipo}
                  onChange={(e) => setFormData((prev) => ({ ...prev, tipo: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
                >
                  <option value="novela">Novela</option>
                  <option value="manga">Manga</option>
                  <option value="anime">Anime</option>
                </select>
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-slate-700">Estado</span>
                <select
                  value={formData.estado}
                  onChange={(e) => setFormData((prev) => ({ ...prev, estado: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
                >
                  <option value="en_emision">En emision</option>
                  <option value="finalizada">Finalizada</option>
                  <option value="pausada">Pausada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={formData.es_publica}
                onChange={(e) => setFormData((prev) => ({ ...prev, es_publica: e.target.checked }))}
              />
              Publicar inmediatamente
            </label>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">URL portada (opcional)</span>
              <input
                type="url"
                value={formData.portada_url}
                onChange={(e) => setFormData((prev) => ({ ...prev, portada_url: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Subir portada desde PC</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  setErrorDesc("");
                  const file = e.target.files?.[0] || null;
                  if (!validateImage(file, "portada")) {
                    setPortadaFile(null);
                    return;
                  }
                  setPortadaFile(file);
                }}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">URL banner (opcional)</span>
              <input
                type="url"
                value={formData.banner_url}
                onChange={(e) => setFormData((prev) => ({ ...prev, banner_url: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Subir banner desde PC</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  setErrorDesc("");
                  const file = e.target.files?.[0] || null;
                  if (!validateImage(file, "banner")) {
                    setBannerFile(null);
                    return;
                  }
                  setBannerFile(file);
                }}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-slate-700">Sinopsis</span>
              <textarea
                rows="8"
                value={formData.sinopsis}
                onChange={(e) => setFormData((prev) => ({ ...prev, sinopsis: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none"
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end">
          <button disabled={loading} className="rounded-full bg-indigo-700 px-7 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {loading ? "Guardando..." : isEdit ? "Actualizar Obra" : "Guardar Obra"}
          </button>
        </div>
      </form>
    </div>
  );
}
