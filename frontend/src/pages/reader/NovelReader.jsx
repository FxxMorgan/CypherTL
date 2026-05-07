import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";
import { useUserAuth } from "../../hooks/useUserAuth";
import { marked } from "marked";
import Comments from "../../components/Comments";
import SeoHead from "../../components/SeoHead";
import ReportModal from "../../components/ReportModal";
import { generateSlug } from "../../utils/seo";
import { useReadingProgress } from "../../hooks/useReadingProgress";
import { AlertTriangle, ChevronRight } from "lucide-react";

const fetcher = (url) => api.get(url);

const FONTS = [
  { label: "Newsreader", value: "Newsreader", className: "font-serif", preview: "N" },
  { label: "Lora",       value: "Lora",       className: "font-serif", preview: "L" },
  { label: "Inter",      value: "Inter",       className: "font-sans",  preview: "I" },
  { label: "Georgia",    value: "Georgia",     className: "font-serif", preview: "G" },
];

const READER_THEMES = [
  { id: "default",  label: "Por defecto", bg: "var(--pp-bg)",  text: "var(--pp-ink)",   barBg: "var(--pp-surface)" },
  { id: "warm",     label: "Cálido",      bg: "#faf5eb",       text: "#3d3226",         barBg: "#f3ead8" },
  { id: "sepia",    label: "Sepia",       bg: "#f4ecd8",       text: "#5c4b37",         barBg: "#e8dcc4" },
  { id: "green",    label: "Verde",       bg: "#e8f0e4",       text: "#2d3b29",         barBg: "#d9e7d4" },
  { id: "dark",     label: "Oscuro",      bg: "#1a1a2e",       text: "#d4d4dc",         barBg: "#222240" },
  { id: "amoled",   label: "Negro puro",  bg: "#000000",       text: "#c8c8c8",         barBg: "#111111" },
];

const LINE_HEIGHTS = [
  { label: "Compacto",  value: 1.5 },
  { label: "Normal",    value: 1.9 },
  { label: "Amplio",    value: 2.3 },
  { label: "Muy amplio", value: 2.8 },
];

const ALLOWED_TAGS = new Set([
  "P", "BR", "STRONG", "EM", "B", "I", "U", "S",
  "A", "UL", "OL", "LI", "HR", "BLOCKQUOTE",
  "H1", "H2", "H3", "H4", "H5", "H6", "CODE", "PRE",
]);

const ALLOWED_ATTRS = {
  A: new Set(["href", "title", "target", "rel"]),
};

const stripWpComments = (input) => input.replace(/<!--\s*\/?wp:[\s\S]*?-->/g, "");

const sanitizeHtml = (input) => {
  if (!input) return "";
  if (typeof window === "undefined") return stripWpComments(input);
  const doc = new DOMParser().parseFromString(stripWpComments(input), "text/html");
  const { body } = doc;
  const sanitizeNode = (node) => {
    const children = Array.from(node.children);
    children.forEach((child) => {
      if (!ALLOWED_TAGS.has(child.tagName)) {
        const fragment = doc.createDocumentFragment();
        while (child.firstChild) fragment.appendChild(child.firstChild);
        child.replaceWith(fragment);
        return;
      }
      Array.from(child.attributes).forEach((attr) => {
        const allowed = ALLOWED_ATTRS[child.tagName];
        if (!allowed || !allowed.has(attr.name)) child.removeAttribute(attr.name);
      });
      if (child.tagName === "A") {
        const href = child.getAttribute("href") || "";
        const safe = href.startsWith("http://") || href.startsWith("https://") || href.startsWith("/") || href.startsWith("#");
        if (!safe) child.removeAttribute("href");
        else { child.setAttribute("rel", "noopener noreferrer"); child.setAttribute("target", "_blank"); }
      }
      sanitizeNode(child);
    });
  };
  sanitizeNode(body);
  return body.innerHTML.trim();
};

marked.setOptions({ breaks: true, gfm: true, headerIds: false });

const markdownToHtml = (md) => {
  if (!md) return "";
  try { return marked.parse(md); } catch { return md; }
};

