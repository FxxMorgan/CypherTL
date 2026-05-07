import { useParams, Link } from "react-router-dom";
import useSWR from "swr";
import { Users, Link as LinkIcon, BadgeCheck, ShieldAlert } from "lucide-react";
import { api } from "../utils/api";
import { getGlobalPoster } from "../utils/poster";
import { getTipoLabel, getStatusLabel, resolveImageUrl } from "../utils/branding";
import { generateSlug } from "../utils/seo";
import Navbar from "../components/Navbar";

const fetcher = (url) => api.get(url).then(res => res.data);

export default function ScanProfile() {
  const { slug } = useParams();
  const { data: scan, isLoading, error } = useSWR(`/scans/${slug}`, fetcher);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--pp-bg)]">
        <Navbar />
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--pp-primary)] border-t-transparent" />
        </div>
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="min-h-screen bg-[var(--pp-bg)] flex flex-col items-center justify-center text-center">
        <Navbar />
        <ShieldAlert className="h-16 w-16 text-[var(--pp-muted)] mb-4" />
        <h1 className="text-2xl font-bold text-[var(--pp-ink)]">Scan no encontrado</h1>
        <p className="text-[var(--pp-muted)] mt-2">El grupo que buscas no existe o fue eliminado.</p>
        <Link to="/catalog" className="mt-6 rounded-full bg-[var(--pp-primary)] px-6 py-2.5 font-bold text-white transition hover:opacity-90">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const roleLabels = {
    owner: { text: "Líder", color: "text-amber-600 bg-amber-100 dark:bg-amber-500/20 dark:text-amber-400" },
    editor: { text: "Editor", color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-400" },
    member: { text: "Miembro", color: "text-slate-600 bg-slate-100 dark:bg-slate-500/20 dark:text-slate-400" }
  };

  return (
    <div className="min-h-screen bg-[var(--pp-bg)] pb-20">
      <Navbar />

      {/* Banner */}
      <div className="relative h-64 w-full bg-slate-800 dark:bg-[#1a1a2e]">
        {scan.banner_url && (
          <img src={resolveImageUrl(scan.banner_url)} alt="Banner" className="h-full w-full object-cover opacity-50" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--pp-bg)] via-[var(--pp-bg)]/40 to-transparent" />
      </div>

      <main className="mx-auto max-w-[1200px] px-6 -mt-24 relative z-10">
        {/* Header Info */}
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-end mb-12">
          <div className="h-32 w-32 shrink-0 rounded-2xl border-4 border-[var(--pp-bg)] bg-[var(--pp-surface)] shadow-lg overflow-hidden flex items-center justify-center">
            {scan.logo_url ? (
              <img src={resolveImageUrl(scan.logo_url)} alt="Logo" className="h-full w-full object-cover" />
            ) : (
              <Users className="h-12 w-12 text-[var(--pp-muted)]" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-extrabold text-[var(--pp-ink)]">{scan.nombre}</h1>
              {scan.es_verificado === 1 && (
                <BadgeCheck className="h-8 w-8 text-blue-500 shrink-0" title="Scan Verificado" />
              )}
            </div>
            <p className="mt-2 text-sm text-[var(--pp-muted)] flex items-center gap-4">
              <span className="flex items-center gap-1.5"><Users className="h-4 w-4" /> {scan.miembros_count} Miembros</span>
              {scan.sitio_web && (
                <a href={scan.sitio_web} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[var(--pp-primary)] hover:underline">
                  <LinkIcon className="h-4 w-4" /> Sitio Web
                </a>
              )}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-[1fr_300px] gap-10">
          {/* Main Content: Published Series */}
          <section>
            <div className="mb-6 border-b border-[var(--pp-border)] pb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[var(--pp-ink)]">Proyectos del Scan</h2>
              <span className="text-sm font-medium rounded-full bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] px-3 py-1">
                {scan.series?.length || 0} series
              </span>
            </div>

            {scan.series?.length > 0 ? (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {scan.series.map((item) => (
                  <Link key={item.id} to={`/serie/${generateSlug(item.titulo)}/${item.id}`} className="group text-left block">
                    <div className="aspect-[2/3] overflow-hidden rounded-xl bg-[var(--pp-surface-soft)] shadow-sm transition group-hover:shadow-md group-hover:ring-2 group-hover:ring-[var(--pp-primary)]">
                      <img 
                        src={resolveImageUrl(item.portada_url) || getGlobalPoster()} 
                        alt={item.titulo} 
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105" 
                      />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-[var(--pp-ink)] line-clamp-2">{item.titulo}</h3>
                    <p className="mt-1 text-xs uppercase tracking-widest text-[var(--pp-muted)]">
                      {getTipoLabel(item.tipo)} · {getStatusLabel(item.estado)}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--pp-border)] bg-[var(--pp-surface)] p-12 text-center text-[var(--pp-muted)]">
                Este scan aún no ha publicado ninguna serie.
              </div>
            )}
          </section>

          {/* Sidebar: Description & Members */}
          <aside className="space-y-8">
            {scan.descripcion && (
              <div className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--pp-muted)] mb-3">Acerca del grupo</h3>
                <p className="text-sm text-[var(--pp-ink)] leading-relaxed whitespace-pre-wrap">{scan.descripcion}</p>
              </div>
            )}

            <div className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--pp-muted)] mb-4">Miembros ({scan.miembros?.length})</h3>
              <div className="space-y-4">
                {scan.miembros?.map((m) => (
                  <Link key={m.id} to={`/profile/${m.id}`} className="flex items-center gap-3 group">
                    {m.avatar_url ? (
                      <img src={resolveImageUrl(m.avatar_url)} alt="Avatar" className="h-10 w-10 rounded-full object-cover ring-2 ring-[var(--pp-border)]" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--pp-surface-soft)] text-sm font-bold text-[var(--pp-ink)] ring-2 ring-[var(--pp-border)]">
                        {m.nombre_visible ? m.nombre_visible[0].toUpperCase() : "U"}
                      </div>
                    )}
                    <div className="flex-1 overflow-hidden">
                      <p className="text-sm font-bold text-[var(--pp-ink)] truncate group-hover:text-[var(--pp-primary)] transition">
                        {m.nombre_visible || `Usuario ${m.id}`}
                      </p>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${roleLabels[m.rol]?.color}`}>
                        {roleLabels[m.rol]?.text}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
