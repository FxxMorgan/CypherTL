import { useMemo } from "react";
import useSWR from "swr";
import { Users, BookOpen, Layers, MessageSquare, TrendingUp, Award, Calendar } from "lucide-react";
import { api } from "../../utils/api";
import { resolveImageUrl } from "../../utils/branding";

const fetcher = (url) => api.get(url);

export default function AdminAnalytics() {
  const { data, isLoading, error } = useSWR("/admin/analytics", fetcher);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <p>Cargando métricas...</p>
        </div>
      </div>
    );
  }

  if (error || !data?.success) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
        Error al cargar las métricas. Revisa tu conexión o intenta más tarde.
      </div>
    );
  }

  const { metrics, top_series, top_scans, recent_comments } = data;

  const STATS = [
    { label: "Usuarios Totales", value: metrics.total_users, change: `+${metrics.recent_users} esta semana`, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Obras Publicadas", value: metrics.total_series, change: "Catálogo", icon: BookOpen, color: "text-emerald-600", bg: "bg-emerald-100" },
    { label: "Capítulos", value: metrics.total_chapters, change: "Contenido", icon: Layers, color: "text-indigo-600", bg: "bg-indigo-100" },
    { label: "Comentarios", value: metrics.total_comments, change: "Interacción", icon: MessageSquare, color: "text-rose-600", bg: "bg-rose-100" },
  ];

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Analíticas Generales</h1>
        <p className="text-slate-500">Resumen de la actividad en la plataforma</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat, idx) => (
          <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bg}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900">{stat.value.toLocaleString()}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <span className="font-medium text-slate-600">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Top Series */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4 flex items-center gap-2 bg-slate-50">
            <Award className="h-5 w-5 text-indigo-600" />
            <h2 className="font-bold text-slate-900">Series más activas</h2>
          </div>
          <div className="p-0 flex-1">
            {top_series.length === 0 ? (
              <div className="p-6 text-center text-slate-500">No hay datos suficientes</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {top_series.map((s, idx) => (
                  <li key={s.id} className="flex items-center justify-between p-4 hover:bg-slate-50 transition">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-800 line-clamp-1">{s.titulo}</span>
                    </div>
                    <span className="text-sm font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                      {s.chapters_count} cap.
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Top Scans */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4 flex items-center gap-2 bg-slate-50">
            <Users className="h-5 w-5 text-blue-600" />
            <h2 className="font-bold text-slate-900">Scans con más proyectos</h2>
          </div>
          <div className="p-0 flex-1">
            {top_scans.length === 0 ? (
              <div className="p-6 text-center text-slate-500">No hay scans activos</div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {top_scans.map((sc, idx) => (
                  <li key={sc.id} className="flex items-center justify-between p-4 hover:bg-slate-50 transition">
                    <div className="flex items-center gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-slate-800 line-clamp-1">{sc.nombre}</span>
                    </div>
                    <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                      {sc.series_count} series
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

      </div>

      {/* Recent Comments */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center gap-2 bg-slate-50">
          <MessageSquare className="h-5 w-5 text-rose-600" />
          <h2 className="font-bold text-slate-900">Comentarios Recientes</h2>
        </div>
        <div className="p-0">
          {recent_comments.length === 0 ? (
            <div className="p-6 text-center text-slate-500">No hay comentarios recientes</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent_comments.map((c) => (
                <li key={c.id} className="p-6 hover:bg-slate-50 transition">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{c.nombre_visible}</span>
                      <span className="text-sm text-slate-500">en {c.serie_titulo}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="h-3 w-3" />
                      {new Date(c.fecha_creacion).toLocaleDateString("es-CL")}
                    </div>
                  </div>
                  <p className="text-slate-700 italic border-l-2 border-slate-200 pl-3">"{c.contenido}"</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

    </div>
  );
}