export default function NovelReader() {
  const { seriesId, chapterId, slug } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUserAuth();

  const [fontFamily, setFontFamily] = useState(() => localStorage.getItem("cypher_reader_fontFamily") || "Newsreader");
  const [readerThemeId, setReaderThemeId] = useState(() => localStorage.getItem("cypher_reader_theme") || "default");
  const [fontScale, setFontScale] = useState(() => parseInt(localStorage.getItem("cypher_font_scale")) || 100);
  const [lineHeight, setLineHeight] = useState(() => parseFloat(localStorage.getItem("cypher_line_height")) || 1.9);
  const [isPaginated, setIsPaginated] = useState(() => localStorage.getItem("cypher_paginated") === "true");
  const [showSettings, setShowSettings] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showReport, setShowReport] = useState(false);
  const [showNextCTA, setShowNextCTA] = useState(false);

  useEffect(() => { localStorage.setItem("cypher_reader_fontFamily", fontFamily); }, [fontFamily]);
  useEffect(() => { localStorage.setItem("cypher_reader_theme", readerThemeId); }, [readerThemeId]);
  useEffect(() => { localStorage.setItem("cypher_font_scale", fontScale); }, [fontScale]);
  useEffect(() => { localStorage.setItem("cypher_line_height", lineHeight); }, [lineHeight]);
  useEffect(() => { localStorage.setItem("cypher_paginated", isPaginated); }, [isPaginated]);

  const readerTheme = READER_THEMES.find(t => t.id === readerThemeId) || READER_THEMES[0];

  const { data: chapterList } = useSWR(seriesId ? `/mangas/${seriesId}/chapters?limit=300` : null, fetcher);
  const { data: chapterData, isLoading: chapterLoading } = useSWR(seriesId && chapterId ? `/chapters/by-series/${seriesId}/${chapterId}` : null, fetcher);
  const chapter = chapterData?.data || chapterData || null;
  const { data: series } = useSWR(seriesId ? `/mangas/${seriesId}` : null, fetcher);

  const chapters = chapterList?.items || [];
  const currentIndex = chapters.findIndex((c) => String(c.numero_capitulo) === String(chapterId));
  const prev = currentIndex > 0 ? chapters[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < chapters.length - 1 ? chapters[currentIndex + 1] : null;

  // Progress sync
  const { updateProgress } = useReadingProgress({
    chapterId: chapter?.id, seriesId, nextChapterId: next?.numero_capitulo,
  });

  // Scroll progress tracking
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) { setProgress(100); return; }
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)));
      setProgress(pct);
      updateProgress(pct, null, Math.round(window.scrollY));
      setShowNextCTA(pct >= 95 && !!next);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [chapterId, next, updateProgress]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); setShowNextCTA(false); }, [chapterId]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      const t = e.target.tagName;
      if (t === "INPUT" || t === "TEXTAREA") return;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        if (next) navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`);
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        if (prev) navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`);
      }
      if (e.key === " ") { e.preventDefault(); window.scrollBy({ top: window.innerHeight * 0.85, behavior: "smooth" }); }
      if (e.key === "Home") { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }
      if (e.key === "End") { e.preventDefault(); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" }); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [prev, next, slug, series, seriesId, navigate]);

  const htmlContent = useMemo(() => {
    const raw = chapter?.content || "";
    const format = chapter?.content_format || "html";
    return format === "markdown" ? sanitizeHtml(markdownToHtml(raw)) : sanitizeHtml(raw);
  }, [chapter]);

  const wordCount = useMemo(() => {
    const content = chapter?.content || "";
    return content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
  }, [chapter]);

  const readingTime = Math.max(1, Math.ceil(wordCount / 220));
  const isDarkReader = readerThemeId === "dark" || readerThemeId === "amoled";

  if (chapterLoading) return <div className="flex min-h-screen items-center justify-center" style={{ background: readerTheme.bg, color: readerTheme.text }}>Cargando lectura...</div>;
  if (!chapter) return <div className="flex min-h-screen items-center justify-center" style={{ background: readerTheme.bg, color: readerTheme.text }}>Capitulo no encontrado.</div>;

  const fontStyle = { fontFamily: `'${fontFamily}', serif`, fontSize: `${(fontScale / 100) * 1.25}rem`, lineHeight };

  return (
    <div className="min-h-screen pb-32 transition-colors duration-300" style={{ background: readerTheme.bg, color: readerTheme.text }} onClick={() => showSettings && setShowSettings(false)}>
      <SeoHead 
        title={`${chapter.titulo || `Capítulo ${chapter.numero_capitulo}`} - ${series?.titulo || "Novela"}`}
        description={`Leer Capítulo ${chapter.numero_capitulo} de ${series?.titulo || "la novela"}.`}
        url={`https://cypher.cl/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${chapterId}`}
      />
      {/* Header */}
      <header className="sticky top-0 z-40 border-b transition-colors duration-300" style={{ borderColor: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)", background: `color-mix(in srgb, ${readerTheme.barBg} 85%, transparent)`, backdropFilter: "blur(20px)" }}>
        <div className="mx-auto flex h-14 w-full max-w-[880px] items-center justify-between px-5">
          <button onClick={() => navigate(`/serie/${slug || generateSlug(series?.titulo)}/${seriesId}`)} className="text-sm font-semibold opacity-80 hover:opacity-100 transition">← Volver</button>
          <p className="pp-line-clamp-2 text-center text-sm font-semibold flex-1 px-4">{chapter.titulo || `Capítulo ${chapter.numero_capitulo}`}</p>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowReport(true)} className="opacity-50 hover:opacity-100 transition" title="Reportar problema"><AlertTriangle className="h-4 w-4" /></button>
            <span className="text-xs font-medium opacity-60">{readingTime} min</span>
            <span className="text-xs font-bold opacity-80">{progress}%</span>
          </div>
        </div>
      </header>

      <div className="fixed top-0 left-0 z-50 h-[3px] transition-all duration-200" style={{ width: `${progress}%`, background: isDarkReader ? "#818cf8" : "var(--pp-primary)" }} />

      <main className={`mx-auto pt-10 ${isPaginated ? 'w-full px-0' : 'max-w-[880px] px-5'}`}>
        <div className="mb-10 text-center px-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] opacity-60">Volumen {chapter.numero_volumen || 1} • Capítulo {chapter.numero_capitulo}</p>
          <h1 className="pp-headline mt-3 text-4xl md:text-5xl tracking-tight">{chapter.titulo || "Capítulo"}</h1>
          <p className="mt-3 text-xs opacity-50">{wordCount.toLocaleString()} palabras · ~{readingTime} minutos de lectura</p>
        </div>

        <article className={`reader-html ${isPaginated ? 'px-5' : 'mx-auto max-w-[720px]'}`} style={{...fontStyle, ...(isPaginated ? { columnWidth: '100vw', columnGap: '40px', height: 'calc(100vh - 250px)', overflowX: 'scroll', overflowY: 'hidden', scrollSnapType: 'x mandatory' } : {})}}>
          {htmlContent ? <div dangerouslySetInnerHTML={{ __html: htmlContent }} style={isPaginated ? { height: '100%' } : {}} /> : <p className="opacity-70">Contenido no disponible.</p>}
        </article>

        <div className={`mt-16 flex items-center justify-center gap-3 opacity-30 ${isPaginated ? 'px-5' : ''}`}>
          <div className="h-px w-16 bg-current" /><span className="text-lg">✦</span><div className="h-px w-16 bg-current" />
        </div>

        {/* Next chapter CTA at 95%+ */}
        {showNextCTA && next && (
          <div className="flex justify-center py-8">
            <button onClick={() => navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`)} className="flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold text-white shadow-lg transition-all hover:scale-105" style={{ background: "linear-gradient(135deg, #6366f1, #8b5cf6)" }}>
              Siguiente capítulo <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <button onClick={() => prev && navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`)} disabled={!prev} className="rounded-full border px-6 py-3 text-sm font-semibold disabled:opacity-30 transition hover:opacity-80" style={{ borderColor: isDarkReader ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)" }}>← Capítulo anterior</button>
          <button onClick={() => next && navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`)} disabled={!next} className="rounded-full px-6 py-3 text-sm font-semibold text-white disabled:opacity-30 transition hover:opacity-90" style={{ background: isDarkReader ? "#6366f1" : "var(--pp-primary)" }}>Siguiente capítulo →</button>
        </div>

        <Comments chapterId={chapter?.id} seriesId={seriesId} />
      </main>

      {/* Floating reader bar */}
      <div className="fixed bottom-4 left-1/2 z-50 flex w-[95%] max-w-[760px] -translate-x-1/2 items-center justify-between gap-3 rounded-full px-4 py-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.25)] border transition-colors duration-300" style={{ background: `color-mix(in srgb, ${readerTheme.barBg} 88%, transparent)`, borderColor: isDarkReader ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)", backdropFilter: "blur(24px)", color: readerTheme.text }}>
        <div className="relative">
          <button onClick={(e) => { e.stopPropagation(); setShowSettings(v => !v); }} className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition hover:opacity-80" style={{ background: isDarkReader ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)", fontFamily: `'${fontFamily}', serif` }} title="Configuración de lectura">A</button>
          {showSettings && (
            <div className="absolute bottom-14 left-0 z-50 w-72 rounded-2xl border p-4 shadow-xl" style={{ background: readerTheme.barBg, borderColor: isDarkReader ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)", color: readerTheme.text, backdropFilter: "blur(20px)" }} onClick={(e) => e.stopPropagation()}>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 mb-2 mt-4">Modo de lectura</p>
              <div className="flex gap-1.5 mb-4">
                <button onClick={() => setIsPaginated(false)} className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${!isPaginated ? (isDarkReader ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40" : "bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] ring-1 ring-[var(--pp-primary)]") : "opacity-60 hover:opacity-100"}`}>Vertical</button>
                <button onClick={() => setIsPaginated(true)} className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${isPaginated ? (isDarkReader ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40" : "bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] ring-1 ring-[var(--pp-primary)]") : "opacity-60 hover:opacity-100"}`}>Paginado</button>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 mb-2">Tipografía</p>
              <div className="flex gap-1.5 mb-4">
                {FONTS.map(f => (<button key={f.value} onClick={() => setFontFamily(f.value)} className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${fontFamily === f.value ? (isDarkReader ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40" : "bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] ring-1 ring-[var(--pp-primary)]") : "opacity-60 hover:opacity-100"}`} style={{ fontFamily: `'${f.value}', serif` }}>{f.preview}</button>))}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 mb-2">Tamaño</p>
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setFontScale(v => Math.max(75, v - 5))} className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold transition hover:opacity-80" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }}>A−</button>
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }}><div className="h-full rounded-full transition-all" style={{ width: `${((fontScale - 75) / 70) * 100}%`, background: isDarkReader ? "#818cf8" : "var(--pp-primary)" }} /></div>
                <button onClick={() => setFontScale(v => Math.min(145, v + 5))} className="flex h-8 w-8 items-center justify-center rounded-lg text-base font-bold transition hover:opacity-80" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }}>A+</button>
                <span className="text-xs font-bold w-10 text-right opacity-60">{fontScale}%</span>
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 mb-2">Interlineado</p>
              <div className="flex gap-1.5 mb-4">
                {LINE_HEIGHTS.map(lh => (<button key={lh.value} onClick={() => setLineHeight(lh.value)} className={`flex-1 rounded-lg py-1.5 text-[10px] font-medium transition ${lineHeight === lh.value ? (isDarkReader ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40" : "bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] ring-1 ring-[var(--pp-primary)]") : "opacity-60 hover:opacity-100"}`}>{lh.label}</button>))}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50 mb-2">Fondo de lectura</p>
              <div className="flex gap-2">
                {READER_THEMES.map(rt => (<button key={rt.id} onClick={() => setReaderThemeId(rt.id)} className={`h-8 w-8 rounded-full border-2 transition-all ${readerThemeId === rt.id ? "scale-110 ring-2 ring-offset-1" : "hover:scale-105"}`} style={{ background: rt.id === "default" ? "linear-gradient(135deg, #fcfbf8, #1e1e2e)" : rt.bg, borderColor: readerThemeId === rt.id ? (isDarkReader ? "#818cf8" : "var(--pp-primary)") : (isDarkReader ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)"), ringColor: isDarkReader ? "#818cf8" : "var(--pp-primary)" }} title={rt.label} />))}
              </div>
            </div>
          )}
        </div>
        <div className="h-5 w-px" style={{ background: isDarkReader ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)" }} />
        <div className="flex items-center gap-3 flex-1">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }}><div className="h-full rounded-full transition-all duration-200" style={{ width: `${progress}%`, background: isDarkReader ? "#818cf8" : "var(--pp-primary)" }} /></div>
          <span className="text-xs font-bold opacity-70 w-8 text-right">{progress}%</span>
        </div>
        <div className="h-5 w-px" style={{ background: isDarkReader ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)" }} />
        <div className="flex items-center gap-1">
          <button onClick={() => prev && navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${prev.numero_capitulo}`)} disabled={!prev} className="flex h-8 w-8 items-center justify-center rounded-full text-xs disabled:opacity-20 transition hover:opacity-80" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }} title="Capítulo anterior">‹</button>
          <button onClick={() => next && navigate(`/novela/${slug || generateSlug(series?.titulo)}/${seriesId}/${next.numero_capitulo}`)} disabled={!next} className="flex h-8 w-8 items-center justify-center rounded-full text-xs disabled:opacity-20 transition hover:opacity-80" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }} title="Siguiente capítulo">›</button>
        </div>
        <button onClick={() => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); }} className="hidden md:flex h-8 w-8 items-center justify-center rounded-full text-xs transition hover:opacity-80" style={{ background: isDarkReader ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)" }} title="Pantalla completa">⛶</button>
      </div>

      {showReport && <ReportModal chapterId={chapter.id} onClose={() => setShowReport(false)} />}
    </div>
  );
}
