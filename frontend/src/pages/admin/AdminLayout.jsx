import { Navigate, Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { BookOpen, LogOut, LayoutDashboard, Users, BarChart3, Settings, UserCircle, AlertCircle } from "lucide-react";
import clsx from "clsx";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/series", label: "Biblioteca", icon: BookOpen },
  { to: "/admin/scans/moderation", label: "Moderar Scans", icon: AlertCircle },
  { to: "/admin/users", label: "Usuarios", icon: Users },
  { to: "/admin/account", label: "Cuenta", icon: UserCircle },
  { to: "/admin/analytics", label: "Analíticas", icon: BarChart3 },
  { to: "#", label: "Ajustes", icon: Settings, disabled: true },
];

export default function AdminLayout() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fcfbf8]">
        <span className="text-slate-500">Cargando panel...</span>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-[#fcfbf8] pb-20 text-slate-900 md:pb-0">
      <aside className="pp-frost hidden w-72 flex-col border-r border-white/40 px-6 py-6 md:flex">
        <div className="mb-10 px-2">
          <h1 className="text-3xl font-black tracking-tight text-indigo-700">Pocket Portal</h1>
          <p className="mt-1 text-sm text-slate-500">Panel de Control</p>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to);

            if (item.disabled) {
              return (
                <div key={item.label} className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400/80">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </div>
              );
            }

            return (
              <Link
                key={item.to}
                to={item.to}
                className={clsx(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition",
                  active ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:bg-white/70"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={logout}
          className="mt-auto flex items-center justify-center gap-2 rounded-full bg-indigo-700 py-3 text-sm font-semibold text-white"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesion
        </button>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-white/30 bg-white/65 px-6 backdrop-blur-2xl md:px-10">
          <input
            type="text"
            placeholder="Buscar en la biblioteca"
            className="w-full max-w-md rounded-full border border-white/40 bg-white/85 px-5 py-2 text-sm outline-none"
          />
          <div className="ml-5 hidden items-center gap-4 md:flex">
            <Link to="/" className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
              Ver sitio
            </Link>
            <span className="text-sm text-slate-500">{user.email}</span>
            <span className="rounded-full bg-indigo-700 px-3 py-1 text-xs font-semibold uppercase text-white">{user.role}</span>
          </div>
        </header>

        <section className="flex-1 overflow-auto p-6 md:p-10">
          <Outlet />
        </section>
      </main>

      <nav className="pp-glass fixed inset-x-4 bottom-4 z-50 flex h-16 items-center justify-around rounded-full md:hidden">
        <Link to="/admin" className={clsx("text-sm font-medium", location.pathname === "/admin" ? "text-indigo-700" : "text-slate-600")}>Inicio</Link>
        <Link to="/admin/series" className={clsx("text-sm font-medium", location.pathname.startsWith("/admin/series") ? "text-indigo-700" : "text-slate-600")}>Biblioteca</Link>
        <Link to="/admin/users" className={clsx("text-sm font-medium", location.pathname.startsWith("/admin/users") ? "text-indigo-700" : "text-slate-600")}>Usuarios</Link>
        <Link to="/admin/account" className={clsx("text-sm font-medium", location.pathname.startsWith("/admin/account") ? "text-indigo-700" : "text-slate-600")}>Cuenta</Link>
      </nav>
    </div>
  );
}
