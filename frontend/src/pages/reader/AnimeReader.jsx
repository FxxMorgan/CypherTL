import { useEffect, useRef, useMemo, useState, useCallback } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";
import { ChevronLeft, ChevronRight, Play, List, AlertTriangle } from "lucide-react";
import Comments from "../../components/Comments";
import SeoHead from "../../components/SeoHead";
import ReportModal from "../../components/ReportModal";
import { generateSlug } from "../../utils/seo";
import { useReadingProgress } from "../../hooks/useReadingProgress";

const fetcher = (url) => api.get(url);

function pickVideoSource(chapter) {
  const assets = Array.isArray(chapter?.assets) ? chapter.assets : [];
  const hls = assets.find((a) => a?.tipo_asset === "video_hls" && a?.url);
  if (hls) return { url: hls.url, type: "hls" };
  const mp4 = assets.find((a) => a?.tipo_asset === "video_mp4" && a?.url);
  if (mp4) return { url: mp4.url, type: "mp4" };
  return null;
}

function pickPoster(chapter) {
  const assets = Array.isArray(chapter?.assets) ? chapter.assets : [];
  const thumb = assets.find((a) => a?.tipo_asset === "thumbnail" && a?.url);
  return thumb?.url || "";
}

// Lightweight HLS player using hls.js loaded from CDN only when needed
function VideoPlayer({ source, poster, onTimeUpdate }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  useEffect(() => {
    if (!source || !videoRef.current) return;

    const video = videoRef.current;

    // Cleanup previous instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (source.type === "hls") {
      // Check if browser supports HLS natively (Safari)
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = source.url;
        return;
      }

      // Load hls.js dynamically from CDN to keep the bundle lightweight
      const loadHls = async () => {
        try {
          // Use importmap-style dynamic import from esm.sh
          const Hls = (await import("https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.mjs")).default;
          if (!Hls.isSupported()) {
            video.src = source.url;
            return;
          }
          const hls = new Hls({
            maxBufferLength: 30,
            maxMaxBufferLength: 120,
            enableWorker: true,
            lowLatencyMode: false,
          });
          hls.loadSource(source.url);
          hls.attachMedia(video);
          hlsRef.current = hls;
        } catch {
          // Fallback: try direct src (works on some CDNs with CORS)
          video.src = source.url;
        }
      };
      loadHls();
    } else {
      // MP4 direct
      video.src = source.url;
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [source]);

  if (!source) return null;

  return (
    <video
      ref={videoRef}
      className="aspect-video w-full bg-black"
      controls
      poster={poster || undefined}
      preload="metadata"
      playsInline
      onTimeUpdate={onTimeUpdate}
    >
      Tu navegador no soporta video HTML5.
    </video>
  );
}

