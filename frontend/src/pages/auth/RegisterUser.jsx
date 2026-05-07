import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, UserPlus } from "lucide-react";
import { useUserAuth } from "../../hooks/useUserAuth";

export default function RegisterUser() {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorDesc, setErrorDesc] = useState("");

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useUserAuth();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorDesc("");
    try {
      await register(email, password, displayName);
      const next = searchParams.get("next");
      navigate(next || "/");
    } catch (err) {
      setErrorDesc(err.message || "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#fcfbf8] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
            <UserPlus className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Crear cuenta</h1>
          <p className="mt-2 text-slate-500">Regístrate para comentar y guardar favoritos</p>
        </div>

        {errorDesc ? <p className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errorDesc}</p> : null}

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Nombre de usuario <span className="text-slate-400">(opcional)</span>
            </span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="¿Cómo te llamamos?"
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Contraseña</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
            <span className="mt-1 block text-xs text-slate-400">Mínimo 6 caracteres</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="mt-3 flex w-full items-center justify-center rounded-lg bg-indigo-600 py-2.5 font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Crear cuenta"}
          </button>
        </form>

        <div className="mt-4 text-center text-sm text-slate-600">
          ¿Ya tienes cuenta? <Link to="/login" className="font-semibold text-indigo-700">Iniciar sesión</Link>
        </div>
      </div>
    </div>
  );
}
