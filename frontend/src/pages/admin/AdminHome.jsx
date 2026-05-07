import { useMemo } from "react";
import useSWR from "swr";
import { api } from "../../utils/api";

const fetcher = (url) => api.get(url);

export default function AdminHome() {
  const { data, isLoading, error } = useSWR("/admin/series?page=1&limit=200", fetcher);

  const series = data?.data || [];

  const stats = useMemo(() => {
    const totals = {
      total: series.length,
      novelas: 0,
      mangas: 0,
      animes: 0,
      publicadas: 0,
      borradores: 0,
    };

    series.forEach((item) => {
      if (item.tipo === "novela") totals.novelas += 1;
      if (item.tipo === "manga") totals.mangas += 1;
      if (item.tipo === "anime") totals.animes += 1;
      if (Number(item.es_publica) === 1) totals.publicadas += 1;
      else totals.borradores += 1;
    });

    return totals;
  }, [series]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">Panel de Control</h1>
        <p className="mt-2 text-slate-600">Resumen operacional del contenido publicado y borradores.</p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
          No se pudo cargar el dashboard. Intenta nuevamente.
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Total de obras</p>
          <p className="mt-2 text-4xl font-bold text-indigo-700">{isLoading ? "..." : stats.total}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Publicadas</p>
          <p className="mt-2 text-4xl font-bold text-emerald-700">{isLoading ? "..." : stats.publicadas}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Borradores</p>
          <p className="mt-2 text-4xl font-bold text-amber-600">{isLoading ? "..." : stats.borradores}</p>
        </article>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Novelas</p>
          <p className="mt-2 text-4xl font-bold text-slate-900">{isLoading ? "..." : stats.novelas}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Mangas/Webtoon</p>
          <p className="mt-2 text-4xl font-bold text-slate-900">{isLoading ? "..." : stats.mangas}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Anime</p>
          <p className="mt-2 text-4xl font-bold text-slate-900">{isLoading ? "..." : stats.animes}</p>
        </article>
      </section>
    </div>
  );
}