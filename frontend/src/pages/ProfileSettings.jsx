import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { Loader2, Save, Star, ArrowLeft, Camera } from "lucide-react";
import { api } from "../utils/api";
import { useUserAuth } from "../hooks/useUserAuth";
import { resolveImageUrl } from "../utils/branding";
import Navbar from "../components/Navbar";
import { getGlobalPoster } from "../utils/poster";

/* The api interceptor already unwraps res.data, so res here is { success, profile, comments } */
const fetcher = (url) => api.get(url).then(r => r.profile || r);

export function ProfileSettings() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useUserAuth();
  const avatarInputRef = useRef(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const { data: myProfile, isLoading: profileLoading, mutate: mutateProfile } = useSWR(user?.id ? `/profiles/${user.id}` : null, fetcher);
  const { data: favorites, isLoading: favsLoading } = useSWR(user?.id ? `/users/me/bookmarks` : null, fetcher);

  const [biografia, setBiografia] = useState("");
  const [exhibidorIds, setExhibidorIds] = useState([]);
  const [badgeEquipada, setBadgeEquipada] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [avatarSubmitting, setAvatarSubmitting] = useState(false);
  const [errorDesc, setErrorDesc] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [avatarPreview, setAvatarPreview] = useState(null);

  const profilePath = user?.id ? `/profile/${user.id}` : "/profile";
  const rawReturnTo = location.state?.returnTo;
  const returnToProfile = rawReturnTo && !rawReturnTo.startsWith("/settings/profile") ? rawReturnTo : profilePath;

  const favoritesList = Array.isArray(favorites)
    ? favorites
    : favorites?.data || favorites?.items || [];

  useEffect(() => {
    if (myProfile) {
      setBiografia(myProfile.biografia || "");
      if (Array.isArray(myProfile.exhibidor)) {
        setExhibidorIds(myProfile.exhibidor.map(s => s.id));
      }
      setBadgeEquipada(myProfile.badge_equipada || "");
    }
  }, [myProfile]);

  const toggleExhibit = (seriesId) => {
    if (exhibidorIds.includes(seriesId)) {
      setExhibidorIds(exhibidorIds.filter(id => id !== seriesId));
    } else {
      if (exhibidorIds.length >= 5) {
        setErrorDesc("Solo puedes exhibir hasta 5 obras.");
        setTimeout(() => setErrorDesc(""), 3000);
        return;
      }
      setExhibidorIds([...exhibidorIds, seriesId]);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Client-side validation
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      setErrorDesc("La imagen no puede superar los 2MB.");
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setErrorDesc("Solo se permiten archivos JPG, PNG, WebP o GIF.");
      return;
    }

    setAvatarPreview(URL.createObjectURL(file));
    setAvatarSubmitting(true);
    setErrorDesc("");
    try {
      const form = new FormData();
      form.append("avatar", file);
      await api.upload("/profiles/avatar", form);
      setSuccessMsg("¡Foto de perfil actualizada!");
      await mutateProfile();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      setErrorDesc(err.message || "Error al subir la foto.");
    } finally {
      setAvatarSubmitting(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorDesc("");
    setSuccessMsg("");
    try {
      await api.post("/profiles/settings", {
        biografia: biografia.trim(),
        exhibidor_ids: exhibidorIds
      });

      if (badgeEquipada !== (myProfile?.badge_equipada || "")) {
        await api.put("/profiles/badge", { badge_slug: badgeEquipada || null });
      }

      setSuccessMsg("¡Perfil actualizado con éxito!");
      await mutateProfile();
      setTimeout(() => navigate(returnToProfile), 1500);
    } catch (err) {
      setErrorDesc(err.message || "Error al actualizar perfil");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return <div className="p-10 text-center" style={{ background: 'var(--pp-bg)' }}>Inicia sesión para editar tu perfil.</div>;
  }

  if (profileLoading || favsLoading) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--pp-bg)' }}>
        <Navbar />
        <div className="pt-32 text-center"><Loader2 className="animate-spin inline mr-2" /> Cargando configuración...</div>
      </div>
    );
  }

  const avatarUrl = avatarPreview || resolveImageUrl(myProfile?.avatar_url);
  const initials = user?.display_name ? user.display_name[0].toUpperCase() : "U";

  // Get badge details from profile data
  const badgeDetails = myProfile?.insignias_detalle || [];
  const earnedSlugs = myProfile?.insignias || [];

  return (
    <div className="min-h-screen pb-32" style={{ background: 'var(--pp-bg)' }}>
      <Navbar />

      <div className="mx-auto max-w-4xl px-4 pt-24 md:pt-28">
        {/* Back + Header */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            onClick={() => navigate(returnToProfile, { replace: true })}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-2 text-sm font-extrabold text-[var(--pp-ink)] hover:bg-[var(--pp-surface-soft)] transition shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Volver al perfil
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--pp-ink)]">Editar Perfil</h1>
            <p className="mt-1 text-sm text-[var(--pp-muted)]">Ajusta tu foto, biografía y exhibidor.</p>
          </div>
        </div>

        {errorDesc && <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{errorDesc}</div>}
        {successMsg && <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">{successMsg}</div>}

        {/* Avatar upload */}
        <section className="mb-6 bg-[var(--pp-surface)] p-5 sm:p-8 rounded-[2rem] shadow-sm border border-[var(--pp-border)]">
          <h2 className="text-base font-extrabold text-[var(--pp-ink)] mb-4">Foto de Perfil</h2>
          <div className="flex items-center gap-5">
            <div className="relative group">
              {avatarUrl && !avatarFailed ? (
                <img src={avatarUrl} alt="Avatar" onError={() => setAvatarFailed(true)} className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-4 ring-[var(--pp-primary-fog)]" />
              ) : (
                <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full bg-[var(--pp-primary-fog)] text-2xl sm:text-3xl font-extrabold text-[var(--pp-primary)] ring-4 ring-[var(--pp-primary-fog)]">
                  {initials}
                </div>
              )}
              <button type="button" onClick={() => avatarInputRef.current?.click()} className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-6 w-6 text-white" />
              </button>
            </div>
            <div>
              <p className="text-sm text-[var(--pp-muted)] mb-2">Sube una foto JPG, PNG o WebP. Máx 2MB.</p>
              <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleAvatarChange} />
              <button type="button" onClick={() => avatarInputRef.current?.click()} disabled={avatarSubmitting} className="flex items-center gap-2 rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-4 py-2 text-sm font-extrabold text-[var(--pp-ink)] hover:bg-[var(--pp-surface)] transition disabled:opacity-60">
                {avatarSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                {avatarSubmitting ? "Subiendo..." : "Cambiar foto"}
              </button>
            </div>
          </div>
        </section>

        <form onSubmit={onSubmit} className="space-y-8">
          {/* Biografía */}
          <section className="bg-[var(--pp-surface)] p-5 sm:p-8 rounded-[2rem] shadow-sm border border-[var(--pp-border)]">
            <h2 className="text-base font-extrabold text-[var(--pp-ink)] mb-2">Sobre ti</h2>
            <p className="text-sm text-[var(--pp-muted)] mb-6">Escribe una breve biografía que otras personas verán al visitar tu perfil.</p>
            <textarea
              value={biografia}
              onChange={e => setBiografia(e.target.value.slice(0, 500))}
              placeholder="Hola, soy un ávido lector..."
              rows={4}
              maxLength={500}
              className="w-full resize-none rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-5 py-4 text-[var(--pp-ink)] outline-none transition-all focus:border-[var(--pp-primary)] focus:bg-[var(--pp-surface)] focus:ring-4 focus:ring-[var(--pp-primary-fog)]"
            />
            <p className="text-xs text-[var(--pp-muted)] mt-2 text-right font-semibold">{biografia.length} / 500</p>
          </section>

          {/* Exhibidor */}
          <section className="bg-[var(--pp-surface)] p-5 sm:p-8 rounded-[2rem] shadow-sm border border-[var(--pp-border)]">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-extrabold text-[var(--pp-ink)]">Tu Exhibidor</h2>
              <span className="text-xs font-black px-3 py-1 bg-[var(--pp-primary-fog)] text-[var(--pp-primary)] rounded-full">{exhibidorIds.length} / 5</span>
            </div>
            <p className="text-sm text-[var(--pp-muted)] mb-6">Selecciona hasta 5 obras de tus favoritos para mostrar en tu perfil público.</p>

            {favoritesList.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {favoritesList.map((fav) => {
                  const isSelected = exhibidorIds.includes(fav.id);
                  return (
                    <div
                      key={fav.id}
                      onClick={() => toggleExhibit(fav.id)}
                      className={`group relative cursor-pointer overflow-hidden rounded-2xl transition-all duration-300 ${
                        isSelected ? 'ring-4 ring-[var(--pp-primary)] ring-offset-2 ring-offset-[var(--pp-bg)]' : 'hover:ring-2 hover:ring-[var(--pp-primary)] hover:ring-offset-1 hover:ring-offset-[var(--pp-bg)]'
                      }`}
                    >
                      <div className="aspect-[2/3] w-full" style={{ background: "var(--pp-surface-soft)" }}>
                        <img
                          src={resolveImageUrl(fav.portada_url) || getGlobalPoster()}
                          alt={fav.titulo}
                          onError={(e) => { e.currentTarget.src = getGlobalPoster(); }}
                          className={`h-full w-full object-cover transition-all duration-500 ${isSelected ? 'scale-110 brightness-75' : 'group-hover:scale-105'}`}
                          loading="lazy"
                        />
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-8">
                        <p className="text-xs font-semibold text-white line-clamp-2">{fav.titulo}</p>
                      </div>
                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-[var(--pp-primary)] rounded-full p-1.5 shadow-lg">
                          <Star className="w-3 h-3 text-white fill-current" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--pp-border)] bg-[var(--pp-surface-soft)] py-12 text-center text-[var(--pp-muted)] font-semibold">
                Aún no tienes obras favoritas. Guarda en tu biblioteca para que aparezcan aquí.
              </div>
            )}
          </section>

          {/* Insignia Equipada */}
          <section className="bg-[var(--pp-surface)] p-5 sm:p-8 rounded-[2rem] shadow-sm border border-[var(--pp-border)]">
            <h2 className="text-base font-extrabold text-[var(--pp-ink)] mb-2">Tu Insignia</h2>
            <p className="text-sm text-[var(--pp-muted)] mb-6">Selecciona una insignia ganada para mostrarla junto a tu nombre.</p>

            <div className="flex flex-wrap gap-3">
              <label className={`cursor-pointer rounded-2xl border px-4 py-3 transition-all ${!badgeEquipada ? 'border-[var(--pp-primary)] bg-[var(--pp-primary-fog)]' : 'border-[var(--pp-border)] hover:bg-[var(--pp-surface-soft)]'}`}>
                <input type="radio" name="badge" value="" className="hidden" checked={!badgeEquipada} onChange={() => setBadgeEquipada("")} />
                <span className="font-extrabold text-[var(--pp-ink)]">Ninguna</span>
              </label>

              {badgeDetails.length > 0 ? (
                badgeDetails.map((badge) => (
                  <label key={badge.slug} className={`cursor-pointer rounded-2xl border px-4 py-3 transition-all ${badgeEquipada === badge.slug ? 'border-[var(--pp-primary)] bg-[var(--pp-primary-fog)]' : 'border-[var(--pp-border)] hover:bg-[var(--pp-surface-soft)]'}`}>
                    <input type="radio" name="badge" value={badge.slug} className="hidden" checked={badgeEquipada === badge.slug} onChange={() => setBadgeEquipada(badge.slug)} />
                    <span className="font-extrabold text-[var(--pp-ink)]">{badge.nombre}</span>
                  </label>
                ))
              ) : earnedSlugs.length > 0 ? (
                earnedSlugs.map((slug) => (
                  <label key={slug} className={`cursor-pointer rounded-2xl border px-4 py-3 transition-all ${badgeEquipada === slug ? 'border-[var(--pp-primary)] bg-[var(--pp-primary-fog)]' : 'border-[var(--pp-border)] hover:bg-[var(--pp-surface-soft)]'}`}>
                    <input type="radio" name="badge" value={slug} className="hidden" checked={badgeEquipada === slug} onChange={() => setBadgeEquipada(slug)} />
                    <span className="font-extrabold text-[var(--pp-ink)] capitalize">{slug.replace(/-/g, " ")}</span>
                  </label>
                ))
              ) : (
                <p className="text-sm text-[var(--pp-muted)] py-3">Aún no has ganado insignias.</p>
              )}
            </div>

            <div className="mt-6 p-4 rounded-2xl bg-[var(--pp-surface-soft)] border border-[var(--pp-border)]">
              <p className="text-xs font-black text-[var(--pp-muted)] uppercase tracking-[0.18em] mb-2">Vista previa en comentarios</p>
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-[var(--pp-primary-fog)] flex items-center justify-center font-extrabold text-[var(--pp-primary)]">
                  {initials}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[var(--pp-ink)]">{user.display_name || user.email}</span>
                    {badgeEquipada && (
                      <span className="rounded-full bg-[var(--pp-primary-fog)] px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.16em] text-[var(--pp-primary)]">
                        {(badgeDetails.find(b => b.slug === badgeEquipada)?.nombre) || badgeEquipada.replace(/-/g, " ")}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[var(--pp-muted)]">Este es un comentario de prueba.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Submit */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[var(--pp-primary)] px-8 py-3.5 font-extrabold text-white shadow-[0_16px_45px_-30px_var(--pp-primary-fog)] transition-all hover:bg-[var(--pp-primary-strong)] disabled:opacity-70 disabled:shadow-none min-w-[200px]"
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProfileSettings;
