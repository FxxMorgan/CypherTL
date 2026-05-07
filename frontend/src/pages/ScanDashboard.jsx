import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useSWR from "swr";
import { Plus, Users, LayoutDashboard, Search, Trash2, ArrowRight, Loader2, AlertCircle } from "lucide-react";
import { api } from "../utils/api";
import { useUserAuth } from "../hooks/useUserAuth";
import Navbar from "../components/Navbar";

const fetcher = (url) => api.get(url).then(r => r.data);

export default function ScanDashboard() {
  const navigate = useNavigate();
  const { user } = useUserAuth();
  
  const { data: myScan, mutate: mutateMyScan } = useSWR(user ? "/scans/my" : null, fetcher);
  const { data: series, isLoading: seriesLoading } = useSWR(myScan ? `/scans/${myScan.id}/series` : null, fetcher);
  const { data: scanFull, mutate: mutateScanFull } = useSWR(myScan ? `/scans/${myScan.slug}` : null, fetcher);

  const [activeTab, setActiveTab] = useState("series"); // "series", "members"
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return <div className="p-10 text-center">Debes iniciar sesión.</div>;
  }

  // Si terminó de cargar y no tiene scan, mostrar CTA para crear uno
  if (myScan === null) {
    return (
      <div className="min-h-screen bg-[var(--pp-bg)]">
        <Navbar />
        <div className="flex flex-col h-[calc(100vh-80px)] items-center justify-center max-w-lg mx-auto text-center px-4">
          <Users className="h-16 w-16 text-[var(--pp-muted)] mb-6" />
          <h1 className="text-3xl font-extrabold text-[var(--pp-ink)] mb-4">No tienes un Scan</h1>
          <p className="text-[var(--pp-muted)] mb-8">
            Para gestionar un dashboard necesitas ser dueño de un scan group. 
            Crea el tuyo propio y empieza a publicar tus traducciones.
          </p>
          <Link to="/scan/create" className="rounded-xl bg-[var(--pp-primary)] px-8 py-3.5 font-bold text-white hover:bg-[var(--pp-primary-strong)] transition">
            Crear Scan Group
          </Link>
        </div>
      </div>
    );
  }

  if (!myScan) return <div className="p-10 text-center">Cargando...</div>;

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setInviting(true);
    setError("");
    try {
      await api.post(`/scans/${myScan.id}/members`, { email: inviteEmail, rol: inviteRole });
      setInviteEmail("");
      await mutateScanFull();
    } catch (err) {
      setError(err.message || "Error al invitar usuario");
    } finally {
      setInviting(false);
    }
  };

  const removeMember = async (memberId) => {
    if (!confirm("¿Seguro que quieres remover a este miembro?")) return;
    try {
      await api.delete(`/scans/${myScan.id}/members/${memberId}`);
      await mutateScanFull();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--pp-bg)] pb-20">
      <Navbar />

      <main className="mx-auto max-w-[1200px] px-6 pt-24 md:pt-32">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[var(--pp-ink)] flex items-center gap-3">
              {myScan.nombre}
              <span className="text-xs font-bold bg-[var(--pp-surface-soft)] text-[var(--pp-muted)] px-2 py-1 rounded-md uppercase tracking-wider border border-[var(--pp-border)]">
                Dashboard
              </span>
            </h1>
            <div className="flex gap-4 mt-3">
              <Link to={`/scan/${myScan.slug}`} className="text-sm font-medium text-[var(--pp-primary)] hover:underline flex items-center gap-1">
                Ver perfil público <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-8 flex gap-2 border-b border-[var(--pp-border)] pb-px">
          <button
            onClick={() => setActiveTab("series")}
            className={`px-5 py-3 text-sm font-bold border-b-2 transition ${
              activeTab === "series" ? "border-[var(--pp-primary)] text-[var(--pp-primary)]" : "border-transparent text-[var(--pp-muted)] hover:text-[var(--pp-ink)]"
            }`}
          >
            Series ({myScan.series_total || 0})
          </button>
          <button
            onClick={() => setActiveTab("members")}
            className={`px-5 py-3 text-sm font-bold border-b-2 transition ${
              activeTab === "members" ? "border-[var(--pp-primary)] text-[var(--pp-primary)]" : "border-transparent text-[var(--pp-muted)] hover:text-[var(--pp-ink)]"
            }`}
          >
            Miembros ({myScan.miembros_count || 0})
          </button>
        </div>

        {activeTab === "series" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--pp-ink)]">Tus Proyectos</h2>
              <Link 
                to="/scan/dashboard/submit-series"
                className="flex items-center gap-2 rounded-xl bg-[var(--pp-primary)] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--pp-primary-strong)] transition"
              >
                <Plus className="h-4 w-4" /> Subir Proyecto
              </Link>
            </div>

            {myScan.series_pendientes > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold">Series en revisión</h4>
                  <p className="text-sm mt-1">Tienes {myScan.series_pendientes} proyecto(s) esperando aprobación del staff. Estarán visibles una vez aprobados.</p>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)]">
              {seriesLoading ? (
                <div className="p-8 text-center text-[var(--pp-muted)]">Cargando...</div>
              ) : series?.length > 0 ? (
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--pp-surface-soft)] text-[var(--pp-muted)]">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Título</th>
                      <th className="px-6 py-4 font-semibold">Tipo</th>
                      <th className="px-6 py-4 font-semibold">Estado de Moderación</th>
                      <th className="px-6 py-4 font-semibold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pp-border)]">
                    {series.map(s => (
                      <tr key={s.id} className="hover:bg-[var(--pp-surface-soft)]/50 transition">
                        <td className="px-6 py-4 font-semibold text-[var(--pp-ink)]">{s.titulo}</td>
                        <td className="px-6 py-4">
                          <span className="capitalize text-[var(--pp-muted)]">{s.tipo}</span>
                        </td>
                        <td className="px-6 py-4">
                          {s.aprobada === 1 ? (
                            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20">
                              Aprobado
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/20">
                              Pendiente revisión
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <Link 
                              to={`/scan/dashboard/series/${s.id}/edit`}
                              className="text-[var(--pp-muted)] hover:text-[var(--pp-ink)] font-medium text-sm transition"
                            >
                              Editar
                            </Link>
                            {s.aprobada === 1 && (
                              <Link 
                                to={`/scan/dashboard/series/${s.id}/chapters`}
                                className="text-[var(--pp-primary)] hover:underline font-medium text-sm"
                              >
                                Gestionar Capítulos
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-12 text-center text-[var(--pp-muted)]">
                  Aún no has subido ningún proyecto.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "members" && (
          <div className="grid md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <h2 className="text-lg font-bold text-[var(--pp-ink)]">Lista de Miembros</h2>
              <div className="overflow-hidden rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)]">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--pp-surface-soft)] text-[var(--pp-muted)]">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Usuario</th>
                      <th className="px-6 py-4 font-semibold">Rol</th>
                      <th className="px-6 py-4 font-semibold text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pp-border)]">
                    {scanFull?.miembros?.map(m => (
                      <tr key={m.id}>
                        <td className="px-6 py-4">
                          <Link to={`/profile/${m.id}`} className="font-semibold text-[var(--pp-ink)] hover:text-[var(--pp-primary)]">
                            {m.nombre_visible || m.email || `Usuario ${m.id}`}
                          </Link>
                        </td>
                        <td className="px-6 py-4 capitalize text-[var(--pp-muted)]">{m.rol}</td>
                        <td className="px-6 py-4 text-right">
                          {m.rol !== "owner" && (
                            <button onClick={() => removeMember(m.id)} className="text-red-500 hover:text-red-700 p-1">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <div className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] p-6 sticky top-24">
                <h3 className="font-bold text-[var(--pp-ink)] mb-4">Invitar Miembro</h3>
                {error && <p className="text-xs text-red-500 mb-3">{error}</p>}
                <form onSubmit={handleInvite} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">Email del usuario</label>
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={e => setInviteEmail(e.target.value)}
                      placeholder="usuario@ejemplo.com"
                      className="w-full rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[var(--pp-muted)] uppercase mb-1">Rol</label>
                    <select
                      value={inviteRole}
                      onChange={e => setInviteRole(e.target.value)}
                      className="w-full rounded-lg border border-[var(--pp-border)] bg-[var(--pp-surface-soft)] px-3 py-2 text-sm text-[var(--pp-ink)] outline-none focus:border-[var(--pp-primary)]"
                    >
                      <option value="member">Miembro (No puede subir contenido)</option>
                      <option value="editor">Editor (Puede subir y editar proyectos)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={inviting}
                    className="w-full flex justify-center items-center gap-2 rounded-lg bg-[var(--pp-primary)] py-2 text-sm font-bold text-white transition hover:bg-[var(--pp-primary-strong)] disabled:opacity-70"
                  >
                    {inviting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enviar Invitación"}
                  </button>
                  <p className="text-xs text-[var(--pp-muted)] text-center mt-2">
                    El usuario debe estar registrado en la plataforma antes de ser invitado.
                  </p>
                </form>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