export default function AnimeReader() {
  const { seriesId, chapterId, slug } = useParams();
  const navigate = useNavigate();
  const [showReport, setShowReport] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [showNextCTA, setShowNextCTA] = useState(false);

  const { data: chapterData, isLoading } = useSWR(seriesId && chapterId ? `/chapters/by-series/${seriesId}/${chapterId}` : null, fetcher);
  const chapter = chapterData?.data || chapterData || null;
  const { data: chapterList, isLoading: listLoading } = useSWR(seriesId ? `/mangas/${seriesId}/chapters?limit=100` : null, fetcher);
  const { data: series } = useSWR(seriesId ? `/mangas/${seriesId}` : null, fetcher);

  const episodes = chapterList?.items || [];

  const { prev, next, currentIdx } = useMemo(() => {
    const index = episodes.findIndex((ep) => String(ep.numero_capitulo) === String(chapterId));
    return {
      prev: index > 0 ? episodes[index - 1] : null,
      next: index >= 0 && index < episodes.length - 1 ? episodes[index + 1] : null,
      currentIdx: index,
    };
  }, [chapterId, episodes]);

  // Progress sync
  const { updateProgress } = useReadingProgress({
    chapterId: chapter?.id, seriesId, nextChapterId: next?.numero_capitulo,
  });

  // Video progress tracking
  const handleTimeUpdate = useCallback((e) => {
    const video = e.target;
    if (!video.duration) return;
    const pct = Math.round((video.currentTime / video.duration) * 100);
    setVideoProgress(pct);
    updateProgress(pct);
    setShowNextCTA(pct >= 95 && !!next);
  }, [next, updateProgress]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      const t = e.target.tagName;
      if (t === "INPUT" || t === "TEXTAREA" || t === "VIDEO") return;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        if (next) navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`);
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        if (prev) navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [prev, next, slug, series, seriesId, navigate]);

  const videoSource = pickVideoSource(chapter);
  const poster = pickPoster(chapter);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-slate-400">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          <p className="text-sm">Cargando episodio...</p>
        </div>
      </div>
    );
  }

  if (!chapter) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex flex-col items-center justify-center gap-4 text-slate-400">
        <p>Episodio no encontrado.</p>
        <button onClick={() => navigate(-1)} className="rounded-full border border-slate-700 px-5 py-2 text-sm hover:bg-slate-800 transition">
          Volver
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0d14] text-white pb-28 md:pb-0">
      <SeoHead 
        title={`${chapter?.titulo || `Episodio ${chapter?.numero_capitulo}`} - ${series?.titulo || "Anime"}`}
        description={`Ver Episodio ${chapter?.numero_capitulo} de ${series?.titulo || "el anime"}.`}
        url={`https://cypher.cl/anime/${slug || generateSlug(series?.titulo || "")}/${seriesId}/${chapterId}`}
      />
      {/* Dark-mode Navbar strip */}
      {/* Progress bar */}
      <div className="fixed top-0 left-0 z-50 h-[3px] transition-all duration-200" style={{ width: `${videoProgress}%`, background: "#8b5cf6" }} />

      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0d0d14]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8">
          <button
            onClick={() => navigate(`/serie/${slug || generateSlug(series?.titulo)}/${seriesId}`)}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{chapter.serie_titulo || "Volver a la serie"}</span>
          </button>

          <p className="flex-1 text-center text-sm font-semibold text-slate-200 truncate px-4">
            {chapter.titulo || `Episodio ${chapter.numero_capitulo}`}
          </p>

          {/* Episode nav arrows */}
          <div className="flex items-center gap-2">
            <button onClick={() => setShowReport(true)} className="text-slate-400 hover:text-white transition" title="Reportar problema"><AlertTriangle className="h-4 w-4" /></button>
            <button
              onClick={() => prev && navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`)}
              disabled={!prev}
              className="rounded-full border border-white/20 p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition disabled:opacity-30"
              title="Episodio anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-500 font-mono">
              {currentIdx + 1}/{episodes.length}
            </span>
            <button
              onClick={() => next && navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`)}
              disabled={!next}
              className="rounded-full border border-white/20 p-1.5 text-slate-300 hover:text-white hover:bg-white/10 transition disabled:opacity-30"
              title="Siguiente episodio"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] grid md:grid-cols-[minmax(0,1fr)_320px] gap-0 md:gap-6 px-0 md:px-6 pt-0 md:pt-6">

        {/* === PLAYER === */}
        <section>
          <div className="overflow-hidden md:rounded-2xl bg-black shadow-[0_40px_80px_-20px_rgba(109,40,217,0.3)]">
            {videoSource ? (
              <VideoPlayer source={videoSource} poster={poster} onTimeUpdate={handleTimeUpdate} />
            ) : (
              <div className="relative aspect-video w-full bg-gradient-to-br from-slate-900 via-[#1a0a2e] to-slate-900 flex flex-col items-center justify-center gap-4">
                {poster ? (
                  <img src={poster} alt="Poster" className="absolute inset-0 h-full w-full object-cover opacity-30" />
                ) : null}
                <div className="relative z-10 flex flex-col items-center gap-3 text-center px-8">
                  <div className="h-16 w-16 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-sm">
                    <Play className="h-8 w-8 text-violet-400" />
                  </div>
                  <p className="text-sm text-slate-300 max-w-sm">
                    Este episodio no tiene video configurado aún. Añade una URL desde el panel de administración.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Episode info */}
          <div className="px-4 md:px-0 mt-5 pb-6">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-400 mb-1">
              Episodio {chapter.numero_capitulo}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">
              {chapter.titulo || `Episodio ${chapter.numero_capitulo}`}
            </h1>
            {chapter.fecha_publicacion && (
              <p className="mt-2 text-xs text-slate-500">
                {new Date(chapter.fecha_publicacion).toLocaleDateString("es-CL", {
                  year: "numeric", month: "long", day: "numeric",
                })}
              </p>
            )}
            {chapter.resumen && (
              <p className="mt-4 text-sm text-slate-400 leading-relaxed max-w-2xl">
                {chapter.resumen}
              </p>
            )}

            {/* Nav buttons */}
            <div className="mt-6 flex gap-3 flex-wrap">
              <button
                onClick={() => prev && navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`)}
                disabled={!prev}
                className="flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" /> Episodio anterior
              </button>
              <button
                onClick={() => next && navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`)}
                disabled={!next}
                className="flex items-center gap-2 rounded-full bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition disabled:opacity-30 shadow-lg shadow-violet-500/20"
              >
                Siguiente episodio <ChevronRight className="h-4 w-4" />
              </button>

              {/* Auto next CTA */}
              {showNextCTA && next && (
                <button
                  onClick={() => navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`)}
                  className="flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg animate-pulse"
                >
                  ▶ Auto-siguiente en breve
                </button>
              )}
            </div>
            
            {/* Comments Section */}
            <div className="mt-12 pt-8 border-t border-white/10">
              <Comments chapterId={chapter?.id} seriesId={seriesId} />
            </div>
          </div>
        </section>

        {/* === EPISODE LIST === */}
        <aside className="hidden md:flex flex-col bg-[#13131e] rounded-2xl border border-white/10 overflow-hidden max-h-[calc(100vh-6rem)] sticky top-20">
          <div className="flex items-center gap-2 p-4 border-b border-white/10">
            <List className="h-4 w-4 text-violet-400" />
            <h2 className="text-sm font-bold text-white">Lista de Episodios</h2>
            <span className="ml-auto text-xs text-slate-500">{episodes.length} ep.</span>
          </div>

          <div className="overflow-y-auto flex-1 p-2 space-y-1">
            {listLoading ? (
              <p className="p-4 text-sm text-slate-500">Cargando...</p>
            ) : episodes.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">Sin episodios publicados.</p>
            ) : (
              episodes.map((ep, idx) => {
                const isActive = String(ep.numero_capitulo) === String(chapterId);
                return (
                  <button
                    key={ep.id}
                    onClick={() => navigate(`/anime/${slug || generateSlug(series?.titulo)}/${seriesId}/${ep.numero_capitulo}`)}
                    className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      isActive
                        ? "bg-violet-600/20 border border-violet-500/30"
                        : "border border-transparent hover:bg-white/5"
                    }`}
                  >
                    <span className={`flex-shrink-0 text-xs font-bold w-6 text-center ${isActive ? "text-violet-400" : "text-slate-600"}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold truncate ${isActive ? "text-violet-200" : "text-slate-300"}`}>
                        {ep.titulo || `Episodio ${ep.numero_capitulo}`}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {ep.fecha_publicacion
                          ? new Date(ep.fecha_publicacion).toLocaleDateString("es-CL")
                          : "Sin fecha"}
                      </p>
                    </div>
                    {isActive && (
                      <Play className="h-3.5 w-3.5 text-violet-400 flex-shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </main>

      {showReport && <ReportModal chapterId={chapter.id} onClose={() => setShowReport(false)} />}
    </div>
  );
}