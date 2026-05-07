import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Upload, Link as LinkIcon, Loader2 } from "lucide-react";
import { api } from "../utils/api";
import { useUserAuth } from "../hooks/useUserAuth";
import Navbar from "../components/Navbar";

export default function CreateScan() {
  const navigate = useNavigate();
  const { user } = useUserAuth();
  
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [sitioWeb, setSitioWeb] = useState("");
  const [logoPreview, setLogoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  
  const fileInputRef = useRef(null);

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 4 * 1024 * 1024) {
      setError("El logo no debe superar los 4MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => setLogoPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError("El nombre es requerido");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await api.post("/scans", {
        nombre,
        descripcion,
        sitio_web: sitioWeb,
        logo_upload: logoPreview
      });
      
      if (res.success) {
        navigate(`/scan/${res.data.slug}`);
      }
    } catch (err) {
      setError(err.message || "Error al crear el scan. Asegúrate de no tener ya uno creado.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--pp-bg)]">
        <Navbar />
        <div className="flex h-screen items-center justify-center">
          <p className="text-[var(--pp-muted)]">Debes iniciar sesión para crear un scan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--pp-bg)] pb-20">
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 pt-32">
        <div className="mb-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--pp-primary-fog)] text-[var(--pp-primary-strong)] mb-4">
            <Users className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-[var(--pp-ink)]">Crear tu Scan Group</h1>
          <p className="mt-3 text-[var(--pp-muted)] max-w-xl mx-auto">
            Forma tu propio grupo de traducción, invita a otros miembros y publica series en CypherTL.
            Solo puedes ser dueño de <b>un</b> scan a la vez.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-8 shadow-sm">
          {error && (
            <div className="mb-6 rounded-xl bg-red-50 p-4 text-sm font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Nombre del Scan</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Morgan Scans"
                className="w-full rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
                maxLength={100}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Logo</label>
              <div className="flex items-center gap-6">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-[var(--pp-border)] bg-[var(--pp-surface-soft)] text-[var(--pp-muted)] hover:border-[var(--pp-primary)] transition"
                >
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo preview" className="h-full w-full object-cover" />
                  ) : (
                    <Upload className="h-6 w-6" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm text-[var(--pp-muted)] mb-2">
                    Sube un logo en formato JPG o PNG. Tamaño recomendado: 256x256px. Máximo 4MB.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-[var(--pp-border)] px-4 py-2 text-sm font-semibold text-[var(--pp-ink)] hover:bg-[var(--pp-surface-soft)] transition"
                  >
                    Seleccionar archivo
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Descripción</label>
              <textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="¿Qué tipo de series traducen? ¿Cuál es su historia?"
                rows={4}
                maxLength={2000}
                className="w-full resize-none rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[var(--pp-ink)] mb-2">Sitio Web / Discord (Opcional)</label>
              <div className="relative">
                <LinkIcon className="absolute left-4 top-3.5 h-5 w-5 text-[var(--pp-muted)]" />
                <input
                  type="url"
                  value={sitioWeb}
                  onChange={(e) => setSitioWeb(e.target.value)}
                  placeholder="https://discord.gg/..."
                  className="w-full rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] pl-12 pr-4 py-3 text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-1 focus:ring-[var(--pp-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-[var(--pp-border)] pt-8 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-[var(--pp-primary-strong)] px-8 py-3.5 font-bold text-white transition hover:bg-[var(--pp-primary)] disabled:opacity-70"
            >
              {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              Crear Scan Group
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
