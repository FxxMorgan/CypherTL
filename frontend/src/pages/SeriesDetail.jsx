import { useMemo } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import useSWR from "swr";
import { api } from "../utils/api";
import { getGlobalPoster } from "../utils/poster";
import { getBrand, getTipoLabel, getStatusLabel, resolveImageUrl } from "../utils/branding";
import { Heart, Users } from "lucide-react";
import Navbar from "../components/Navbar";
import SeoHead from "../components/SeoHead";
import { generateSlug } from "../utils/seo";
import { useUserAuth } from "../hooks/useUserAuth";

const fetcher = (url) => api.get(url);

export default function SeriesDetail() {
  const { seriesId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useUserAuth();

  const { data: series, isLoading: seriesLoading } = useSWR(seriesId ? `/mangas/${seriesId}` : null, fetcher);
  const { data: chapterData, isLoading: chapterLoading } = useSWR(
    seriesId ? `/mangas/${seriesId}/chapters?limit=100` : null,
    fetcher
  );

  // Bookmark state from API (optional user)
  const { data: bookmarkData, mutate: mutateBookmark } = useSWR(
    seriesId ? `/series/${seriesId}/bookmark` : null,
    fetcher,
    { shouldRetryOnError: false }
  );
  const saved = bookmarkData?.bookmarked ?? false;

  const chapters = chapterData?.items || [];
  const chapterCount = chapterData?.total || chapters.length;

  const genres = useMemo(() => {
    if (!series?.generos) return [];
    if (Array.isArray(series.generos)) return series.generos;
    return [];
  }, [series]);

  const toReader = (numeroCapitulo) => {
    const slug = generateSlug(series?.titulo);
    if (series?.tipo === "novela") return `/novela/${slug}/${seriesId}/${numeroCapitulo}`;
    if (series?.tipo === "anime") return `/anime/${slug}/${seriesId}/${numeroCapitulo}`;
    return `/manga/${slug}/${seriesId}/${numeroCapitulo}`;
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      navigate(`/login?next=/serie/${generateSlug(series?.titulo)}/${seriesId}`);
      return;
    }
    try {
      if (saved) {
        await api.delete(`/series/${seriesId}/bookmark`);
        mutateBookmark({ bookmarked: false }, false);
      } else {
        await api.post(`/series/${seriesId}/bookmark`);
        mutateBookmark({ bookmarked: true }, false);
      }
    } catch {
      // noop
    }
  };

  if (seriesLoading) {
    return <div className="flex min-h-screen items-center justify-center text-[var(--pp-muted)]" style={{ background: 'var(--pp-bg)' }}>Cargando obra...</div>;
  }

  if (!series) {
    return <div className="flex min-h-screen items-center justify-center text-[var(--pp-ink)]" style={{ background: 'var(--pp-bg)' }}>Serie no encontrada</div>;
  }

  return (
    <div className="min-h-screen pb-16" style={{ background: 'var(--pp-bg)' }}>
      <SeoHead 
        title={series.titulo} 
        description={series.sinopsis} 
        image={resolveImageUrl(series.portada_url)}
        url={`https://cypher.cl/serie/${generateSlug(series.titulo)}/${seriesId}`}
      />
      <Navbar type={series?.tipo || "novela"} />

      <main className="mx-auto max-w-[1440px] px-5 pb-12 pt-24 md:px-10">
        <section className="grid gap-8 md:grid-cols-[minmax(250px,360px)_1fr]">
          <div className="pp-card-shadow aspect-[2/3] overflow-hidden rounded-2xl bg-[var(--pp-surface)]">
            <img src={resolveImageUrl(series.portada_url) || getGlobalPoster()} alt={series.titulo || "Poster"} className="h-full w-full object-cover" />
          </div>

          <div className="flex flex-col gap-6">
            <div>
              <h2 className="pp-headline text-5xl tracking-tight text-[var(--pp-ink)]">{series.titulo}</h2>
              <p className="mt-2 text-xl font-semibold text-[var(--pp-muted)]">{series.slug}</p>
              {series.scan_nombre && (
                <Link to={`/scan/${series.scan_slug}`} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 transition">
                  <Users className="h-4 w-4" /> Traducido por {series.scan_nombre}
                </Link>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-[var(--pp-primary)] px-4 py-1.5 text-sm font-semibold text-white">{getTipoLabel(series.tipo)}</span>
              {genres.slice(0, 4).map((genre) => (
                <span key={genre} className="rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-1.5 text-sm text-[var(--pp-ink)]">
                  {genre}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => chapters[0] && navigate(toReader(chapters[0].numero_capitulo))}
                className="rounded-full bg-[var(--pp-primary)] px-7 py-3 text-sm font-semibold text-white shadow-[0_20px_40px_-20px_var(--pp-primary-fog)]"
              >
                Empezar a leer
              </button>
              <button
                onClick={handleBookmark}
                className={`flex items-center gap-2 rounded-full border px-7 py-3 text-sm font-semibold transition ${
                  saved
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                <Heart className={`h-4 w-4 ${saved ? "fill-indigo-600 text-indigo-600" : ""}`} />
                {saved ? "Quitar de guardados" : "Guardar en biblioteca"}
              </button>
            </div>

            <div className="grid grid-cols-3 overflow-hidden rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)]">
              <div className="p-4 text-center">
                <p className="text-3xl font-bold text-[var(--pp-ink)]">{chapterCount}</p>
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--pp-muted)]">Capitulos</p>
              </div>
              <div className="border-x border-[var(--pp-border)] p-4 text-center">
                <p className="text-3xl font-bold text-[var(--pp-ink)]">{series.idioma?.toUpperCase() || "ES"}</p>
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--pp-muted)]">Idioma</p>
              </div>
              <div className="p-4 text-center">
                <p className="text-3xl font-bold text-[var(--pp-ink)]">{getStatusLabel(series.estado)}</p>
                <p className="text-xs uppercase tracking-[0.16em] text-[var(--pp-muted)]">Estado</p>
              </div>
            </div>

            <section className="mt-2">
              <h3 className="pp-headline text-4xl">Sinopsis</h3>
              <p className="pp-serif mt-4 text-2xl leading-relaxed text-[var(--pp-muted)]">
                {series.sinopsis || "Sin sinopsis publicada por ahora."}
              </p>
            </section>
          </div>
        </section>

        <section className="mt-16 max-w-5xl">
          <h3 className="pp-headline mb-6 text-4xl">Indice de Capitulos</h3>

          {chapterLoading ? (
            <p className="rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-4 text-[var(--pp-muted)]">Cargando capitulos...</p>
          ) : chapters.length === 0 ? (
            <p className="rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-4 text-[var(--pp-muted)]">No hay capitulos publicados.</p>
          ) : (
            <div className="space-y-2">
              {chapters.map((chapter) => (
                <button
                  key={chapter.id}
                  onClick={() => navigate(toReader(chapter.numero_capitulo))}
                  className="flex w-full items-center justify-between rounded-xl border border-[var(--pp-border)] bg-[var(--pp-surface)] px-5 py-4 text-left transition hover:border-[var(--pp-primary)] hover:bg-[var(--pp-primary-fog)]"
                >
                  <div>
                    <p className="font-semibold text-[var(--pp-ink)]">
                      Capitulo {chapter.numero_capitulo}
                      {chapter.titulo ? `: ${chapter.titulo}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-[var(--pp-muted)]">
                      {chapter.fecha_publicacion ? new Date(chapter.fecha_publicacion).toLocaleDateString("es-CL") : "Sin fecha"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[var(--pp-primary)]">Leer</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
