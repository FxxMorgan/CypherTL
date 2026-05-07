import { useState } from "react";
import useSWR from "swr";
import { CheckCircle, XCircle, Clock, AlertCircle, Loader2 } from "lucide-react";
import { api } from "../../utils/api";
import { getTipoLabel } from "../../utils/branding";

const fetcher = (url) => api.get(url).then(res => res.data);

export default function ScanModeration() {
  const { data: pendingSeries, mutate, isLoading } = useSWR("/admin/pending", fetcher);
  const [processingId, setProcessingId] = useState(null);

  const handleApprove = async (seriesId) => {
    if (!confirm("¿Aprobar esta serie para publicación pública?")) return;
    setProcessingId(seriesId);
    try {
      await api.put(`/admin/series/${seriesId}/approve`);
      await mutate();
    } catch (err) {
      alert(err.message || "Error al aprobar");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (seriesId) => {
    if (!confirm("¿Rechazar y eliminar esta serie enviada por el scan? Esta acción es irreversible.")) return;
    setProcessingId(seriesId);
    try {
      await api.put(`/admin/series/${seriesId}/reject`);
      await mutate();
    } catch (err) {
      alert(err.message || "Error al rechazar");
    } finally {
      setProcessingId(null);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500">Cargando cola de moderación...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Clock className="h-6 w-6 text-indigo-500" /> Cola de Moderación (Scans)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Revisa las series subidas por los Scan Groups antes de que sean públicas en la plataforma.
        </p>
      </div>

      {(!pendingSeries || pendingSeries.length === 0) ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
          <CheckCircle className="mx-auto h-12 w-12 text-emerald-400 mb-4" />
          <h3 className="text-lg font-bold text-slate-700">¡Todo al día!</h3>
          <p className="text-slate-500 mt-2">No hay series pendientes de revisión en este momento.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {pendingSeries.map((series) => (
            <div key={series.id} className="flex flex-col md:flex-row gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
              <div className="h-48 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-100 shadow-sm">
                {series.portada_url ? (
                  <img src={series.portada_url} alt="Portada" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">Sin Portada</div>
                )}
              </div>
              
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">{series.titulo}</h3>
                      <p className="text-sm font-semibold text-slate-500 mt-1">
                        Subido por <span className="text-indigo-600">{series.scan_nombre || "Scan Desconocido"}</span>
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-600">
                      {getTipoLabel(series.tipo)}
                    </span>
                  </div>
                  <p className="mt-4 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {series.sinopsis || "Sin sinopsis."}
                  </p>
                  <p className="mt-3 text-xs text-slate-400 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" /> Enviado el {new Date(series.created_at).toLocaleDateString("es-CL", { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <button
                    onClick={() => handleApprove(series.id)}
                    disabled={processingId === series.id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 font-bold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                  >
                    {processingId === series.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                    Aprobar y Publicar
                  </button>
                  <button
                    onClick={() => handleReject(series.id)}
                    disabled={processingId === series.id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    {processingId === series.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                    Rechazar (Eliminar)
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
