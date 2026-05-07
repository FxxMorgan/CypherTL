import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useSWR, { mutate } from 'swr';
import { api } from '../../utils/api';
import MDEditor from '@uiw/react-md-editor';

const fetcher = (url) => api.get(url);

export default function ChapterForm() {
  const { seriesId, chapterId } = useParams();
  const isEdit = Boolean(chapterId);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { data: chapterResponse, isLoading: loadingChapter } = useSWR(
    isEdit ? `/admin/series/${seriesId}/chapters/${chapterId}` : null,
    fetcher
  );

  const [formData, setFormData] = useState({
    chapter_number: '',
    title: '',
    content: '',
    content_format: 'markdown',
    status: 'published',
    publish_at: new Date().toISOString().slice(0, 16)
  });

  useEffect(() => {
    if (!isEdit) return;
    const item = chapterResponse?.data;
    if (!item) return;

    const publishAt = item.fecha_publicacion
      ? new Date(item.fecha_publicacion).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16);

    setFormData({
      chapter_number: item.numero_capitulo ?? '',
      title: item.titulo || '',
      content: item.content || '',
      content_format: item.content_format || 'markdown',
      status: item.status || (item.es_publicado ? 'published' : 'draft'),
      publish_at: publishAt,
    });
  }, [isEdit, chapterResponse]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleEditorChange = (value) => {
    setFormData(prev => ({ ...prev, content: value || "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isEdit) {
        await api.put(`/admin/novels/${seriesId}/chapters/${chapterId}`, formData);
      } else {
        await api.post(`/admin/novels/${seriesId}/chapters`, formData);
      }
      await mutate(
        key => typeof key === 'string' && key.startsWith(`/admin/series/${seriesId}/chapters`),
        undefined,
        { revalidate: true }
      );
      navigate(`/admin/series/${seriesId}/chapters`);
    } catch (err) {
      setError(err.message || 'Error al guardar el capítulo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <h2 className="text-3xl font-bold text-slate-900 mb-6">{isEdit ? 'Editar Capítulo de Novela' : 'Agregar Capítulo de Novela'}</h2>
      {loadingChapter && <div className="bg-slate-100 text-slate-700 p-3 rounded-xl mb-4">Cargando capítulo...</div>}
      {error && <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-6">{error}</div>}
      
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl border border-slate-200 space-y-6">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
           <label className="block text-sm font-medium text-slate-600">Nº Capítulo</label>
           <input type="number" step="any" name="chapter_number" required value={formData.chapter_number} onChange={handleChange} className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Ej: 1" />
          </div>
          <div className="space-y-2">
           <label className="block text-sm font-medium text-slate-600">Título del Capítulo (Opcional)</label>
           <input type="text" name="title" value={formData.title} onChange={handleChange} className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Ej: El comienzo" />
          </div>
        </div>

        <div className="space-y-2">
           <label className="block text-sm font-medium text-slate-600">Contenido</label>
           {formData.content_format === "markdown" ? (
             <div data-color-mode="light">
               <MDEditor
                 value={formData.content}
                 onChange={handleEditorChange}
                 height={500}
                 className="w-full"
                 textareaProps={{
                   placeholder: "Escribe el contenido del capítulo aquí (Markdown)..."
                 }}
               />
             </div>
           ) : (
             <textarea 
               name="content" 
               required 
               value={formData.content} 
               onChange={handleChange} 
               rows="15" 
               className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm leading-relaxed" 
               placeholder="Escribe el contenido del capítulo aquí..."></textarea>
           )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-600">Formato</label>
            <select name="content_format" value={formData.content_format} onChange={handleChange} className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="markdown">Markdown</option>
                  <option value="html">HTML</option>
                  <option value="plain">Texto Plano</option>
               </select>
            </div>
            <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-600">Estado</label>
            <select name="status" value={formData.status} onChange={handleChange} className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option value="published">Publicado</option>
                  <option value="draft">Borrador</option>
               </select>
            </div>
            <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-600">Fecha de Publicación</label>
            <input type="datetime-local" name="publish_at" value={formData.publish_at} onChange={handleChange} className="w-full bg-white border border-slate-300 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
        </div>

        <div className="flex justify-end pt-6 border-t border-slate-200">
         <button type="button" onClick={() => navigate(`/admin/series/${seriesId}/chapters`)} className="px-6 py-3 text-slate-500 hover:text-slate-800 transition-colors mr-4">Cancelar</button>
          <button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-8 rounded-lg shadow-lg hover:shadow-indigo-500/25 transition-all outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50">
            {loading ? 'Guardando...' : isEdit ? 'Actualizar Capítulo' : 'Guardar Capítulo'}
          </button>
        </div>
      </form>
    </div>
  );
}
