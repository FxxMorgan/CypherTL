import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogIn, LogOut, Heart, Home, Library, User, Settings, Shield, Moon, Sun, Monitor, Users, Pencil, Menu, X } from "lucide-react";
import { useUserAuth } from "../hooks/useUserAuth";
import { useTheme } from "../hooks/useTheme";
import { getBrand } from "../utils/branding";

export default function Navbar({ type = "novela" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout } = useUserAuth();
  const { theme, changeTheme } = useTheme();
  const brand = getBrand(type);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Mobile nav active state helper
  const isActive = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };
  const mobileIconClass = (path) =>
    `flex flex-col items-center gap-1 p-2 transition ${isActive(path) ? "text-[var(--pp-primary)]" : "text-[var(--pp-muted)] hover:text-[var(--pp-primary)]"}`;

  return (
    <>
    {/* Global Header para Escritorio */}
    <header className="fixed inset-x-3 md:inset-x-6 top-4 z-50 hidden h-14 md:h-16 items-center justify-between rounded-full border border-[var(--pp-border)] px-6 backdrop-blur-2xl md:flex shadow-[0_8px_30px_rgba(0,0,0,0.06)]" style={{ background: "color-mix(in srgb, var(--pp-surface) 72%, transparent)" }}>
      <Link to="/" className="text-base font-bold tracking-widest uppercase text-[var(--pp-primary)] drop-shadow-sm flex items-center gap-2">
        <div className="w-8 h-8 bg-[var(--pp-primary)] text-white rounded-full flex items-center justify-center font-black text-lg">C</div>
        {brand}
      </Link>
      
      <nav className="flex items-center gap-1 text-sm font-medium text-[var(--pp-muted)]">
        <Link to="/" className="rounded-full px-4 py-2 hover:bg-[var(--pp-primary-fog)] transition text-[var(--pp-primary)]">Inicio</Link>
        <Link to="/catalog" className="flex items-center gap-1.5 rounded-full px-4 py-2 hover:bg-[var(--pp-primary-fog)] transition">
          <Library className="w-4 h-4" /> Directorio
        </Link>
        
        {isAuthenticated ? (
          <div className="flex items-center gap-2 pl-2 ml-2">
            <Link to="/scan/dashboard" className="flex items-center justify-center gap-2 rounded-full px-4 py-2 hover:bg-[var(--pp-primary-fog)] transition text-[var(--pp-muted)] font-semibold" title="Scans">
              <Users className="h-4 w-4" /> Scans
            </Link>
            <Link to="/favoritos" className="flex items-center justify-center gap-2 rounded-full px-4 py-2 hover:bg-[var(--pp-primary-fog)] transition text-[var(--pp-muted)] font-semibold" title="Favoritos">
              <Heart className="h-4 w-4" /> Guardados
            </Link>
            
            {/* User Profile Dropdown Pill */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] p-1 hover:bg-[var(--pp-surface-soft)] transition shadow-sm pr-4 focus:ring-2 focus:ring-[var(--pp-primary)] focus:outline-none"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--pp-primary-fog)] text-sm font-bold text-[var(--pp-primary)]">
                  {user?.display_name ? user.display_name[0].toUpperCase() : "U"}
                </div>
                <span className="max-w-[100px] truncate text-sm font-bold text-[var(--pp-ink)]">
                  {user?.display_name || user?.email}
                </span>
              </button>

              {/* Dropdown Menu */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-3 w-56 origin-top-right rounded-2xl p-2 shadow-xl ring-1 ring-[var(--pp-border)] backdrop-blur-xl" style={{ background: "color-mix(in srgb, var(--pp-surface) 92%, transparent)" }}>
                  <div className="mb-2 px-3 py-2 border-b border-[var(--pp-border)]">
                    <p className="text-xs font-semibold text-[var(--pp-muted)]">Logeado como</p>
                    <p className="text-sm font-bold text-[var(--pp-ink)] truncate flex items-center gap-1">
                      {user?.email} {user?.role === 'admin' && <Shield className="w-3 h-3 text-emerald-500" />}
                    </p>
                  </div>
                  
                  <Link 
                    to={`/profile/${user.id}`} 
                    onClick={() => setDropdownOpen(false)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--pp-muted)] hover:bg-[var(--pp-primary-fog)] hover:text-[var(--pp-primary)] transition"
                  >
                    <User className="h-4 w-4" /> Mi Perfil Público
                  </Link>
                  <Link 
                    to="/settings/profile" 
                    onClick={() => setDropdownOpen(false)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--pp-muted)] hover:bg-[var(--pp-primary-fog)] hover:text-[var(--pp-primary)] transition"
                  >
                    <Settings className="h-4 w-4" /> Configuración
                  </Link>
                  <Link
                    to="/scan/dashboard"
                    onClick={() => setDropdownOpen(false)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--pp-muted)] hover:bg-[var(--pp-primary-fog)] hover:text-[var(--pp-primary)] transition"
                  >
                    <Users className="h-4 w-4" /> Mi Scan
                  </Link>
                  
                  <div className="my-1 border-t border-[var(--pp-border)]"></div>

                  <div className="px-3 py-2">
                    <p className="text-xs font-semibold text-[var(--pp-muted)] mb-2">Apariencia</p>
                    <div className="flex items-center gap-1 bg-[var(--pp-surface-soft)] p-1 rounded-lg">
                      <button 
                        onClick={() => changeTheme('light')}
                        className={`flex-1 flex justify-center py-1.5 rounded-md transition ${theme === 'light' ? 'bg-[var(--pp-surface)] shadow-sm text-[var(--pp-primary)]' : 'text-[var(--pp-muted)] hover:text-[var(--pp-ink)]'}`}
                      >
                        <Sun className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => changeTheme('system')}
                        className={`flex-1 flex justify-center py-1.5 rounded-md transition ${theme === 'system' ? 'bg-[var(--pp-surface)] shadow-sm text-[var(--pp-primary)]' : 'text-[var(--pp-muted)] hover:text-[var(--pp-ink)]'}`}
                      >
                        <Monitor className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => changeTheme('dark')}
                        className={`flex-1 flex justify-center py-1.5 rounded-md transition ${theme === 'dark' ? 'bg-[var(--pp-surface)] shadow-sm text-[var(--pp-primary)]' : 'text-[var(--pp-muted)] hover:text-[var(--pp-ink)]'}`}
                      >
                        <Moon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {user?.role && user.role !== 'user' && (
                    <Link
                      to="/admin"
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold text-[var(--pp-primary)] hover:bg-[var(--pp-primary-fog)] transition"
                    >
                      <Shield className="h-4 w-4" /> Acceder al panel Admin
                    </Link>
                  )}
                  
                  <div className="my-1 border-t border-[var(--pp-border)]"></div>

                  <button 
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold text-rose-500 hover:bg-rose-500/10 transition"
                  >
                    <LogOut className="h-4 w-4" /> Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 border-l border-[var(--pp-border)] pl-4 ml-2">
            <Link to="/login" className="rounded-full px-5 py-2 hover:bg-[var(--pp-primary-fog)] font-semibold transition text-[var(--pp-ink)]">Entrar</Link>
            <Link to="/register" className="flex items-center gap-2 rounded-full bg-[var(--pp-primary)] px-6 py-2 text-white font-bold hover:bg-[var(--pp-primary-strong)] transition shadow-[0_4px_14px_var(--pp-primary-fog)]">
              <LogIn className="h-4 w-4" /> Unirse
            </Link>
            <button 
              onClick={() => changeTheme(theme === 'dark' ? 'light' : 'dark')}
              className="ml-2 rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] p-2 text-[var(--pp-muted)] hover:bg-[var(--pp-surface-soft)] transition shadow-sm"
              title="Alternar tema"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        )}
      </nav>
    </header>

    {/* Mobile quick menu (hamburger) */}
    <div className="fixed right-5 top-5 z-[60] md:hidden">
      <button
        onClick={() => setMobileMenuOpen((v) => !v)}
        className="rounded-full border border-[var(--pp-border)] bg-[var(--pp-surface)] p-3 text-[var(--pp-ink)] shadow-[0_12px_35px_rgba(0,0,0,0.08)] backdrop-blur-xl"
        aria-label="Abrir menú"
      >
        {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
    </div>
    {mobileMenuOpen && (
      <div
        className="fixed inset-0 z-[55] md:hidden"
        onClick={() => setMobileMenuOpen(false)}
        role="presentation"
      >
        <div
          className="absolute right-4 top-20 w-[min(92vw,360px)] rounded-3xl border border-[var(--pp-border)] p-4 shadow-2xl backdrop-blur-2xl"
          style={{ background: "color-mix(in srgb, var(--pp-surface) 92%, transparent)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--pp-muted)]">Apariencia</p>
          <div className="mt-3 flex items-center gap-1 bg-[var(--pp-surface-soft)] p-1 rounded-xl">
            <button
              onClick={() => changeTheme("light")}
              className={`flex-1 flex justify-center py-2 rounded-lg transition ${theme === "light" ? "bg-[var(--pp-surface)] shadow-sm text-[var(--pp-primary)]" : "text-[var(--pp-muted)] hover:text-[var(--pp-ink)]"}`}
              aria-label="Tema claro"
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              onClick={() => changeTheme("system")}
              className={`flex-1 flex justify-center py-2 rounded-lg transition ${theme === "system" ? "bg-[var(--pp-surface)] shadow-sm text-[var(--pp-primary)]" : "text-[var(--pp-muted)] hover:text-[var(--pp-ink)]"}`}
              aria-label="Tema del sistema"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              onClick={() => changeTheme("dark")}
              className={`flex-1 flex justify-center py-2 rounded-lg transition ${theme === "dark" ? "bg-[var(--pp-surface)] shadow-sm text-[var(--pp-primary)]" : "text-[var(--pp-muted)] hover:text-[var(--pp-ink)]"}`}
              aria-label="Tema oscuro"
            >
              <Moon className="h-4 w-4" />
            </button>
          </div>

          {isAuthenticated ? (
            <div className="mt-4 space-y-2">
              <Link
                to={`/profile/${user.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-sm font-semibold text-[var(--pp-ink)]"
              >
                <User className="h-4 w-4" /> Mi perfil
              </Link>
              <Link
                to="/settings/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-sm font-semibold text-[var(--pp-ink)]"
              >
                <Settings className="h-4 w-4" /> Configuración
              </Link>
              <button
                onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                className="flex w-full items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600"
              >
                <LogOut className="h-4 w-4" /> Cerrar sesión
              </button>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-2xl border border-[var(--pp-border)] bg-[var(--pp-surface)] px-4 py-3 text-center text-sm font-semibold text-[var(--pp-ink)]"
              >
                Entrar
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-2xl bg-[var(--pp-primary)] px-4 py-3 text-center text-sm font-bold text-white"
              >
                Unirse
              </Link>
            </div>
          )}
        </div>
      </div>
    )}

    {/* Mobile Navigation Bar */}
    <nav className="fixed inset-x-4 bottom-5 z-50 flex h-16 items-center justify-around rounded-full md:hidden shadow-[0_10px_40px_rgba(33,23,96,0.15)] border border-[var(--pp-border)] backdrop-blur-2xl" style={{ background: "color-mix(in srgb, var(--pp-surface) 80%, transparent)" }}>
      <Link to="/" className={mobileIconClass("/")}>
        {isActive("/") ? (
          <div className="rounded-full bg-[var(--pp-primary-fog)] p-2 text-[var(--pp-primary)]"><Home className="h-5 w-5" /></div>
        ) : (
          <Home className="h-5 w-5" />
        )}
      </Link>
      <Link to="/catalog" className={mobileIconClass("/catalog")}>
        {isActive("/catalog") ? (
          <div className="rounded-full bg-[var(--pp-primary-fog)] p-2 text-[var(--pp-primary)]"><Library className="h-5 w-5" /></div>
        ) : (
          <Library className="h-5 w-5" />
        )}
      </Link>
      
      {isAuthenticated ? (
        <>
          <Link to="/scan/dashboard" className={mobileIconClass("/scan")} title="Scans">
            {isActive("/scan") ? (
              <div className="rounded-full bg-[var(--pp-primary-fog)] p-2 text-[var(--pp-primary)]"><Pencil className="h-5 w-5" /></div>
            ) : (
              <Pencil className="h-5 w-5" />
            )}
          </Link>
          <Link to="/favoritos" className={mobileIconClass("/favoritos")}>
            {isActive("/favoritos") ? (
              <div className="rounded-full bg-[var(--pp-primary-fog)] p-2 text-[var(--pp-primary)]"><Heart className="h-5 w-5" /></div>
            ) : (
              <Heart className="h-5 w-5" />
            )}
          </Link>
          <Link to={`/profile/${user.id}`} className={mobileIconClass("/profile")}>
            {isActive("/profile") ? (
              <div className="rounded-full bg-[var(--pp-primary-fog)] p-2 text-[var(--pp-primary)]"><User className="h-5 w-5" /></div>
            ) : (
              <User className="h-5 w-5" />
            )}
          </Link>
        </>
      ) : (
        <Link to="/login" className={mobileIconClass("/login")}>
          {isActive("/login") ? (
            <div className="rounded-full bg-[var(--pp-primary-fog)] p-2 text-[var(--pp-primary)]"><LogIn className="h-5 w-5" /></div>
          ) : (
            <LogIn className="h-5 w-5" />
          )}
        </Link>
      )}
    </nav>
    </>
  );
}
