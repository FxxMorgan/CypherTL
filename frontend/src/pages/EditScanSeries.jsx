import { useState, useRef, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useSWR from "swr";
import { Upload, Loader2, Edit3, ArrowLeft } from "lucide-react";
import { api } from "../utils/api";
import { useUserAuth } from "../hooks/useUserAuth";
import Navbar from "../components/Navbar";
import { resolveImageUrl } from "../utils/branding";

const fetcher = (url) => api.get(url).then(r => r.data);

export default function EditScanSeries() {
  const { seriesId } = useParams();
  const navigate = useNavigate();
  const { user } = useUserAuth();
  
  const { data: myScan, isLoading: scanLoading } = useSWR(user ? "/scans/my" : null, fetcher);
  const { data: seriesList, isLoading: seriesLoading } = useSWR(myScan ? `/scans/${myScan.id}/series` : null, fetcher);
  const { data: seriesDetails, isLoading: detailsLoading } = useSWR(seriesId ? `/mangas/${seriesId}` : null, fetcher);
  
  const [titulo, setTitulo] = useState("");
  const [tipo, setTipo] = useState("manga");
  const [sinopsis, setSinopsis] = useState("");
  const [generos, setGeneros] = useState([]);
  const [idioma, setIdioma] = useState("es");
  const [estado, setEstado] = useState("en_emision");
  const [portadaPreview, setPortadaPreview] = useState(null);
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  
  const fileInputRef = useRef(null);
  const generosOptions = ["Acción", "Aventura", "Romance", "Fantasía", "Sci-Fi", "Drama", "Comedia", "Slice of Life"];

  useEffect(() => {
    if (seriesDetails && !seriesDetails.error) {
      const item = seriesDetails;
      setTitulo(item.titulo || "");
      setTipo(item.tipo || "manga");
      setSinopsis(item.sinopsis || "");
      setGeneros(item.generos ? item.generos.map(g => (typeof g === 'string' ? g : g.nombre)) : []);
      setIdioma(item.idioma || "es");
      setEstado(item.estado || "en_emision");
      if (item.portada_url) {
        setPortadaPreview(resolveImageUrl(item.portada_url));
      }
    }
  }, [seriesDetails]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError("La portada no debe superar los 8MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => setPortadaPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const toggleGenero = (g) => {
    if (generos.includes(g)) setGeneros(generos.filter(x => x !== g));
    else if (generos.length < 5) setGeneros([...generos, g]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!titulo.trim()) return setError("El título es obligatorio");
    
    setSubmitting(true);
    setError("");

    try {
      const payload = {
        titulo,
        tipo,
        sinopsis,
        idioma,
        estado,
        generos_json: generos,
      };
      // Only send upload if it's a new data URL, not the existing HTTP URL
      if (portadaPreview && portadaPreview.startsWith("data:")) {
        payload.portada_upload = portadaPreview;
      }

      await api.put(`/scans/${myScan.id}/series/${seriesId}`, payload);
      navigate("/scan/dashboard");
    } catch (err) {
      setError(err.message || "Error al actualizar la serie. Revisa los datos.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user || scanLoading || seriesLoading || detailsLoading) {
    return <div className="p-10 text-center text-slate-500">Cargando...</div>;
  }
  
  if (!myScan) return <div className="p-10 text-center">No tienes un scan group.</div>;
  
  const ownsSeries = seriesList?.find(s => String(s.id) === String(seriesId));
  if (!ownsSeries) return <div className="p-10 text-center text-red-500">Esta serie no pertenece a tu scan.</div>;

  return (
    <div className="min-h-screen bg-[var(--pp-bg)] pb-20">
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 pt-32">
        <div className="mb-8">
          <button 
            onClick={() => navigate("/scan/dashboard")}
            className="flex items-center gap-2 text-sm font-bold text-[var(--pp-muted)] hover:text-[var(--pp-ink)] transition mb-6"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al Dashboard
          </button>
          <div className="flex items-center gap-3 text-indigo-600 mb-2">
            <Edit3 className="h-6 w-6" />
            <h1 className="text-2xl font-bold text-[var(--pp-ink)]">Editar Proyecto</h1>
          </div>
          <p className="text-[var(--pp-muted)]">
            Cualquier cambio en el título o sinopsis volverá a poner la serie en estado de revisión.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 rounded-3xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-8 shadow-sm">
          {error && <div className="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-600">{error}</div>}

          <div className="grid md:grid-cols-[200px_1fr] gap-8">
            <div>
              <label className="block text-sm font-bold text-[var(--pp-ink)] mb-3">Portada</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group relative aspect-[2/3] w-full cursor-pointer overflow-hidden rounded-xl border-2 border-dashed border-[var(--pp-border)] bg-[var(--pp-surface-soft)] transition hover:border-[var(--pp-primary)] flex flex-col items-center justify-center text-[var(--pp-muted)]"
              >
                {portadaPreview ? (
                  <img src={portadaPreview} alt="Portada" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <>
                    <Upload className="h-8 w-8 mb-2" />
                    <span className="text-xs font-semibold px-4 text-center">Sube tu portada (JPG/PNG)</span>
                  </>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Título de la Obra</label>
                <input
                  type="text"
                  required
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Estado</label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value)}
                    className="w-full rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
                  >
                    <option value="en_emision">En Emisión</option>
                    <option value="completado">Completado</option>
                    <option value="pausado">Pausado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Idioma</label>
                  <select
                    value={idioma}
                    onChange={(e) => setIdioma(e.target.value)}
                    className="w-full rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
                  >
                    <option value="es">Español</option>
                    <option value="en">Inglés</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Sinopsis</label>
                <textarea
                  required
                  value={sinopsis}
                  onChange={(e) => setSinopsis(e.target.value)}
                  rows={4}
                  className="w-full resize-none rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[var(--pp-ink)] mb-3">Géneros (Máx 5)</label>
            <div className="flex flex-wrap gap-2">
              {generosOptions.map(g => {
                const active = generos.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGenero(g)}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                      active ? "bg-[var(--pp-primary)] text-white" : "border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] text-[var(--pp-muted)] hover:border-[var(--pp-primary)]"
                    }`}
                  >
                    {g}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-[var(--pp-border)]">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-[var(--pp-primary)] px-8 py-3.5 font-bold text-white transition hover:bg-[var(--pp-primary-strong)] disabled:opacity-70"
            >
              {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              Guardar Cambios
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
