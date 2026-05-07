import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { api } from "../utils/api";
import { getGlobalPoster } from "../utils/poster";
import { generateSlug } from "../utils/seo";
import Navbar from "../components/Navbar";
import SeoHead from "../components/SeoHead";
import { useUserAuth } from "../hooks/useUserAuth";
import { getBrand, getStatusLabel, getTipoLabel, resolveImageUrl } from "../utils/branding";
import { ArrowRight, Sparkles, TrendingUp, BookOpen, Star } from "lucide-react";
import ContinueReading from "../components/ContinueReading";

const fetcher = (url) => api.get(url);

function Cover({ item, className = "", priority = false }) {
  const src = resolveImageUrl(item?.portada_url) || getGlobalPoster();
  return <img src={src} alt={item?.titulo || "Poster"} className={`h-full w-full object-cover ${className}`} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} />;
}

export default function Landing() {
  const navigate = useNavigate();
  const { data, isLoading } = useSWR("/mangas?limit=12", fetcher);

  const items = data?.items || [];
  const hero = items[0];
  const recommended = useMemo(() => items.slice(1, 3), [items]);
  const trending = useMemo(() => items.slice(3, 8), [items]);
  const latest = useMemo(() => items.slice(0, 6), [items]);
  const brand = getBrand(hero?.tipo);

  return (
    <div className="min-h-screen pb-28 md:pb-16" style={{ background: 'var(--pp-bg)', color: 'var(--pp-ink)' }}>
      <SeoHead url="https://cypher.cl" />
      <Navbar type={hero?.tipo} />

      <main className="mx-auto max-w-7xl px-5 pb-14 pt-24 md:px-16 md:pt-28">

        {/* ═══════════ HERO SECTION ═══════════ */}
        <section className="grid gap-10 md:grid-cols-12 md:items-center">
          <div className="pp-rise md:col-span-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--pp-primary)]">Plataforma de lectura inmersiva</p>
            </div>
            <h2 className="pp-headline text-5xl leading-tight tracking-tight text-[var(--pp-ink)] md:text-6xl">
              {hero?.titulo || "Bienvenido a Cypher"}
            </h2>
            <p className="pp-serif mt-5 max-w-xl text-xl leading-relaxed text-[var(--pp-muted)]">
              {hero?.sinopsis ||
                "Tu portal de novelas, manga y anime. Explora nuestra creciente biblioteca curada por la comunidad."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => navigate(hero ? `/serie/${generateSlug(hero.titulo)}/${hero.id}` : "/catalog")}
                className="group flex items-center gap-2 rounded-full bg-[var(--pp-primary)] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_10px_30px_var(--pp-primary-fog)] transition-all hover:bg-[var(--pp-primary-strong)] hover:-translate-y-0.5"
              >
                Sumergirse en la historia
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => navigate("/catalog")}
                className="rounded-full border border-[var(--pp-border)] px-7 py-3.5 text-sm font-semibold text-[var(--pp-ink)] hover:bg-[var(--pp-surface)] transition-all hover:-translate-y-0.5 shadow-sm" style={{ background: 'color-mix(in srgb, var(--pp-surface) 70%, transparent)' }}
              >
                Ver biblioteca
              </button>
            </div>

            {/* Mini stats */}
            <div className="mt-10 flex gap-8">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-bold text-[var(--pp-ink)]">{items.length}+ Obras</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-bold text-[var(--pp-ink)]">Actualización diaria</span>
              </div>
            </div>
          </div>

          <div className="pp-rise md:col-span-5 md:col-start-8">
            <div className="pp-card-shadow relative mx-auto aspect-[2/3] max-w-md overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/5">
              <Cover item={hero} className="transition-transform duration-700 hover:scale-105" priority={true} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <div className="rounded-xl border border-white/30 bg-white/90 px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-700">{hero ? getStatusLabel(hero.estado) : "Activo"}</p>
                  <p className="mt-1 font-semibold text-sm text-slate-800">{hero ? getTipoLabel(hero.tipo) : "Novela"}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════ CONTINUAR LEYENDO ═══════════ */}
        <ContinueReading />

        {/* ═══════════ LECTURAS RECOMENDADAS ═══════════ */}
        <section className="mt-28">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--pp-primary)]">Selección editorial</p>
              </div>
              <h3 className="pp-headline text-4xl">Lecturas Recomendadas</h3>
            </div>
            <button onClick={() => navigate("/catalog")} className="flex items-center gap-1 text-sm font-semibold text-[var(--pp-primary)] hover:opacity-80 transition">
              Ver todo <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="grid gap-9 lg:grid-cols-2">
            {(recommended.length ? recommended : [hero].filter(Boolean)).map((item) => (
              <article
                key={item.id}
                className="group grid cursor-pointer gap-6 sm:grid-cols-[170px_1fr] rounded-2xl p-4 -mx-4 hover:bg-[var(--pp-surface)] transition-all duration-300"
                onClick={() => navigate(`/serie/${generateSlug(item.titulo)}/${item.id}`)}
              >
                <div className="aspect-[2/3] overflow-hidden rounded-xl bg-[var(--pp-surface)] shadow-md ring-1 ring-[var(--pp-border)] transition-all group-hover:-translate-y-1 group-hover:shadow-xl">
                  <Cover item={item} className="transition-transform duration-500 group-hover:scale-105" />
                </div>

                <div className="flex flex-col justify-center">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-[var(--pp-primary)]">{getTipoLabel(item.tipo)}</p>
                  <h4 className="pp-headline text-3xl text-[var(--pp-ink)] transition-colors group-hover:text-[var(--pp-primary)]">{item.titulo}</h4>
                  <p className="pp-serif pp-line-clamp-4 mt-4 text-lg leading-relaxed text-[var(--pp-muted)]">
                    {item.sinopsis || "Sinopsis disponible pronto."}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[var(--pp-primary)] group-hover:gap-2 transition-all">
                    Leer primer capítulo <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ═══════════ TENDENCIAS DE LA SEMANA ═══════════ */}
        <section className="mt-28">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="h-5 w-5 text-rose-500" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">Trending</p>
          </div>
          <h3 className="pp-headline text-4xl">Tendencias de la Semana</h3>
          <p className="mt-2 text-[var(--pp-muted)]">Las obras más cautivadoras del momento</p>

          <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
            {(trending.length ? trending : items).slice(0, 5).map((item, idx) => (
              <button
                key={item.id}
                onClick={() => navigate(`/serie/${generateSlug(item.titulo)}/${item.id}`)}
                className="group text-left"
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[var(--pp-surface)] shadow-md ring-1 ring-[var(--pp-border)] transition-all group-hover:-translate-y-1 group-hover:shadow-xl">
                  <Cover item={item} className="transition-transform duration-500 group-hover:scale-105" />
                  {/* Ranking badge */}
                  <div className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white backdrop-blur-sm">
                    {idx + 1}
                  </div>
                </div>
                <h4 className="pp-line-clamp-2 mt-3 text-sm font-bold text-[var(--pp-ink)] group-hover:text-[var(--pp-primary)] transition">{item.titulo}</h4>
                <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[var(--pp-muted)] font-semibold">{getTipoLabel(item.tipo)}</p>
              </button>
            ))}
          </div>
        </section>

        {/* ═══════════ RECIÉN AÑADIDOS ═══════════ */}
        {latest.length > 0 && (
          <section className="mt-28">
            <div className="flex items-center gap-3 mb-2">
              <BookOpen className="h-5 w-5 text-emerald-500" />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-600">Nuevos</p>
            </div>
            <h3 className="pp-headline text-4xl">Recién Añadidos</h3>
            <p className="mt-2 text-[var(--pp-muted)]">Las últimas incorporaciones a la biblioteca</p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {latest.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigate(`/serie/${generateSlug(item.titulo)}/${item.id}`)}
                  className="group cursor-pointer flex gap-4 items-center rounded-2xl p-4 shadow-sm border border-[var(--pp-border)] hover:shadow-md hover:-translate-y-0.5 transition-all" style={{ background: 'var(--pp-surface)' }}
                >
                  <div className="h-20 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-[var(--pp-surface-soft)] shadow-sm">
                    <Cover item={item} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-[var(--pp-ink)] line-clamp-1 group-hover:text-[var(--pp-primary)] transition">{item.titulo}</h4>
                    <p className="text-[11px] uppercase tracking-wider text-[var(--pp-muted)] font-semibold mt-0.5">{getTipoLabel(item.tipo)}</p>
                    <p className="text-xs text-[var(--pp-muted)] line-clamp-2 mt-1 leading-relaxed">{item.sinopsis || "Sinopsis disponible pronto."}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 flex-shrink-0 text-[var(--pp-muted)] group-hover:text-[var(--pp-primary)] transition" />
                </button>
              ))}
            </div>
          </section>
        )}

        {!isLoading && items.length === 0 && (
          <div className="mt-16 rounded-2xl border-2 border-dashed border-[var(--pp-border)] p-10 text-center" style={{ background: 'var(--pp-surface)' }}>
            <BookOpen className="h-10 w-10 text-[var(--pp-muted)] mx-auto mb-4 opacity-40" />
            <p className="text-[var(--pp-muted)] font-medium">No hay series publicadas aún.</p>
            <p className="text-[var(--pp-muted)] text-sm mt-1 opacity-70">Sube contenido desde el panel admin para poblar esta portada.</p>
          </div>
        )}
      </main>
    </div>
  );
}
