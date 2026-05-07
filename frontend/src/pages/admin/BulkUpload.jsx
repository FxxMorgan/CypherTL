import { useState, useCallback, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";
import { Upload, FileText, CheckCircle, XCircle, ArrowLeft, Loader2, Trash2, AlertTriangle } from "lucide-react";

const fetcher = (url) => api.get(url);

export default function BulkUpload() {
  const { seriesId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const { data: seriesData } = useSWR(seriesId ? `/admin/series/${seriesId}` : null, fetcher);
  const series = seriesData?.data || seriesData;

  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const addFiles = useCallback((newFiles) => {
    const txtFiles = Array.from(newFiles).filter(
      (f) => f.name.endsWith(".txt") || f.type === "text/plain"
    );
    if (txtFiles.length === 0) return;

    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const unique = txtFiles.filter((f) => !existingNames.has(f.name));
      return [...prev, ...unique].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    });
    setResults(null);
    setError(null);
  }, []);

  const removeFile = (name) => {
    setFiles((prev) => prev.filter((f) => f.name !== name));
  };

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setError(null);
    setResults(null);

    try {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));

      const res = await api.post(`/admin/novels/${seriesId}/chapters/bulk-txt`, form, {
        timeout: 120000, // 2 min for large batches
      });

      setResults(res);
      // Clear successfully uploaded files
      const failedNames = new Set(
        (res.results || []).filter((r) => !r.success).map((r) => r.file)
      );
      setFiles((prev) => prev.filter((f) => failedNames.has(f.name)));
    } catch (err) {
      setError(err.message || "Error al subir los archivos.");
    } finally {
      setUploading(false);
    }
  };

  const seriesTitle = series?.titulo || `Serie #${seriesId}`;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate(`/admin/series/${seriesId}/chapters`)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
        >
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subida Masiva de Capítulos</h1>
          <p className="text-sm text-slate-500 mt-1">
            Novela: <span className="font-semibold text-indigo-600">{seriesTitle}</span>
          </p>
        </div>
      </div>

      {/* Format guide */}
      <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-800 mb-2">Formato esperado del TXT</p>
            <pre className="text-xs text-amber-700 bg-amber-100/60 rounded-lg p-3 overflow-x-auto font-mono leading-relaxed">
{`Línea 1:  # Título de la Serie
Línea 2:  (vacía)
Línea 3:  ## Capitulo N - Nombre del Capítulo
Línea 4+: Contenido del capítulo...`}
            </pre>
            <p className="text-xs text-amber-600 mt-2">
              Se agrega <span className="font-bold">" - español"</span> al título automáticamente. Los capítulos existentes se actualizan.
            </p>
          </div>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
        className="mb-6 flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-10 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-all group"
      >
        <div className="rounded-full bg-indigo-100 p-4 group-hover:bg-indigo-200 transition">
          <Upload className="h-8 w-8 text-indigo-600" />
        </div>
        <p className="text-sm font-semibold text-slate-700">
          Arrastra archivos .txt aquí o haz clic para seleccionar
        </p>
        <p className="text-xs text-slate-400">Hasta 100 archivos · Máx 5MB cada uno</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,text/plain"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50">
            <span className="text-sm font-bold text-slate-700">
              {files.length} archivo{files.length !== 1 ? "s" : ""} listos
            </span>
            <button
              onClick={() => setFiles([])}
              className="text-xs text-rose-500 font-semibold hover:text-rose-700 transition"
            >
              Limpiar todo
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {files.map((f) => (
              <div key={f.name} className="flex items-center justify-between px-5 py-2.5 hover:bg-slate-50 transition">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span className="text-sm text-slate-700 truncate">{f.name}</span>
                  <span className="text-[10px] text-slate-400 font-semibold flex-shrink-0">
                    {(f.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); removeFile(f.name); }}
                  className="p-1 text-slate-400 hover:text-rose-500 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload button */}
      {files.length > 0 && !results && (
        <div className="mb-6 flex justify-end">
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-700 transition disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Subiendo {files.length} archivos...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" /> Subir {files.length} capítulo{files.length !== 1 ? "s" : ""}
              </>
            )}
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50">
            <h3 className="text-base font-bold text-slate-800">Resultado de la subida</h3>
            <p className="text-sm text-slate-500 mt-1">
              <span className="font-bold text-emerald-600">{results.uploaded}</span> subidos
              {results.errors > 0 && (
                <> · <span className="font-bold text-rose-600">{results.errors}</span> con errores</>
              )}
              {" "}de {results.total} totales
            </p>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {(results.results || []).map((r, i) => (
              <div key={i} className={`flex items-start gap-3 px-5 py-3 ${r.success ? "" : "bg-rose-50/50"}`}>
                {r.success ? (
                  <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-700 truncate">{r.file}</p>
                  {r.success ? (
                    <p className="text-xs text-slate-500">
                      Cap. {r.chapter_number} — "{r.title}" — {r.words} palabras · {r.reading_minutes} min
                      {r.created ? " (nuevo)" : " (actualizado)"}
                    </p>
                  ) : (
                    <p className="text-xs text-rose-600">{r.error}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="px-5 py-4 border-t border-slate-100 flex justify-end gap-3">
            <Link
              to={`/admin/series/${seriesId}/chapters`}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Ver capítulos
            </Link>
            {files.length > 0 && (
              <button
                onClick={() => { setResults(null); }}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 transition"
              >
                Reintentar fallidos
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
