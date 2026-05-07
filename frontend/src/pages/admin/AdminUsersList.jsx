import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";

const fetcher = (url) => api.get(url);

export default function AdminUsersList() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  const { data, error, isLoading, mutate } = useSWR(
    `/admin/users?page=${page}&limit=20&search=${encodeURIComponent(search)}`,
    fetcher
  );

  const users = data?.data || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  const removeUser = async (user) => {
    const ok = window.confirm(`Eliminar usuario ${user.email}? Esta acción no se puede deshacer.`);
    if (!ok) return;

    try {
      await api.delete(`/admin/users/${user.id}`);
      mutate();
    } catch (err) {
      window.alert(err.message || "No se pudo eliminar el usuario");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">Usuarios Admin</h1>
          <p className="mt-2 text-slate-600">Gestiona accesos al panel de administración.</p>
        </div>
        <button
          onClick={() => navigate("/admin/users/new")}
          className="rounded-full bg-indigo-700 px-5 py-2 text-sm font-semibold text-white"
        >
          + Nuevo usuario
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex gap-3">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por email"
            className="w-full max-w-sm rounded-full border border-slate-300 px-4 py-2 text-sm outline-none"
          />
        </div>

        {isLoading ? (
          <p className="rounded-xl bg-slate-50 p-4 text-slate-600">Cargando usuarios...</p>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-4 text-red-700">{error.message || "No se pudieron cargar usuarios"}</p>
        ) : users.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-slate-600">No hay usuarios para este filtro.</p>
        ) : (
          <div className="space-y-2">
            {users.map((u) => (
              <article key={u.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-4">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-lg font-semibold text-slate-900">{u.email}</h3>
                  <p className="text-sm text-slate-500">Creado: {new Date(u.created_at).toLocaleDateString("es-CL")}</p>
                </div>
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase text-indigo-700">{u.role}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${u.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                  {u.is_active ? "Activo" : "Inactivo"}
                </span>
                <button
                  onClick={() => navigate(`/admin/users/${u.id}/edit`)}
                  className="rounded-full border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700"
                >
                  Editar
                </button>
                <button
                  onClick={() => removeUser(u)}
                  className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700"
                >
                  Eliminar
                </button>
              </article>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm text-slate-600">Página {page} de {pagination.totalPages || 1}</span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPages || 1))}
            disabled={page >= (pagination.totalPages || 1)}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </section>
    </div>
  );
}
