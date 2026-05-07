import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import useSWR from "swr";
import { Plus, ArrowLeft, Trash2, BookOpen, Image, Film, Loader2 } from "lucide-react";
import { api } from "../utils/api";
import Navbar from "../components/Navbar";
import MDEditor from '@uiw/react-md-editor';

const fetcher = (url) => api.get(url).then(r => r);

export default function ScanChapterManager() {
  const { seriesId } = useParams();
  const navigate = useNavigate();

  const { data: seriesInfo } = useSWR(seriesId ? `/mangas/${seriesId}` : null, fetcher);
  const { data: chaptersData, mutate, isLoading } = useSWR(seriesId ? `/scans/series/${seriesId}/chapters` : null, fetcher);

  const [showForm, setShowForm] = useState(false);
  const [editingChapterId, setEditingChapterId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Form fields
  const [chapterNumber, setChapterNumber] = useState("");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState(""); // novel
  const [imagesText, setImagesText] = useState(""); // comic - URLs one per line
  const [videoUrl, setVideoUrl] = useState(""); // anime
  const [status, setStatus] = useState("published");

  const chapters = chaptersData?.data || [];
  const seriesType = seriesInfo?.tipo || "novela";

  const typeLabels = { novela: "Novela", manga: "Manga", anime: "Anime" };
  const typeIcons = { novela: BookOpen, manga: Image, anime: Film };
  const TypeIcon = typeIcons[seriesType] || BookOpen;

  const resetForm = () => {
    setChapterNumber("");
    setTitle("");
    setSummary("");
    setContent("");
    setImagesText("");
    setVideoUrl("");
    setError("");
    setEditingChapterId(null);
  };

  const startEdit = async (ch) => {
    resetForm();
    setEditingChapterId(ch.id);
    setChapterNumber(ch.numero_capitulo);
    setTitle(ch.titulo || "");
    setSummary(ch.resumen || "");
    setStatus(ch.es_publicado ? "published" : "draft");
    
    try {
      const res = await api.get(`/scans/series/${seriesId}/chapters/${ch.id}`);
      if (res.data) {
        if (seriesType === "novela") {
          setContent(res.data.content || "");
        } else if (seriesType === "manga") {
          setImagesText((res.data.images || []).join("\n"));
        } else if (seriesType === "anime") {
          setVideoUrl(res.data.video_url || "");
        }
      }
    } catch (err) {
      console.error("Error al cargar detalles del capítulo:", err);
    }
    
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (ch) => {
    if (!window.confirm(`¿Estás seguro de eliminar el capítulo ${ch.numero_capitulo}? Será marcado para eliminación y un admin deberá aprobarlo.`)) return;
    try {
      await api.delete(`/scans/series/${seriesId}/chapters/${ch.id}`);
      await mutate();
    } catch (err) {
      alert(err.message || "Error al eliminar");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!chapterNumber) return setError("Número de capítulo obligatorio");

    setSubmitting(true);
    setError("");

    try {
      if (editingChapterId) {
        const payload = { title: title || undefined, summary: summary || undefined };
        if (seriesType === "novela") {
          payload.content = content;
          payload.content_format = "markdown";
        } else if (seriesType === "manga") {
          payload.images = imagesText.split("\n").map(l => l.trim()).filter(Boolean);
        } else if (seriesType === "anime") {
          payload.video_url = videoUrl;
        }

        await api.put(`/scans/series/${seriesId}/chapters/${editingChapterId}`, payload);
      } else {
        // Create mode
        if (seriesType === "novela") {
          if (!content.trim()) { setError("Contenido obligatorio"); setSubmitting(false); return; }
          await api.post(`/scans/series/${seriesId}/chapters/novel`, {
            chapter_number: parseFloat(chapterNumber),
            title: title || undefined,
            summary: summary || undefined,
            content,
            content_format: "markdown",
            status,
          });
        } else if (seriesType === "manga") {
          const images = imagesText.split("\n").map(l => l.trim()).filter(Boolean);
          if (images.length === 0) { setError("Agrega al menos una URL de imagen"); setSubmitting(false); return; }
          await api.post(`/scans/series/${seriesId}/chapters/comic`, {
            chapter_number: parseFloat(chapterNumber),
            title: title || undefined,
            summary: summary || undefined,
            images,
            status,
          });
        } else if (seriesType === "anime") {
          if (!videoUrl.trim()) { setError("URL de video obligatoria"); setSubmitting(false); return; }
          await api.post(`/scans/series/${seriesId}/chapters/anime`, {
            episode_number: parseFloat(chapterNumber),
            title: title || undefined,
            summary: summary || undefined,
            video_url: videoUrl,
            status,
          });
        }
      }

      resetForm();
      setShowForm(false);
      await mutate();
    } catch (err) {
      setError(err.message || "Error al crear capítulo");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--pp-bg)] pb-20">
      <Navbar />

      <main className="mx-auto max-w-4xl px-6 pt-28">
        <div className="mb-8 flex items-center gap-4">
          <button onClick={() => navigate("/scan/dashboard")} className="flex items-center gap-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-2 text-sm font-semibold text-[var(--pp-ink)] hover:bg-[var(--pp-surface-soft)] transition">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold text-[var(--pp-ink)] flex items-center gap-2">
              <TypeIcon className="h-6 w-6 text-[var(--pp-primary)]" />
              {seriesInfo?.titulo || "Serie"}
            </h1>
            <p className="text-sm text-[var(--pp-muted)]">Gestionar capítulos · {typeLabels[seriesType]}</p>
          </div>
          <button
            onClick={() => { resetForm(); setShowForm(!showForm); }}
            className="flex items-center gap-2 rounded-xl bg-[var(--pp-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--pp-primary-strong)] transition"
          >
            <Plus className="h-4 w-4" /> Nuevo {seriesType === "anime" ? "Episodio" : "Capítulo"}
          </button>
        </div>

        {/* Create Form */}
        {showForm && (
          <div className="mb-8 rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[var(--pp-ink)] mb-4">
              {editingChapterId ? "Editar Capítulo" : `Nuevo ${seriesType === "anime" ? "Episodio" : "Capítulo"}`}
            </h2>

            {error && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">
                    {seriesType === "anime" ? "Nº Episodio" : "Nº Capítulo"}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    disabled={!!editingChapterId}
                    value={chapterNumber}
                    onChange={e => setChapterNumber(e.target.value)}
                    className="w-full rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">Título (Opcional)</label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="Ej. El comienzo"
                    className="w-full rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">Resumen (Opcional)</label>
                <input
                  type="text"
                  value={summary}
                  onChange={e => setSummary(e.target.value)}
                  className="w-full rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)]"
                />
              </div>

              {/* Content field varies by type */}
              {seriesType === "novela" && (
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">Contenido (Markdown)</label>
                  <div data-color-mode="light">
                    <MDEditor
                      value={content}
                      onChange={(val) => setContent(val || "")}
                      height={500}
                      className="w-full"
                      textareaProps={{
                        placeholder: "Escribe o pega el texto de la novela aquí..."
                      }}
                    />
                  </div>
                </div>
              )}

              {seriesType === "manga" && (
                <div>
                  <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">
                    URLs de Imágenes (una por línea, en orden de lectura)
                  </label>
                  <textarea
                    value={imagesText}
                    onChange={e => setImagesText(e.target.value)}
                    rows={8}
                    required
                    placeholder="https://example.com/page1.jpg&#10;https://example.com/page2.jpg&#10;https://example.com/page3.jpg"
                    className="w-full resize-y rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] font-mono"
                  />
                  <p className="text-xs text-[var(--pp-muted)] mt-1">
                    {imagesText.split("\n").filter(l => l.trim()).length} páginas
                  </p>
                </div>
              )}

              {seriesType === "anime" && (
                <div>
                  <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">URL del Video (MP4 o M3U8/HLS)</label>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={e => setVideoUrl(e.target.value)}
                    required
                    placeholder="https://cdn.example.com/episode1.mp4"
                    className="w-full rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)]"
                  />
                </div>
              )}

              {!editingChapterId && (
                <div>
                  <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">Estado</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                    className="rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)]"
                  >
                    <option value="published">Publicado</option>
                    <option value="draft">Borrador</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2 border-t border-[var(--pp-border)]">
                <button type="button" onClick={() => setShowForm(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-[var(--pp-muted)] hover:bg-[var(--pp-surface-soft)]">
                  Cancelar
                </button>
                <button type="submit" disabled={submitting} className="flex items-center gap-2 rounded-lg bg-[var(--pp-primary)] px-6 py-2 text-sm font-bold text-white hover:bg-[var(--pp-primary-strong)] disabled:opacity-60">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {editingChapterId ? "Guardar" : "Crear"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Chapter List */}
        <div className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-[var(--pp-muted)]">Cargando capítulos...</div>
          ) : chapters.length === 0 ? (
            <div className="p-12 text-center text-[var(--pp-muted)]">
              <TypeIcon className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>Aún no has agregado capítulos a esta serie.</p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--pp-surface-soft)] text-[var(--pp-muted)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">Nº</th>
                  <th className="px-6 py-3 font-semibold">Título</th>
                  <th className="px-6 py-3 font-semibold">Estado</th>
                  <th className="px-6 py-3 font-semibold">Fecha</th>
                  <th className="px-6 py-3 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pp-border)]">
                {chapters.map(ch => (
                  <tr key={ch.id} className="hover:bg-[var(--pp-surface-soft)]/50 transition">
                    <td className="px-6 py-3 font-bold text-[var(--pp-ink)]">{ch.numero_capitulo}</td>
                    <td className="px-6 py-3 text-[var(--pp-ink)]">{ch.titulo || "—"}</td>
                    <td className="px-6 py-3">
                      {ch.es_publicado ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400">Publicado</span>
                      ) : (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500 ring-1 ring-slate-300/40 dark:bg-slate-500/10 dark:text-slate-400">Borrador</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-[var(--pp-muted)]">
                      {ch.fecha_publicacion ? new Date(ch.fecha_publicacion).toLocaleDateString("es-CL") : "—"}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {ch.eliminado_por_scan ? (
                        <span className="text-xs font-bold text-red-500 uppercase">Eliminando...</span>
                      ) : (
                        <div className="flex items-center justify-end gap-3">
                          <button onClick={() => startEdit(ch)} className="text-sm font-semibold text-[var(--pp-primary)] hover:underline">
                            Editar
                          </button>
                          <button onClick={() => handleDelete(ch)} className="text-[var(--pp-muted)] hover:text-red-500 transition">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
