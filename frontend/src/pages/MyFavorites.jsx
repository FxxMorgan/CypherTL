import { useState } from "react";
import { useNavigate, Navigate, Link } from "react-router-dom";
import useSWR from "swr";
import { api } from "../utils/api";
import { getGlobalPoster } from "../utils/poster";
import { useUserAuth } from "../hooks/useUserAuth";
import { resolveImageUrl } from "../utils/branding";
import { generateSlug } from "../utils/seo";
import { Heart, BookOpen, CheckCircle2, Clock, Star } from "lucide-react";
import Navbar from "../components/Navbar";

const fetcher = (url) => api.get(url);

export default function MyFavorites() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useUserAuth();
  const [typeFilter, setTypeFilter] = useState("");
  const [novelBucket, setNovelBucket] = useState("favorito"); // favorito | por_leer | leido
  const [search, setSearch] = useState("");
  const [statusTick, setStatusTick] = useState(0);

  const { data, isLoading, error } = useSWR(
    isAuthenticated ? "/users/me/bookmarks" : null,
    fetcher
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: 'var(--pp-bg)' }}>
        <span className="text-[var(--pp-muted)]">Cargando...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login?next=/favoritos" replace />;
  }

  const bookmarks = Array.isArray(data) ? data : data?.data || data?.items || [];
  const statusStorageKey = `cypher_fav_status:v1:user=${user?.id || "anon"}`;

  const getLocalStatus = (seriesId) => {
    try {
      const raw = localStorage.getItem(statusStorageKey);
      if (!raw) return "favorito";
      const parsed = JSON.parse(raw);
      const v = parsed?.[String(seriesId)];
      return v === "leido" || v === "por_leer" || v === "favorito" ? v : "favorito";
    } catch {
      return "favorito";
    }
  };

  const setLocalStatus = (seriesId, status) => {
    try {
      const raw = localStorage.getItem(statusStorageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      parsed[String(seriesId)] = status;
      localStorage.setItem(statusStorageKey, JSON.stringify(parsed));
      setStatusTick((t) => t + 1);
    } catch {
      // noop
    }
  };

  const s = search.trim().toLowerCase();
  const filtered = bookmarks.filter((it) => {
    if (typeFilter && it.tipo !== typeFilter) return false;
    if (s) {
      const hay = `${it.titulo || ""} ${it.slug || ""}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    if (it.tipo === "novela") {
      const st = getLocalStatus(it.id);
      if (novelBucket && st !== novelBucket) return false;
    }
    return true;
  });
  // statusTick is used only to force recompute after localStorage writes
  void statusTick;

  return (
    <div className="min-h-screen pb-28 md:pb-16" style={{ background: 'var(--pp-bg)' }}>
      <Navbar />

      <main className="mx-auto max-w-5xl px-5 pt-28 md:px-10">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Heart className="h-5 w-5 text-rose-500" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">Tu biblioteca</p>
          </div>
          <h1 className="pp-headline text-4xl text-[var(--pp-ink)]">
            Mis Favoritos
          </h1>
          <p className="mt-2 text-[var(--pp-muted)]">
            {bookmarks.length} {bookmarks.length === 1 ? "obra guardada" : "obras guardadas"}
          </p>
        </div>

        <div className="mb-6 grid gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar en tus guardados…"
            className="w-full rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-sm outline-none text-[var(--pp-ink)]"
          />

          <div className="flex flex-wrap gap-2">
            {[
              { id: "", label: "Todo" },
              { id: "novela", label: "Novelas" },
              { id: "manga", label: "Manga" },
              { id: "anime", label: "Anime" },
            ].map((t) => (
              <button
                key={t.id || "all"}
                onClick={() => setTypeFilter(t.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  typeFilter === t.id
                    ? "bg-[var(--pp-primary)] text-white"
                    : "border border-[var(--pp-border)] bg-[var(--pp-surface)] text-[var(--pp-ink)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {(!typeFilter || typeFilter === "novela") && (
            <div className="flex gap-2 overflow-x-auto">
              <button
                onClick={() => setNovelBucket("favorito")}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                  novelBucket === "favorito"
                    ? "bg-indigo-600 text-white"
                    : "border border-[var(--pp-border)] bg-[var(--pp-surface)] text-[var(--pp-ink)]"
                }`}
              >
                <Star className="h-4 w-4" /> Favoritos
              </button>
              <button
                onClick={() => setNovelBucket("por_leer")}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                  novelBucket === "por_leer"
                    ? "bg-indigo-600 text-white"
                    : "border border-[var(--pp-border)] bg-[var(--pp-surface)] text-[var(--pp-ink)]"
                }`}
              >
                <Clock className="h-4 w-4" /> Por leer
              </button>
              <button
                onClick={() => setNovelBucket("leido")}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                  novelBucket === "leido"
                    ? "bg-indigo-600 text-white"
                    : "border border-[var(--pp-border)] bg-[var(--pp-surface)] text-[var(--pp-ink)]"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" /> Leídos
              </button>
            </div>
          )}
        </div>

        {error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
            <p className="text-sm font-semibold text-rose-700">No se pudieron cargar tus guardados.</p>
            <p className="mt-2 text-xs text-rose-600">{error.message || "Intenta recargar la pagina."}</p>
          </div>
        ) : isLoading ? (
          <div className="rounded-2xl border border-[var(--pp-border)] p-8 text-center" style={{ background: 'var(--pp-surface)' }}>
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--pp-primary)] border-t-transparent mx-auto mb-3" />
            <p className="text-[var(--pp-muted)]">Cargando favoritos...</p>
          </div>
        ) : bookmarks.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[var(--pp-border)] p-12 text-center" style={{ background: 'var(--pp-surface)' }}>
            <Heart className="mx-auto mb-4 h-12 w-12 text-[var(--pp-muted)] opacity-40" />
            <p className="text-lg font-bold text-[var(--pp-ink)]">Aún no tienes favoritos</p>
            <p className="mt-2 text-[var(--pp-muted)]">
              Explora la biblioteca y guarda las obras que te interesen.
            </p>
            <Link
              to="/catalog"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--pp-primary)] px-7 py-3 text-sm font-semibold text-white hover:bg-[var(--pp-primary-strong)] transition shadow-[0_8px_24px_var(--pp-primary-fog)]"
            >
              <BookOpen className="h-4 w-4" /> Explorar biblioteca
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[var(--pp-border)] p-10 text-center" style={{ background: 'var(--pp-surface)' }}>
            <p className="text-lg font-bold text-[var(--pp-ink)]">No hay resultados</p>
            <p className="mt-2 text-[var(--pp-muted)]">Prueba cambiando filtros o búsqueda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(`/serie/${generateSlug(item.titulo)}/${item.id}`)}
                className="group text-left"
              >
                <div className="aspect-[2/3] overflow-hidden rounded-xl shadow-md ring-1 ring-[var(--pp-border)] transition-all group-hover:-translate-y-1 group-hover:shadow-xl" style={{ background: 'var(--pp-surface)' }}>
                  <img
                    src={resolveImageUrl(item.portada_url) || getGlobalPoster()}
                    alt={item.titulo}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                {item.tipo === "novela" && (
                  <div className="mt-2 flex gap-1">
                    {[
                      { id: "favorito", label: "Fav", Icon: Star },
                      { id: "por_leer", label: "Por leer", Icon: Clock },
                      { id: "leido", label: "Leído", Icon: CheckCircle2 },
                    ].map(({ id, label, Icon }) => {
                      const active = getLocalStatus(item.id) === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLocalStatus(item.id, id); }}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                            active ? "bg-[var(--pp-primary)] text-white" : "border border-[var(--pp-border)] bg-[var(--pp-surface)] text-[var(--pp-ink)]"
                          }`}
                          aria-label={`Marcar como ${label}`}
                        >
                          <Icon className="h-3 w-3" /> {label}
                        </button>
                      );
                    })}
                  </div>
                )}
                <h3 className="mt-3 line-clamp-2 text-sm font-bold text-[var(--pp-ink)] group-hover:text-[var(--pp-primary)] transition">{item.titulo}</h3>
                <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[var(--pp-muted)] font-semibold">{item.tipo}</p>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
