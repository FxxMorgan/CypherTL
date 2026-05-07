import { createContext, useContext, useState, useEffect } from "react";
import useSWR from "swr";
import { api } from "../utils/api";

const UserAuthContext = createContext();

export function UserAuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("cypher_user_token"));

  const { data, error, isLoading, mutate } = useSWR(
    token ? "/auth/me" : null,
    (url) => api.get(url).then((res) => res.user),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  useEffect(() => {
    // Escuchar cambios provenientes del mismo window o de otras pestañas (desde Admin Dashboard)
    const checkToken = () => {
      const currentToken = localStorage.getItem("cypher_user_token");
      if (currentToken && currentToken !== token) {
        setToken(currentToken);
        mutate();
      } else if (!currentToken && token) {
        setToken(null);
        mutate(null, false);
      }
    };
    
    // Polling rápido para mantener ambos Providers sincronizados instantáneamente
    const interval = setInterval(checkToken, 1000);
    // Listen a eventos "storage" de otras pestañas
    window.addEventListener("storage", checkToken);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", checkToken);
    };
  }, [token, mutate]);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    if (res?.token) {
      localStorage.setItem("cypher_user_token", res.token);
      setToken(res.token);
      window.dispatchEvent(new StorageEvent("storage", { key: "cypher_user_token", newValue: res.token }));
      await mutate(res.user, false);
    }
    return res;
  };

  const register = async (email, password, displayName) => {
    const res = await api.post("/auth/register", {
      email,
      password,
      display_name: displayName,
    });

    if (res?.token) {
      localStorage.setItem("cypher_user_token", res.token);
      setToken(res.token);
      window.dispatchEvent(new StorageEvent("storage", { key: "cypher_user_token", newValue: res.token }));
      await mutate(res.user, false);
    }
    return res;
  };

  const logout = () => {
    localStorage.removeItem("cypher_user_token");
    setToken(null);
    window.dispatchEvent(new StorageEvent("storage", { key: "cypher_user_token", newValue: null }));
    mutate(null, false);
  };

  return (
    <UserAuthContext.Provider
      value={{
        user: data || null,
        isLoading,
        error,
        isAuthenticated: !!data,
        login,
        register,
        logout,
      }}
    >
      {children}
    </UserAuthContext.Provider>
  );
}

export function useUserAuth() {
  return useContext(UserAuthContext);
}
