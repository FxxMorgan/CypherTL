import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate } from 'swr';
import { api } from '../../utils/api';
import { Film, Link2, Image, Clock, Save, ArrowLeft, Eye, EyeOff } from 'lucide-react';

const fetcher = (url) => api.get(url);

export default function AnimeChapterForm() {
  const { seriesId, chapterId } = useParams();
  const isEdit = Boolean(chapterId);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { data: chapterResponse, isLoading: loadingChapter } = useSWR(
    isEdit ? `/admin/series/${seriesId}/chapters/${chapterId}` : null,
    fetcher
  );
  const { data: seriesInfo } = useSWR(`/admin/series/${seriesId}`, fetcher);

  const [formData, setFormData] = useState({
    episode_number: '',
    title: '',
    summary: '',
    video_url: '',
    thumbnail_url: '',
    duration: '',
    status: 'published',
    publish_at: new Date().toISOString().slice(0, 16),
  });

  useEffect(() => {
    if (!isEdit) return;
    const item = chapterResponse?.data;
    if (!item) return;
    setFormData({
      episode_number: item.numero_capitulo ?? '',
      title: item.titulo || '',
      summary: item.resumen || '',
      video_url: item.video_url || item.m3u8_url || '',
      thumbnail_url: item.thumbnail_url || '',
      duration: item.duration_minutes || '',
      status: item.es_publicado ? 'published' : 'draft',
      publish_at: item.fecha_publicacion
        ? new Date(item.fecha_publicacion).toISOString().slice(0, 16)
        : new Date().toISOString().slice(0, 16),
    });
  }, [isEdit, chapterResponse]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Detect HLS vs MP4 from URL for the badge indicator
  const isHls = formData.video_url.includes('.m3u8');
  const isMp4 = formData.video_url.includes('.mp4');
  const urlBadge = isHls ? 'HLS / m3u8' : isMp4 ? 'MP4 directo' : formData.video_url ? 'URL detectada' : null;
  const urlBadgeColor = isHls ? 'bg-purple-100 text-purple-700' : isMp4 ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isEdit) {
        await api.put(`/admin/anime/${seriesId}/episodes/${chapterId}`, formData);
      } else {
        await api.post(`/admin/anime/${seriesId}/episodes`, formData);
      }
      await mutate(
        key => typeof key === 'string' && key.startsWith(`/admin/series/${seriesId}/chapters`),
        undefined,
        { revalidate: true }
      );
      navigate(`/admin/series/${seriesId}/chapters`);
    } catch (err) {
      setError(err.message || 'Error al guardar el episodio.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => navigate(`/admin/series/${seriesId}/chapters`)}
          className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition shadow-sm"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-violet-600" />
            <h2 className="text-2xl font-bold text-slate-900">
              {isEdit ? 'Editar Episodio' : 'Nuevo Episodio de Anime'}
            </h2>
          </div>
          {seriesInfo?.data?.titulo && (
            <p className="text-sm text-slate-500 mt-0.5">en {seriesInfo.data.titulo}</p>
          )}
        </div>
      </div>

      {loadingChapter && (
        <div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600 border border-slate-200">
          Cargando episodio...
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* Nº y Título */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Información básica</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Nº Episodio *</label>
              <input
                type="number"
                step="any"
                name="episode_number"
                required
                min="0"
                value={formData.episode_number}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                placeholder="1"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Título del Episodio</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                placeholder="Ej: El despertar"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">Sinopsis / Descripción</label>
            <textarea
              name="summary"
              value={formData.summary}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              placeholder="Descripción breve del episodio..."
            />
          </div>
        </div>

        {/* Video URL */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">Video</h3>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700 flex items-center gap-1.5">
              <Link2 className="h-4 w-4 text-violet-500" />
              URL del Video *
              {urlBadge && (
                <span className={`ml-2 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${urlBadgeColor}`}>
                  {urlBadge}
                </span>
              )}
            </label>
            <input
              type="url"
              name="video_url"
              required
              value={formData.video_url}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              placeholder="https://cdn.ejemplo.com/video.m3u8  ó  .../video.mp4"
            />
            <p className="text-xs text-slate-400">
              Soporta HLS (.m3u8) y MP4 directo. Se auto-detecta el tipo por la extensión.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700 flex items-center gap-1.5">
              <Image className="h-4 w-4 text-slate-400" />
              URL Miniatura (Thumbnail)
            </label>
            <input
              type="url"
              name="thumbnail_url"
              value={formData.thumbnail_url}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              placeholder="https://cdn.ejemplo.com/thumb.jpg  (opcional)"
            />
          </div>

          {/* Thumbnail preview */}
          {formData.thumbnail_url && (
            <div className="rounded-xl overflow-hidden border border-slate-200 aspect-video max-w-xs bg-slate-100">
              <img
                src={formData.thumbnail_url}
                alt="Thumbnail preview"
                className="h-full w-full object-cover"
                onError={e => { e.target.style.display = 'none'; }}
              />
            </div>
          )}
        </div>

        {/* Publicación */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-5">Publicación</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-400" />
                Duración (min)
              </label>
              <input
                type="number"
                name="duration"
                min="1"
                value={formData.duration}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                placeholder="24"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                {formData.status === 'published' ? <Eye className="h-4 w-4 text-emerald-500" /> : <EyeOff className="h-4 w-4 text-slate-400" />}
                Estado
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              >
                <option value="published">Publicado</option>
                <option value="draft">Borrador</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">Fecha de Publicación</label>
              <input
                type="datetime-local"
                name="publish_at"
                value={formData.publish_at}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => navigate(`/admin/series/${seriesId}/chapters`)}
            className="rounded-full border border-slate-300 px-6 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-full bg-violet-600 hover:bg-violet-700 text-white font-semibold px-8 py-2.5 text-sm shadow-lg shadow-violet-500/20 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Guardando...' : isEdit ? 'Actualizar Episodio' : 'Publicar Episodio'}
          </button>
        </div>
      </form>
    </div>
  );
}
