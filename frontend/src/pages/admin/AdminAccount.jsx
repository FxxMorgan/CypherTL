import { useAuth } from "../../hooks/useAuth";

export default function AdminAccount() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="text-slate-600">Cargando cuenta...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">Cuenta de Usuario</h1>
        <p className="mt-2 text-slate-600">Perfil de sesion activa conectado a /v1/auth/admin/me.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold text-slate-900">Datos de la cuenta</h2>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs uppercase tracking-[0.14em] text-slate-500">ID</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{user?.id ?? "-"}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs uppercase tracking-[0.14em] text-slate-500">Rol</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{user?.role ?? "-"}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
            <dt className="text-xs uppercase tracking-[0.14em] text-slate-500">Email</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{user?.email ?? "-"}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 text-sm text-indigo-900">
        Esta vista usa datos reales de autenticacion admin. Si el token expira o no es valido, el panel te redirige al login.
      </section>
    </div>
  );
}