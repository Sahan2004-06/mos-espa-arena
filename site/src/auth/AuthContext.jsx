// auth/AuthContext.jsx: who is logged in, shared with the whole app.
//
// 1. On load, getSession() restores a saved session, so a refresh keeps you logged in.
// 2. onAuthStateChange() keeps React in sync with every log in, log out and token refresh.
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const value = {
    session,
    user: session?.user ?? null,
    checking,
    signUp: (email, password) => supabase.auth.signUp({ email, password }),
    logIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    logOut: () => supabase.auth.signOut(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
