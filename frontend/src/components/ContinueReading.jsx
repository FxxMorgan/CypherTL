import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import { api } from "../utils/api";
import { generateSlug } from "../utils/seo";
import { resolveImageUrl } from "../utils/branding";
import { getGlobalPoster } from "../utils/poster";
import { BookOpen, Play } from "lucide-react";

const fetcher = (url) => api.get(url);

function progressToLabel(pct) {
  if (pct >= 100) return "Leído";
  if (pct >= 50) return "A medias";
  if (pct > 0) return "Empezado";
  return "Nuevo";
}

export default function ContinueReading() {
  const navigate = useNavigate();
  const token = localStorage.getItem("cypher_user_token");
  const { data, isLoading } = useSWR(token ? "/users/me/progress?limit=8" : null, fetcher);

  const items = (data?.items || data?.data || []).filter(Boolean);

  if (isLoading) return null;
  if (!token || items.length === 0) return null;

  return (
    <section className="mt-28">
      <div className="flex items-center gap-3 mb-2">
        <BookOpen className="h-5 w-5 text-violet-500" />
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">Continuar leyendo</p>
      </div>
      <h3 className="pp-headline text-4xl">Retoma tu historia</h3>
      <p className="mt-2 text-[var(--pp-muted)]">Justo donde lo dejaste</p>

      <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {items.slice(0, 8).map((item) => {
          const readerPath = item.tipo === "novela" ? "novela" : item.tipo === "anime" ? "anime" : "manga";
          const targetUrl = `/${readerPath}/${generateSlug(item.serie_titulo)}/${item.serie_id}/${item.numero_capitulo}`;
          return (
            <button
              key={item.id}
              onClick={() => navigate(targetUrl)}
              className="group text-left relative"
            >
              <div className="aspect-[2/3] overflow-hidden rounded-xl shadow-md ring-1 ring-[var(--pp-border)] transition-all group-hover:-translate-y-1 group-hover:shadow-xl relative" style={{ background: "var(--pp-surface)" }}>
                <img
                  src={resolveImageUrl(item.portada_url) || getGlobalPoster()}
                  alt={item.serie_titulo}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Play className="h-3 w-3 text-white/80" />
                    <span className="text-[10px] font-bold uppercase text-white/90">
                      Cap. {item.numero_capitulo}
                    </span>
                  </div>
                  <div className="h-1 bg-white/20 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${item.porcentaje || 0}%`, background: item.porcentaje >= 100 ? "#22c55e" : "#818cf8" }}
                    />
                  </div>
                  <span className="text-[9px] font-semibold text-white/60 mt-0.5 block">
                    {item.porcentaje ?? 0}% • {progressToLabel(item.porcentaje ?? 0)}
                  </span>
                </div>
              </div>
              <h4 className="mt-2 text-xs font-bold text-[var(--pp-ink)] line-clamp-1 group-hover:text-[var(--pp-primary)] transition">
                {item.serie_titulo}
              </h4>
            </button>
          );
        })}
      </div>
    </section>
  );
}
