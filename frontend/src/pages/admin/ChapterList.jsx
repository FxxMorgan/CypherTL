import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";

const fetcher = (url) => api.get(url);

export default function ChapterList() {
  const { seriesId } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  
  const { data, error, isLoading, mutate } = useSWR(`/admin/series/${seriesId}/chapters?page=${page}&limit=50`, fetcher);
  const { data: seriesInfo } = useSWR(`/admin/series/${seriesId}`, fetcher);

  if (isLoading) return <div className="text-slate-600">Cargando capitulos...</div>;
  if (error) return <div className="text-red-700">Error al cargar capitulos.</div>;

  const chapters = data?.data || [];
  const seriesType = seriesInfo?.data?.tipo || "novela";

  const removeChapter = async (chapter) => {
    const ok = window.confirm(`Eliminar capítulo ${chapter.numero_capitulo}?`);
    if (!ok) return;

    try {
      await api.delete(`/admin/series/${seriesId}/chapters/${chapter.id}`);
      mutate();
    } catch (err) {
      window.alert(err.message || "No se pudo eliminar el capítulo");
    }
  };

  const editChapter = (chapter) => {
    if (seriesType === "novela") {
      navigate(`/admin/series/${seriesId}/chapters/${chapter.id}/edit/novel`);
    } else if (seriesType === "anime") {
      navigate(`/admin/series/${seriesId}/chapters/${chapter.id}/edit/anime`);
    } else {
      navigate(`/admin/series/${seriesId}/chapters/${chapter.id}/edit/comic`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">Gestionar Capitulos</h1>
        <div className="flex gap-3">
          {seriesType === "novela" && (
            <>
              <Link to={`/admin/series/${seriesId}/chapters/new/novel`} className="rounded-full bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">
                + Capítulo Novela
              </Link>
              <Link to={`/admin/series/${seriesId}/chapters/bulk-upload`} className="rounded-full border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition">
                📄 Subida Masiva TXT
              </Link>
            </>
          )}
          {seriesType === "anime" && (
            <Link to={`/admin/series/${seriesId}/chapters/new/anime`} className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white flex items-center gap-1.5">
              + Episodio Anime
            </Link>
          )}
          {seriesType !== "novela" && seriesType !== "anime" && (
            <Link to={`/admin/series/${seriesId}/chapters/new/comic`} className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">
              + Capítulo Manga
            </Link>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        {chapters.length === 0 ? (
          <p className="p-4 text-slate-600">No hay capitulos creados.</p>
        ) : (
          <div className="space-y-2">
            {chapters.map((c) => (
              <article key={c.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 px-4 py-3">
                <div className="text-3xl font-bold text-slate-900">{c.numero_capitulo}</div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-semibold text-slate-900">{c.titulo || `Capitulo ${c.numero_capitulo}`}</h2>
                  <p className="text-sm text-slate-500">
                    {c.fecha_publicacion ? new Date(c.fecha_publicacion).toLocaleDateString("es-CL") : "Sin fecha"}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${c.es_publicado ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                  {c.es_publicado ? "Publicado" : "Borrador"}
                </span>
                <button onClick={() => editChapter(c)} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
                  Editar
                </button>
                <button onClick={() => removeChapter(c)} className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700">
                  Eliminar
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      {data?.pagination && data.pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm text-slate-600">
            Página {page} de {data.pagination.totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, data.pagination.totalPages))}
            disabled={page >= data.pagination.totalPages}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  );
}
