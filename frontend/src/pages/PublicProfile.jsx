import { useState } from "react";
import { useLocation, useParams, Link, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { BookOpen, MessagesSquare, Clock, Heart, Shield, Edit, Trophy, Target, ArrowLeft, Sparkles, Lock, CheckCircle } from "lucide-react";
import { api } from "../utils/api";
import { useUserAuth } from "../hooks/useUserAuth";
import { resolveImageUrl } from "../utils/branding";
import Navbar from "../components/Navbar";
import { getGlobalPoster } from "../utils/poster";
import { generateSlug } from "../utils/seo";

/* api interceptor already unwraps res.data, so res = { success, profile, comments } */
const fetcher = (url) => api.get(url).then(res => {
  // Handle both shapes: if res has .profile, use as-is; otherwise wrap
  if (res?.profile) return res;
  if (res?.data?.profile) return res.data;
  return res;
});

/* ── Badge icon map ── */
const BADGE_ICONS = {
  "CAPITULOS_LEIDOS": "📖",
  "OBRAS_BIBLIOTECA": "📚",
  "COMENTARIOS_REALIZADOS": "💬",
  "MINUTOS_LEIDOS": "⏱️",
};
const BADGE_COLORS = {
  "CAPITULOS_LEIDOS": { bg: "from-emerald-500 to-teal-600", glow: "shadow-emerald-500/25" },
  "OBRAS_BIBLIOTECA": { bg: "from-rose-500 to-pink-600", glow: "shadow-rose-500/25" },
  "COMENTARIOS_REALIZADOS": { bg: "from-amber-500 to-orange-600", glow: "shadow-amber-500/25" },
  "MINUTOS_LEIDOS": { bg: "from-sky-500 to-blue-600", glow: "shadow-sky-500/25" },
};
const STAT_KEY_MAP = {
  "CAPITULOS_LEIDOS": "capitulos_leidos",
  "OBRAS_BIBLIOTECA": "obras_biblioteca",
  "COMENTARIOS_REALIZADOS": "comentarios_realizados",
  "MINUTOS_LEIDOS": "minutos_leidos",
};

/* Fallback challenges when backend doesn't provide desafios */
const FALLBACK_CHALLENGES = [
  { slug: "lector-novato", nombre: "Lector Novato", descripcion: "Lee 10 capítulos", condicion_tipo: "CAPITULOS_LEIDOS", condicion_valor: 10 },
  { slug: "lector-voraz", nombre: "Lector Voraz", descripcion: "Lee 100 capítulos", condicion_tipo: "CAPITULOS_LEIDOS", condicion_valor: 100 },
  { slug: "comentarista", nombre: "Analista", descripcion: "Escribe 10 comentarios", condicion_tipo: "COMENTARIOS_REALIZADOS", condicion_valor: 10 },
  { slug: "bibliotecario", nombre: "Bibliotecario", descripcion: "Guarda 5 obras en biblioteca", condicion_tipo: "OBRAS_BIBLIOTECA", condicion_valor: 5 },
];

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useUserAuth();

  const { data, isLoading, error, mutate } = useSWR(`/profiles/${userId}`, fetcher, { shouldRetryOnError: false });

  const [commentDraft, setCommentDraft] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--pp-bg)' }}>
        <Navbar />
        <div className="flex flex-col items-center justify-center pt-32 gap-3">
          <div className="h-10 w-10 rounded-full border-4 border-[var(--pp-primary)] border-t-transparent animate-spin" />
          <p className="text-sm text-[var(--pp-muted)] font-semibold">Cargando perfil...</p>
        </div>
      </div>
    );
  }

  if (error) {
    const status = error?.status || error?.response?.status;
    const message = status === 404 ? "Este perfil no existe." : "No se pudo cargar el perfil.";
    return (
      <div className="min-h-screen" style={{ background: "var(--pp-bg)" }}>
        <Navbar />
        <div className="flex flex-col items-center justify-center pt-32 gap-4">
          <div className="text-5xl mb-2">😶</div>
          <p className="text-[var(--pp-muted)] font-semibold">{message}</p>
          <div className="flex items-center gap-3">
            <button onClick={() => mutate()} className="flex items-center gap-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-2 text-sm font-semibold text-[var(--pp-ink)] hover:bg-[var(--pp-surface-soft)]">
              Reintentar
            </button>
            <button onClick={() => navigate("/", { replace: true })} className="flex items-center gap-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-2 text-sm font-semibold text-[var(--pp-ink)] hover:bg-[var(--pp-surface-soft)]">
              <ArrowLeft className="h-4 w-4" /> Volver
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="min-h-screen" style={{ background: "var(--pp-bg)" }}>
        <Navbar />
        <div className="flex flex-col items-center justify-center pt-32 gap-4">
          <p className="text-[var(--pp-muted)] font-semibold">Perfil no encontrado.</p>
          <button onClick={() => navigate("/", { replace: true })} className="flex items-center gap-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-2 text-sm font-semibold text-[var(--pp-ink)] hover:bg-[var(--pp-surface-soft)]">
            <ArrowLeft className="h-4 w-4" /> Volver
          </button>
        </div>
      </div>
    );
  }

  const { profile, comments } = data;
  const isOwner = user?.id === profile.user_id;

  const avatarUrl = resolveImageUrl(profile.avatar_url);
  const initials = (profile.nombre_visible ? profile.nombre_visible[0] : "U").toUpperCase();
  const rawReturnTo = location.state?.returnTo;
  const isUnsafeReturn = !rawReturnTo || rawReturnTo.startsWith("/settings/profile") || rawReturnTo === location.pathname;
  const returnTo = isUnsafeReturn ? "/catalog" : rawReturnTo;

  const toggleLike = async () => {
    if (!user) return alert("Debes iniciar sesión para dar me gusta");
    setLoadingAction(true);
    try { await api.post(`/profiles/${userId}/like`); await mutate(); } catch (e) { /* ignore */ }
    setLoadingAction(false);
  };

  const addComment = async () => {
    if (!user) return alert("Debes iniciar sesión para comentar");
    if (!commentDraft.trim()) return;
    setLoadingAction(true);
    try { await api.post(`/profiles/${userId}/comments`, { content: commentDraft }); setCommentDraft(""); await mutate(); } catch (e) { /* ignore */ }
    setLoadingAction(false);
  };

  const formattedDate = new Date(profile.fecha_creacion).toLocaleDateString("es-CL", { year: 'numeric', month: 'short' });

  // Build challenge data from backend-provided desafios, with fallback
  const rawDesafios = (profile.desafios && profile.desafios.length > 0) ? profile.desafios : FALLBACK_CHALLENGES;
  const challenges = rawDesafios.map(d => {
    const statKey = STAT_KEY_MAP[d.condicion_tipo] || "";
    const current = profile.estadisticas?.[statKey] || 0;
    const unlocked = current >= d.condicion_valor;
    const pct = Math.min(100, Math.floor((current / d.condicion_valor) * 100));
    const colors = BADGE_COLORS[d.condicion_tipo] || BADGE_COLORS["CAPITULOS_LEIDOS"];
    const icon = BADGE_ICONS[d.condicion_tipo] || "🏆";
    return { ...d, current, unlocked, pct, colors, icon };
  });

  const earnedCount = challenges.filter(c => c.unlocked).length;

  return (
    <div className="min-h-screen pb-28" style={{ background: 'var(--pp-bg)' }}>
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 pt-24 md:pt-28">

        {/* ══ Banner ══ */}
        <div className="profile-banner relative overflow-hidden rounded-[2rem] border border-[var(--pp-border)] shadow-[0_20px_60px_-32px_rgba(0,0,0,0.45)]">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-900" />
          <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }} />

          <div className="relative z-10 p-5 sm:p-8 pt-7 sm:pt-10 text-white">
            <div className="mb-5 flex items-center justify-between gap-3">
              <button onClick={() => navigate(returnTo, { replace: true })} className="inline-flex items-center gap-2 rounded-full bg-indigo-950/60 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md hover:bg-indigo-950/80 transition border border-white/10">
                <ArrowLeft className="h-4 w-4" /> Volver
              </button>
              {isOwner && (
                <Link to="/settings/profile" state={{ returnTo: location.pathname }} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-indigo-900 shadow-lg hover:bg-indigo-100 transition">
                  <Edit className="w-4 h-4" /> Editar
                </Link>
              )}
            </div>

            <div className="flex items-center gap-4">
              {avatarUrl && !avatarFailed ? (
                <img src={avatarUrl} alt="Avatar" onError={() => setAvatarFailed(true)} className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover ring-4 ring-white/20 shadow-xl" />
              ) : (
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-white text-indigo-900 ring-4 ring-white/20 shadow-xl text-2xl sm:text-3xl font-extrabold">
                  {initials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold leading-tight sm:text-3xl">
                  <span className="truncate">{profile.nombre_visible || "Usuario"}</span>
                  {profile.insignias?.includes("super-admin") && <Shield className="w-4 h-4 text-yellow-300" />}
                  {profile.badge_equipada && (
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-indigo-50 backdrop-blur-sm border border-white/20">
                      {profile.badge_nombre || profile.badge_equipada.replace(/-/g, " ")}
                    </span>
                  )}
                </h1>
                <p className="mt-1 text-xs font-semibold text-indigo-100/90 sm:text-sm">Miembro desde {formattedDate}</p>
              </div>
            </div>

            {/* Earned badges row */}
            {profile.insignias_detalle?.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {profile.insignias_detalle.map(b => (
                  <span key={b.slug} className="px-3 py-1 bg-white/15 rounded-full text-[10px] font-extrabold backdrop-blur-sm border border-white/20 uppercase tracking-[0.2em] text-indigo-50" title={b.descripcion}>
                    {b.nombre}
                  </span>
                ))}
              </div>
            )}

            {!isOwner && (
              <div className="mt-5">
                <button onClick={toggleLike} disabled={loadingAction} className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold transition backdrop-blur-md border ${profile.user_liked ? "bg-rose-500/90 hover:bg-rose-500 text-white border-rose-400/40 shadow-[0_16px_45px_-28px_rgba(244,63,94,0.8)]" : "bg-white/10 hover:bg-white/15 text-white border-white/20"}`}>
                  <Heart className={`w-4 h-4 ${profile.user_liked ? "fill-current" : ""}`} /> {profile.likes_count} Me gusta
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">

          {/* ══ Left Column ══ */}
          <div className="lg:col-span-1 space-y-6">
            {/* Bio */}
            <section className="rounded-[2rem] border border-[var(--pp-border)] bg-[var(--pp-surface)] p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-[var(--pp-ink)]">Sobre mí</h2>
              <p className="mt-3 text-sm text-[var(--pp-muted)] leading-relaxed whitespace-pre-wrap">
                {profile.biografia || "Sin biografía todavía."}
              </p>
            </section>

            {/* Stats */}
            <section className="rounded-[2rem] border border-[var(--pp-border)] bg-[var(--pp-surface)] p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-[var(--pp-ink)]">Estadísticas</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { label: "Minutos", value: profile.estadisticas.minutos_leidos, Icon: Clock, color: "text-sky-500" },
                  { label: "Capítulos", value: profile.estadisticas.capitulos_leidos, Icon: BookOpen, color: "text-emerald-500" },
                  { label: "Biblioteca", value: profile.estadisticas.obras_biblioteca, Icon: Heart, color: "text-rose-500" },
                  { label: "Aportes", value: profile.estadisticas.comentarios_realizados, Icon: MessagesSquare, color: "text-amber-500" },
                ].map(({ label, value, Icon, color }) => (
                  <div key={label} className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] p-4">
                    <div className="flex items-center justify-between">
                      <Icon className={`h-5 w-5 ${color}`} />
                      <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[var(--pp-muted)]">{label}</span>
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-[var(--pp-ink)]">{value}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* ══ Gamification / Challenges ══ */}
            <section className="rounded-[2rem] border border-[var(--pp-border)] bg-[var(--pp-surface)] p-5 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <h2 className="text-base font-extrabold text-[var(--pp-ink)]">Desafíos</h2>
                </div>
                <span className="text-xs font-black px-2.5 py-1 bg-amber-500/10 text-amber-600 rounded-full border border-amber-500/20">
                  {earnedCount}/{challenges.length}
                </span>
              </div>
              <p className="text-[11px] text-[var(--pp-muted)] mb-5">Completa desafíos para ganar insignias</p>

              <div className="space-y-3">
                {challenges.map((c) => (
                  <div key={c.slug} className={`relative rounded-2xl border p-4 transition-all duration-300 ${c.unlocked ? 'border-emerald-500/30 bg-emerald-500/[0.04]' : 'border-[var(--pp-border)] bg-[var(--pp-surface-soft)]'}`}>
                    <div className="flex items-start gap-3">
                      {/* Badge icon */}
                      <div className={`flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-xl text-lg ${c.unlocked ? `bg-gradient-to-br ${c.colors.bg} shadow-lg ${c.colors.glow}` : 'bg-[var(--pp-surface)] border border-[var(--pp-border)]'}`}>
                        {c.unlocked ? <CheckCircle className="w-5 h-5 text-white" /> : <span className="grayscale opacity-50">{c.icon}</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm font-extrabold ${c.unlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--pp-ink)]'}`}>
                            {c.nombre}
                          </span>
                          <span className="text-[10px] font-bold text-[var(--pp-muted)] tabular-nums">{c.current}/{c.condicion_valor}</span>
                        </div>
                        <p className="text-[11px] text-[var(--pp-muted)] mt-0.5 leading-tight">{c.descripcion}</p>
                        {/* Progress bar */}
                        <div className="mt-2.5 h-1.5 w-full bg-[var(--pp-surface)] rounded-full overflow-hidden border border-[var(--pp-border)]">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ease-out ${c.unlocked ? `bg-gradient-to-r ${c.colors.bg}` : 'bg-indigo-500/70'}`}
                            style={{ width: `${c.pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    {c.unlocked && (
                      <div className="absolute top-2 right-2">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      </div>
                    )}
                  </div>
                ))}
                {challenges.length === 0 && (
                  <p className="text-sm text-[var(--pp-muted)] text-center py-4">No hay desafíos disponibles.</p>
                )}
              </div>
            </section>
          </div>

          {/* ══ Right Column ══ */}
          <div className="lg:col-span-2 space-y-6">

            {/* Exhibidor */}
            <section className="rounded-[2rem] border border-[var(--pp-border)] bg-[var(--pp-surface)] p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-[var(--pp-ink)]">Exhibidor</h2>
              {profile.exhibidor?.length > 0 ? (
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {profile.exhibidor.map(serie => (
                    <Link to={`/serie/${generateSlug(serie.titulo)}/${serie.id}`} key={serie.id} className="group flex flex-col gap-2">
                       <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl shadow-sm transition-transform group-hover:-translate-y-1 group-hover:shadow-lg" style={{ background: "var(--pp-surface-soft)" }}>
                         <img src={resolveImageUrl(serie.portada_url) || getGlobalPoster()} onError={(e) => { e.currentTarget.src = getGlobalPoster(); }} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" alt={serie.titulo} loading="lazy" />
                       </div>
                       <span className="text-xs font-semibold text-[var(--pp-ink)] line-clamp-2 leading-tight group-hover:text-[var(--pp-primary)]">{serie.titulo}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-[var(--pp-border)] bg-[var(--pp-surface-soft)] py-8 text-center text-[var(--pp-muted)]">
                  <p className="text-sm font-semibold">Aún no ha exhibido ninguna obra.</p>
                </div>
              )}
            </section>

            {/* Muro de Comentarios */}
            <section className="rounded-[2rem] border border-[var(--pp-border)] bg-[var(--pp-surface)] p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-[var(--pp-ink)]">Muro</h2>

              {user && (
                <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
                  <textarea value={commentDraft} onChange={e => setCommentDraft(e.target.value.slice(0, 1000))} placeholder="Escribe algo en el muro..." rows={2} maxLength={1000} className="w-full resize-none rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-3 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)] focus:ring-4 focus:ring-[var(--pp-primary-fog)]" />
                  <button onClick={addComment} disabled={!commentDraft.trim() || loadingAction} className="rounded-2xl bg-[var(--pp-primary)] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[var(--pp-primary-strong)] disabled:opacity-50">
                    Postear
                  </button>
                </div>
              )}

              <div className="mt-6 space-y-4">
                {(comments || []).length === 0 ? (
                  <p className="text-sm text-[var(--pp-muted)] text-center py-4">No hay publicaciones en el muro todavía.</p>
                ) : (
                  (comments || []).map(c => (
                    <article key={c.id} className="flex gap-3">
                       <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] text-xs font-extrabold text-[var(--pp-muted)]">
                         {c.nombre_visible ? c.nombre_visible[0].toUpperCase() : "U"}
                       </div>
                       <div className="flex-1 rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] p-4">
                         <div className="flex justify-between items-start mb-1">
                           <p className="text-xs font-extrabold text-[var(--pp-ink)] hover:text-[var(--pp-primary)] cursor-pointer flex items-center gap-2">
                             <Link to={`/profile/${c.autor_id}`}>{c.nombre_visible || "Usuario"}</Link>
                             {c.insignias?.includes("super-admin") && <Shield className="w-3 h-3 text-yellow-500" />}
                             {c.badge_equipada && (
                               <span className="rounded-full bg-[var(--pp-primary-fog)] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--pp-primary)]">
                                 {c.badge_nombre || c.badge_equipada.replace(/-/g, " ")}
                               </span>
                             )}
                           </p>
                           <span className="text-[10px] text-[var(--pp-muted)] font-semibold whitespace-nowrap ml-2">
                             {new Date(c.creado_en).toLocaleString("es-CL", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}
                           </span>
                         </div>
                         <p className="text-sm text-[var(--pp-muted)] leading-relaxed whitespace-pre-wrap">{c.contenido}</p>
                       </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
