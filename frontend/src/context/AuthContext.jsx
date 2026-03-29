/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";
import { getMe } from "../api/auth";
import { clearSession, getStoredSession, storeSession } from "../utils/session";
import { normalizeRole } from "../utils/roles";

const AuthContext = createContext(null);

function normalizeUser(userPayload = {}) {
  if (!userPayload) return null;
  return {
    id: userPayload.id ?? null,
    name: userPayload.name ?? userPayload.username ?? "",
    email: userPayload.email ?? "",
    role: normalizeRole(userPayload.role ?? userPayload),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const session = getStoredSession();
    return session.user || null;
  });
  const [token, setToken] = useState(() => {
    const session = getStoredSession();
    if (session.token) {
      api.defaults.headers.common.Authorization = `Bearer ${session.token}`;
    }
    return session.token || null;
  });
  const [loading, setLoading] = useState(() => Boolean(getStoredSession().token));

  useEffect(() => {
    let cancelled = false;
    const session = getStoredSession();
    if (!session.token) {
      setLoading(false);
      return undefined;
    }

    async function hydrateUser() {
      api.defaults.headers.common.Authorization = `Bearer ${session.token}`;
      try {
        const { data } = await getMe();
        if (cancelled) return;
        const normalized = normalizeUser(data);
        setUser(normalized);
        storeSession({ token: session.token, user: normalized });
      } catch {
        if (!cancelled) {
          setToken(null);
          setUser(null);
          delete api.defaults.headers.common.Authorization;
          clearSession();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    hydrateUser();
    return () => {
      cancelled = true;
    };
  }, []);

  function setAuthSession(nextToken, nextUser) {
    const safeUser = normalizeUser(nextUser);
    setToken(nextToken);
    setUser(safeUser);
    api.defaults.headers.common.Authorization = `Bearer ${nextToken}`;
    storeSession({ token: nextToken, user: safeUser });
  }

  function login(authPayload) {
    const nextToken = authPayload?.token || authPayload?.access;
    const nextUser = authPayload?.user ?? null;
    if (!nextToken) {
      throw new Error("Invalid authentication response.");
    }
    setAuthSession(nextToken, nextUser);
  }

  function register(authPayload) {
    const nextToken = authPayload?.token;
    const nextUser = authPayload?.user;
    if (!nextToken || !nextUser) return;
    setAuthSession(nextToken, nextUser);
  }

  function logout() {
    setToken(null);
    setUser(null);
    delete api.defaults.headers.common.Authorization;
    clearSession();
  }

  function updateUser(nextUserData) {
    if (!nextUserData) return;
    const merged = normalizeUser({ ...user, ...nextUserData });
    setUser(merged);
    if (token) {
      storeSession({ token, user: merged });
    }
  }

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token),
    login,
    register,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}

