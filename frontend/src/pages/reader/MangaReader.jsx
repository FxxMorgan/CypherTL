import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";
import Comments from "../../components/Comments";
import SeoHead from "../../components/SeoHead";
import ReportModal from "../../components/ReportModal";
import { generateSlug } from "../../utils/seo";
import { useReadingProgress } from "../../hooks/useReadingProgress";
import { AlertTriangle, ChevronRight } from "lucide-react";

const fetcher = (url) => api.get(url);

const READING_MODES = [
  { id: "vertical", label: "Vertical" },
  { id: "paged",    label: "Paginado" },
  { id: "double",   label: "Doble" },
];

export default function MangaReader() {
  const { seriesId, chapterId, slug } = useParams();
  const navigate = useNavigate();

  const [readingMode, setReadingMode] = useState(() => localStorage.getItem("cypher_manga_mode") || "vertical");
  const [currentPage, setCurrentPage] = useState(0);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [bgColor, setBgColor] = useState(() => localStorage.getItem("cypher_manga_bg") || "#0a0a0f");
  const [showReport, setShowReport] = useState(false);
  const [showNextCTA, setShowNextCTA] = useState(false);
  const controlsTimeout = useRef(null);
  const touchStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => { localStorage.setItem("cypher_manga_mode", readingMode); }, [readingMode]);
  useEffect(() => { localStorage.setItem("cypher_manga_bg", bgColor); }, [bgColor]);

  const { data: chapterData, isLoading: chapterLoading } = useSWR(seriesId && chapterId ? `/chapters/by-series/${seriesId}/${chapterId}` : null, fetcher);
  const chapter = chapterData?.data || chapterData || null;

  const { data: series } = useSWR(seriesId ? `/mangas/${seriesId}` : null, fetcher);
  const { data: chapterList } = useSWR(seriesId ? `/mangas/${seriesId}/chapters?limit=300` : null, fetcher);

  const pages = chapter?.pages || [];
  const chapters = chapterList?.items || [];

  const { prev, next } = useMemo(() => {
    const index = chapters.findIndex((c) => String(c.numero_capitulo) === String(chapterId));
    return {
      prev: index > 0 ? chapters[index - 1] : null,
      next: index >= 0 && index < chapters.length - 1 ? chapters[index + 1] : null,
    };
  }, [chapterId, chapters]);

  // Progress sync to backend
  const { updateProgress } = useReadingProgress({
    chapterId: chapter?.id,
    seriesId,
    nextChapterId: next?.numero_capitulo,
  });

  // Scroll to top on chapter change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setCurrentPage(0);
    setShowNextCTA(false);
  }, [chapterId]);

  // Scroll progress (vertical mode)
  useEffect(() => {
    if (readingMode !== "vertical") return;
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) { setProgress(100); return; }
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)));
      setProgress(pct);
      updateProgress(pct, null, Math.round(window.scrollY));
      if (pages.length > 0) {
        const estimated = Math.floor((pct / 100) * pages.length);
        setCurrentPage(Math.min(estimated, pages.length - 1));
      }
      // Show next CTA at 95%+
      setShowNextCTA(pct >= 95 && !!next);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [chapterId, readingMode, pages.length, next, updateProgress]);

  // Paged / double mode: update progress
  useEffect(() => {
    if (readingMode === "vertical" || pages.length === 0) return;
    const step = readingMode === "double" ? 2 : 1;
    const totalSteps = Math.ceil(pages.length / step);
    const currentStep = Math.floor(currentPage / step) + 1;
    const pct = Math.round((currentStep / totalSteps) * 100);
    setProgress(pct);
    updateProgress(pct, currentPage);
    setShowNextCTA(pct >= 95 && !!next);
  }, [currentPage, readingMode, pages.length, next, updateProgress]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      const step = readingMode === "double" ? 2 : 1;
      const target = e.target.tagName;
      if (target === "INPUT" || target === "TEXTAREA") return;

      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        if (readingMode !== "vertical") {
          setCurrentPage(p => Math.min(p + step, pages.length - 1));
        }
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        if (readingMode !== "vertical") {
          setCurrentPage(p => Math.max(p - step, 0));
        }
      }
      if (e.key === " ") {
        e.preventDefault();
        if (readingMode === "vertical") {
          window.scrollBy({ top: window.innerHeight * 0.85, behavior: "smooth" });
        } else {
          setCurrentPage(p => Math.min(p + step, pages.length - 1));
        }
      }
      if (e.key === "Home") {
        e.preventDefault();
        if (readingMode === "vertical") window.scrollTo({ top: 0, behavior: "smooth" });
        else setCurrentPage(0);
      }
      if (e.key === "End") {
        e.preventDefault();
        if (readingMode === "vertical") window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
        else setCurrentPage(pages.length - 1);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [readingMode, pages.length]);

  // Touch / swipe gestures for mobile
  const handleTouchStart = useCallback((e) => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const handleTouchEnd = useCallback((e) => {
    if (readingMode === "vertical") return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return; // ignore vertical swipes / too short
    const step = readingMode === "double" ? 2 : 1;
    if (dx < 0) setCurrentPage(p => Math.min(p + step, pages.length - 1)); // swipe left = next
    else setCurrentPage(p => Math.max(p - step, 0)); // swipe right = prev
  }, [readingMode, pages.length]);

  const toggleControls = useCallback(() => {
    setShowControls(v => !v);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => setShowControls(false), 4000);
  }, []);

  const BG_PRESETS = [
    { color: "#0a0a0f", label: "Negro" },
    { color: "#1a1a2e", label: "Oscuro" },
    { color: "#2d2d2d", label: "Grafito" },
    { color: "#f5f0e8", label: "Crema" },
    { color: "#ffffff", label: "Blanco" },
  ];
  const isDark = ["#0a0a0f", "#1a1a2e", "#2d2d2d"].includes(bgColor);
  const textColor = isDark ? "#e2e2e8" : "#1a1a2e";

  const navigateNext = () => next && navigate(`/manga/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`);
  const navigatePrev = () => prev && navigate(`/manga/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`);

  if (chapterLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: bgColor }}>
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          <p className="text-sm" style={{ color: textColor }}>Cargando capítulo...</p>
        </div>
      </div>
    );
  }

  if (!chapter) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: bgColor, color: textColor }}>
        Capítulo no encontrado.
      </div>
    );
  }

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ background: bgColor, color: textColor }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <SeoHead 
        title={`${chapter?.titulo || `Capítulo ${chapter?.numero_capitulo}`} - ${series?.titulo || "Manga"}`}
        description={`Leer Capítulo ${chapter?.numero_capitulo} de ${series?.titulo || "el manga"}.`}
        url={`https://cypher.cl/manga/${slug || generateSlug(series?.titulo || "")}/${seriesId}/${chapterId}`}
      />
      {/* Progress bar */}
      <div className="fixed top-0 left-0 z-50 h-[3px] transition-all duration-200" style={{ width: `${progress}%`, background: "#6366f1" }} />

      {/* Header */}
      <header
        className="sticky top-0 z-40 border-b transition-all duration-300"
        style={{ borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)", background: `color-mix(in srgb, ${bgColor} 88%, transparent)`, backdropFilter: "blur(20px)" }}
      >
        <div className="mx-auto flex h-12 max-w-[960px] items-center justify-between px-4">
          <button onClick={() => navigate(`/serie/${slug || generateSlug(series?.titulo)}/${seriesId}`)} className="text-sm font-semibold opacity-70 hover:opacity-100 transition">← Volver</button>
          <p className="pp-line-clamp-1 text-center text-sm font-semibold flex-1 px-4">
            {chapter.titulo || `Capítulo ${chapter.numero_capitulo}`}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowReport(true)} className="opacity-50 hover:opacity-100 transition" title="Reportar problema">
              <AlertTriangle className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold opacity-60">
              {readingMode === "vertical" ? `${progress}%` : `${currentPage + 1}/${pages.length}`}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-[960px]" onClick={toggleControls}>
        {readingMode === "vertical" ? (
          /* Vertical (Webtoon) mode */
          <div style={{ background: bgColor }}>
            {pages.length ? (
              pages.map((imageUrl, index) => (
                <img
                  key={`${chapter.id}-${index}`}
                  src={imageUrl}
                  alt={`Página ${index + 1}`}
                  className="w-full border-none block"
                  loading={index < 3 ? "eager" : "lazy"}
                  style={{ minHeight: 200 }}
                />
              ))
            ) : (
              <div className="flex h-[55vh] items-center justify-center opacity-50">
                Este capítulo no tiene páginas publicadas.
              </div>
            )}
          </div>
        ) : readingMode === "double" ? (
          /* Double page (spread) mode */
          <div className="relative flex items-center justify-center" style={{ minHeight: "calc(100vh - 3rem)" }}>
            {pages.length > 0 ? (
              <>
                <div className="flex items-center justify-center gap-1 max-h-[calc(100vh-4rem)]">
                  <img
                    src={pages[currentPage]}
                    alt={`Página ${currentPage + 1}`}
                    className="max-h-[calc(100vh-4rem)] max-w-[48%] object-contain"
                  />
                  {currentPage + 1 < pages.length && (
                    <img
                      src={pages[currentPage + 1]}
                      alt={`Página ${currentPage + 2}`}
                      className="max-h-[calc(100vh-4rem)] max-w-[48%] object-contain"
                    />
                  )}
                </div>
                {/* Click zones */}
                <button
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(p => Math.max(p - 2, 0)); }}
                  className="absolute left-0 top-0 h-full w-1/3 cursor-pointer"
                  aria-label="Páginas anteriores"
                  disabled={currentPage === 0}
                />
                <button
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(p => Math.min(p + 2, pages.length - 1)); }}
                  className="absolute right-0 top-0 h-full w-1/3 cursor-pointer"
                  aria-label="Páginas siguientes"
                  disabled={currentPage >= pages.length - 1}
                />
              </>
            ) : (
              <p className="opacity-50">Este capítulo no tiene páginas publicadas.</p>
            )}
          </div>
        ) : (
          /* Paged mode */
          <div className="relative flex items-center justify-center" style={{ minHeight: "calc(100vh - 3rem)" }}>
            {pages.length > 0 ? (
              <>
                <img
                  src={pages[currentPage]}
                  alt={`Página ${currentPage + 1}`}
                  className="max-h-[calc(100vh-4rem)] max-w-full object-contain mx-auto"
                />
                {/* Click zones for prev/next */}
                <button
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(p => Math.max(p - 1, 0)); }}
                  className="absolute left-0 top-0 h-full w-1/3 cursor-pointer"
                  aria-label="Página anterior"
                  disabled={currentPage === 0}
                />
                <button
                  onClick={(e) => { e.stopPropagation(); setCurrentPage(p => Math.min(p + 1, pages.length - 1)); }}
                  className="absolute right-0 top-0 h-full w-1/3 cursor-pointer"
                  aria-label="Página siguiente"
                  disabled={currentPage === pages.length - 1}
                />
              </>
            ) : (
              <p className="opacity-50">Este capítulo no tiene páginas publicadas.</p>
            )}
          </div>
        )}

        {/* Next chapter CTA at 95%+ */}
        {showNextCTA && next && (
          <div className="flex justify-center py-8 animate-fadeIn">
            <button
              onClick={navigateNext}
              className="flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold text-white shadow-lg transition-all hover:scale-105"
              style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}
            >
              Siguiente capítulo <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* End of chapter */}
        <div className="flex flex-col items-center justify-center gap-3 py-12" style={{ color: textColor }}>
          <div className="flex items-center gap-3 opacity-30">
            <div className="h-px w-16 bg-current" />
            <span className="text-lg">✦</span>
            <div className="h-px w-16 bg-current" />
          </div>
          <p className="text-sm opacity-50">Fin del capítulo {chapter.numero_capitulo}</p>
        </div>

        {/* Comments */}
        <div className="px-4 pb-32">
          <Comments chapterId={chapter?.id} seriesId={seriesId} />
        </div>
      </main>

      {/* Floating control bar */}
      <div
        className="fixed bottom-4 left-1/2 z-50 flex w-[95%] max-w-[600px] -translate-x-1/2 items-center justify-between gap-2 rounded-full px-3 py-2 shadow-[0_16px_50px_rgba(0,0,0,0.4)] border transition-all duration-300"
        style={{ background: `color-mix(in srgb, ${bgColor} 90%, transparent)`, borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)", backdropFilter: "blur(24px)" }}
      >
        {/* Reading mode toggle */}
        <div className="flex items-center gap-1 rounded-lg p-0.5" style={{ background: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }}>
          {READING_MODES.map(m => (
            <button
              key={m.id}
              onClick={() => { setReadingMode(m.id); setCurrentPage(0); }}
              className={`px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition ${
                readingMode === m.id
                  ? (isDark ? "bg-indigo-500/20 text-indigo-300" : "bg-indigo-100 text-indigo-700")
                  : "opacity-50 hover:opacity-80"
              }`}
              title={m.id === "double" ? "Muestra 2 páginas juntas (monitores anchos)" : ""}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Divider */}
        <div className="h-5 w-px" style={{ background: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)" }} />

        {/* BG color presets */}
        <div className="flex gap-1.5">
          {BG_PRESETS.map(p => (
            <button
              key={p.color}
              onClick={() => setBgColor(p.color)}
              className={`h-6 w-6 rounded-full border-2 transition-all ${bgColor === p.color ? "scale-110 ring-2 ring-offset-1 ring-indigo-500" : "hover:scale-105"}`}
              style={{ background: p.color, borderColor: bgColor === p.color ? "#6366f1" : (isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)") }}
              title={p.label}
            />
          ))}
        </div>

        {/* Divider */}
        <div className="h-5 w-px" style={{ background: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)" }} />

        {/* Progress bar */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: "#6366f1" }} />
          </div>
          <span className="text-[10px] font-bold opacity-60 w-7 text-right">{progress}%</span>
        </div>

        {/* Divider */}
        <div className="h-5 w-px" style={{ background: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)" }} />

        {/* Prev/Next */}
        <div className="flex gap-1">
          <button
            onClick={navigatePrev}
            disabled={!prev}
            className="flex h-7 w-7 items-center justify-center rounded-full text-xs disabled:opacity-20 transition hover:opacity-80"
            style={{ background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }}
          >
            ‹
          </button>
          <button
            onClick={navigateNext}
            disabled={!next}
            className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white disabled:opacity-20 transition hover:opacity-90"
            style={{ background: "#6366f1" }}
          >
            ›
          </button>
        </div>
      </div>

      {/* Report Modal */}
      {showReport && <ReportModal chapterId={chapter.id} onClose={() => setShowReport(false)} />}
    </div>
  );
}
