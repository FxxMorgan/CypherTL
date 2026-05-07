import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSeries } from "../../hooks/useSeries";
import { resolveImageUrl } from "../../utils/branding";
import { getGlobalPoster } from "../../utils/poster";
import { api } from "../../utils/api";

export default function SeriesList() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const navigate = useNavigate();

  const { series, pagination, isLoading, error, mutate } = useSeries(page, 20, search, type);

  const removeSeries = async (id, title) => {
    const ok = window.confirm(`Eliminar la serie "${title}" y todos sus capitulos? Esta accion no se puede deshacer.`);
    if (!ok) return;

    try {
      await api.delete(`/admin/series/${id}`);
      mutate();
    } catch (err) {
      window.alert(err.message || "No se pudo eliminar la serie");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-5xl font-bold tracking-tight text-slate-900">Resumen de Biblioteca</h1>
          <p className="mt-2 text-slate-600">Metricas generales del portal</p>
        </div>
        <button
          onClick={() => navigate("/admin/series/new")}
          className="rounded-full bg-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-[0_20px_40px_-20px_rgba(67,56,202,0.8)]"
        >
          + Subir Nuevo Contenido
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Total de Obras</p>
          <p className="mt-3 text-5xl font-bold text-indigo-700">{pagination.total || 0}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Pagina Actual</p>
          <p className="mt-3 text-5xl font-bold text-indigo-700">{page}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Tipos Activos</p>
          <p className="mt-3 text-5xl font-bold text-indigo-700">{type ? 1 : 3}</p>
        </article>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-3xl font-semibold text-slate-900">Gestion de Contenido</h2>
          <div className="flex gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por titulo"
              className="rounded-full border border-slate-200 px-4 py-2 text-sm outline-none"
            />
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm outline-none"
            >
              <option value="">Todos</option>
              <option value="novela">Novela</option>
              <option value="manga">Manga</option>
              <option value="anime">Anime</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <p className="rounded-xl bg-slate-50 p-4 text-slate-600">Cargando contenido...</p>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-4 text-red-700">Error: {error.message}</p>
        ) : series.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-slate-600">No se encontraron obras para este filtro.</p>
        ) : (
          <div className="space-y-2">
            {series.map((s) => (
              <article key={s.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-4">
                <div className="h-16 w-12 overflow-hidden rounded-lg bg-slate-100">
                  <img src={resolveImageUrl(s.portada_url) || getGlobalPoster()} alt={s.titulo || "Poster"} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xl font-semibold text-slate-900">{s.titulo}</h3>
                  <p className="text-sm text-slate-500">Por {s.autor || "Autor no definido"}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">
                  {s.tipo}
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.es_publica ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>
                  {s.es_publica ? "Publicado" : "Borrador"}
                </span>
                <button
                  onClick={() => navigate(`/admin/series/${s.id}/edit`)}
                  className="rounded-full border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700"
                >
                  Editar
                </button>
                <button
                  onClick={() => navigate(`/admin/series/${s.id}/chapters`)}
                  className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Capitulos
                </button>
                <button
                  onClick={() => removeSeries(s.id, s.titulo)}
                  className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700"
                >
                  Eliminar
                </button>
              </article>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm text-slate-600">Pagina {page} de {pagination.totalPages || 1}</span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPages || 1))}
            disabled={page >= (pagination.totalPages || 1)}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </section>
    </div>
  );
}
