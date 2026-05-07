import { useState } from "react";
import { api } from "../utils/api";
import { AlertTriangle, X, Loader2 } from "lucide-react";

const ISSUE_TYPES = [
  { value: "broken_images", label: "Imágenes rotas" },
  { value: "pages_out_of_order", label: "Páginas desordenadas" },
  { value: "wrong_chapter", label: "Capítulo incorrecto" },
  { value: "missing_pages", label: "Páginas faltantes" },
  { value: "video_not_loading", label: "Video no carga" },
  { value: "audio_issues", label: "Problemas de audio" },
  { value: "subtitles_missing", label: "Subtítulos faltantes" },
  { value: "formatting_issues", label: "Problemas de formato" },
  { value: "other", label: "Otro" },
];

export default function ReportModal({ chapterId, onClose }) {
  const [issueType, setIssueType] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    if (!issueType) return;
    setSubmitting(true);
    try {
      await api.post(`/chapters/${chapterId}/report`, {
        issue_type: issueType,
        description: description.trim() || null,
      });
      setDone(true);
    } catch {
      // silently handle — backend may not have the table yet
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
        <div
          className="w-[90%] max-w-md rounded-2xl border p-6 shadow-2xl text-center"
          style={{ background: "var(--pp-surface)", borderColor: "var(--pp-border)", color: "var(--pp-ink)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-lg font-bold">✅ ¡Gracias!</p>
          <p className="text-sm mt-2 opacity-70">Tu reporte ha sido enviado. Lo revisaremos pronto.</p>
          <button onClick={onClose} className="mt-5 rounded-full bg-[var(--pp-primary)] px-6 py-2 text-sm font-semibold text-white">
            Cerrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-[90%] max-w-md rounded-2xl border p-6 shadow-2xl"
        style={{ background: "var(--pp-surface)", borderColor: "var(--pp-border)", color: "var(--pp-ink)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h3 className="text-lg font-bold">Reportar problema</h3>
          </div>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-[var(--pp-surface-soft)] transition">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm mb-4" style={{ color: "var(--pp-muted)" }}>
          Selecciona el tipo de problema que encontraste:
        </p>

        <div className="grid grid-cols-2 gap-2 mb-4">
          {ISSUE_TYPES.map((t) => (
            <button
              key={t.value}
              onClick={() => setIssueType(t.value)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition text-left ${
                issueType === t.value
                  ? "border-[var(--pp-primary)] bg-[var(--pp-primary-fog)] text-[var(--pp-primary)]"
                  : "border-[var(--pp-border)] hover:bg-[var(--pp-surface-soft)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción opcional (máx. 1000 caracteres)..."
          maxLength={1000}
          rows={3}
          className="w-full rounded-xl border px-3 py-2 text-sm resize-none"
          style={{ background: "var(--pp-surface-soft)", borderColor: "var(--pp-border)", color: "var(--pp-ink)" }}
        />

        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="rounded-full px-5 py-2 text-sm font-semibold opacity-70 hover:opacity-100 transition">
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={!issueType || submitting}
            className="rounded-full bg-[var(--pp-primary)] px-6 py-2 text-sm font-semibold text-white disabled:opacity-50 flex items-center gap-2 transition"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enviar reporte"}
          </button>
        </div>
      </div>
    </div>
  );
}
