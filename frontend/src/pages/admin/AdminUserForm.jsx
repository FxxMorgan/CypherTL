import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useSWR from "swr";
import { api } from "../../utils/api";

const fetcher = (url) => api.get(url);

export default function AdminUserForm() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const isEdit = Boolean(userId);

  const [loading, setLoading] = useState(false);
  const [errorDesc, setErrorDesc] = useState("");

  const { data: userResponse, isLoading: loadingUser } = useSWR(
    isEdit ? `/admin/users/${userId}` : null,
    fetcher
  );

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: "editor",
    is_active: true,
  });

  useEffect(() => {
    if (!isEdit || !userResponse?.data) return;
    const item = userResponse.data;
    setFormData({
      email: item.email || "",
      password: "",
      role: item.role || "editor",
      is_active: Number(item.is_active) === 1,
    });
  }, [isEdit, userResponse]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorDesc("");

    try {
      const payload = {
        email: formData.email,
        role: formData.role,
        is_active: formData.is_active,
      };

      if (formData.password) {
        payload.password = formData.password;
      }

      if (isEdit) {
        await api.put(`/admin/users/${userId}`, payload);
      } else {
        await api.post("/admin/users", payload);
      }

      navigate("/admin/users");
    } catch (err) {
      setErrorDesc(err.message || "No se pudo guardar el usuario");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900">{isEdit ? "Editar Usuario" : "Crear Usuario"}</h1>
          <p className="mt-2 text-slate-600">{isEdit ? "Actualiza acceso y permisos del usuario." : "Crea un nuevo acceso para el panel admin."}</p>
        </div>
        <button
          onClick={() => navigate("/admin/users")}
          className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700"
        >
          Volver
        </button>
      </div>

      {errorDesc ? <p className="rounded-xl bg-red-50 p-4 text-red-700">{errorDesc}</p> : null}
      {loadingUser ? <p className="rounded-xl bg-white p-4 text-slate-600">Cargando usuario...</p> : null}

      <form onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-700">Email</span>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-slate-700">{isEdit ? "Nueva contraseña (opcional)" : "Contraseña"}</span>
          <input
            type="password"
            required={!isEdit}
            minLength={6}
            value={formData.password}
            onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none"
            placeholder={isEdit ? "Dejar vacío para mantener actual" : "Mínimo 6 caracteres"}
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-slate-700">Rol</span>
            <select
              value={formData.role}
              onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none"
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
              <option value="superadmin">Superadmin</option>
            </select>
          </label>

          <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
            />
            Usuario activo
          </label>
        </div>

        <div className="flex justify-end">
          <button disabled={loading} className="rounded-full bg-indigo-700 px-7 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {loading ? "Guardando..." : isEdit ? "Actualizar Usuario" : "Crear Usuario"}
          </button>
        </div>
      </form>
    </div>
  );
}
