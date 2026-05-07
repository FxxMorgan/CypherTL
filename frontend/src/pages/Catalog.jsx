import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, LogOut, Heart, UserCircle, Users } from "lucide-react";
import useSWR from "swr";
import { api } from "../utils/api";
import { getGlobalPoster } from "../utils/poster";
import { generateSlug } from "../utils/seo";
import Navbar from "../components/Navbar";
import { getTipoLabel, getStatusLabel, resolveImageUrl } from "../utils/branding";

const fetcher = (url) => api.get(url);
const filters = ["", "novela", "manga", "anime"];

function CardCover({ item }) {
  return <img src={resolveImageUrl(item?.portada_url) || getGlobalPoster()} alt={item?.titulo || "Poster"} className="h-full w-full object-cover" />;
}

export default function Catalog() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [genero, setGenero] = useState("");

  const query = new URLSearchParams({
    page: String(page),
    limit: "20",
    ...(type ? { type } : {}),
    ...(estado ? { estado } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(genero.trim() ? { genero: genero.trim() } : {}),
  }).toString();

  const { data, isLoading } = useSWR(`/mangas?${query}`, fetcher);
  const items = data?.items || [];

  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / (data?.limit || 20)));

  return (
    <div className="min-h-screen pb-28 md:pb-14" style={{ background: 'var(--pp-bg)' }}>
      <Navbar type={type || "novela"} />

      <main className="mx-auto max-w-screen-2xl px-5 pt-24 md:px-16 md:pt-28">
        <div className="grid gap-8 md:grid-cols-[250px_1fr]">
          <aside className="pp-frost sticky top-28 hidden h-[calc(100vh-8rem)] rounded-[2rem] p-6 md:flex md:flex-col">
            <h2 className="text-4xl font-semibold tracking-tight text-[var(--pp-ink)]">Biblioteca</h2>
            <p className="mt-1 text-sm text-[var(--pp-muted)]">Explorar el portal</p>

            <div className="mt-8 space-y-2 text-sm font-medium text-slate-600">
              {filters.filter(Boolean).map((f) => (
                <button
                  key={f}
                  onClick={() => { setType(f); setPage(1); }}
                  className={`block w-full rounded-full px-4 py-3 text-left transition ${type === f ? "bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] font-semibold" : "hover:bg-[var(--pp-surface)]"}`}
                >
                  {getTipoLabel(f)}
                </button>
              ))}
            </div>

            <button onClick={() => { setType(""); setPage(1); }} className="mt-auto rounded-full bg-[var(--pp-primary)] py-3 text-sm font-semibold text-white">
              Ver todo
            </button>
          </aside>

          <section>
            <div className="mb-7 flex flex-wrap gap-3">
              {filters.map((f) => (
                <button
                  key={f || "all"}
                  onClick={() => {
                    setType(f);
                    setPage(1);
                  }}
                  className={`rounded-full px-5 py-2 text-sm font-medium transition ${
                    type === f
                      ? "bg-[var(--pp-primary)] text-white shadow-[0_15px_35px_-16px_var(--pp-primary-fog)]"
                      : "border border-[var(--pp-border)] bg-[var(--pp-surface)] text-[var(--pp-ink)]"
                  }`}
                >
                  {f ? getTipoLabel(f) : "Todo"}
                </button>
              ))}
            </div>

            <div className="mb-6 grid gap-3 md:grid-cols-[1fr_240px_240px]">
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Buscar por título o sinopsis…"
                className="w-full rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-sm outline-none text-[var(--pp-ink)]"
              />
              <select
                value={estado}
                onChange={(e) => { setEstado(e.target.value); setPage(1); }}
                className="w-full rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-sm outline-none text-[var(--pp-ink)]"
              >
                <option value="">Estado (todos)</option>
                <option value="en_emision">En emisión</option>
                <option value="finalizada">Finalizada</option>
                <option value="pausada">Pausada</option>
                <option value="cancelada">Cancelada</option>
              </select>
              <input
                value={genero}
                onChange={(e) => { setGenero(e.target.value); setPage(1); }}
                placeholder='Género (ej: "fantasía")'
                className="w-full rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-sm outline-none text-[var(--pp-ink)]"
              />
            </div>

            {isLoading ? (
              <div className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-6 text-[var(--pp-muted)]">Cargando biblioteca...</div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-6 text-[var(--pp-muted)]">No hay obras para esta combinacion de filtros.</div>
            ) : (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {items.map((item) => (
                  <button key={item.id} onClick={() => navigate(`/serie/${generateSlug(item.titulo)}/${item.id}`)} className="text-left">
                    <div className="pp-soft-shadow aspect-[2/3] overflow-hidden rounded-xl bg-[var(--pp-surface)]">
                      <CardCover item={item} />
                    </div>
                    <h3 className="pp-line-clamp-2 mt-3 text-sm font-semibold text-[var(--pp-ink)]">{item.titulo}</h3>
                    {item.scan_nombre && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-indigo-600">
                        <Users className="h-3 w-3" /> {item.scan_nombre}
                      </p>
                    )}
                    <p className="mt-1 text-xs uppercase tracking-[0.15em] text-[var(--pp-muted)]">{getTipoLabel(item.tipo)} · {getStatusLabel(item.estado)}</p>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-5 py-2 text-sm font-medium text-[var(--pp-ink)] disabled:opacity-45"
              >
                Anterior
              </button>
              <span className="text-sm text-[var(--pp-muted)]">Pagina {page} / {totalPages}</span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-5 py-2 text-sm font-medium text-[var(--pp-ink)] disabled:opacity-45"
              >
                Siguiente
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
