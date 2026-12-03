import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, isStaticMode } from '../api/client';
import { STATIC_PERSONAS } from '../api/staticDemoEngine';

const PERSONAS = [
  { id: 1, email: 'learner@mospi.gov.in', pass: 'Learner@123', full_name: 'Piyush Yadav', role: 'Learner' },
  { id: 5, email: 'trainer@nssta.gov.in', pass: 'Trainer@123', full_name: 'Ankit Singh', role: 'Trainer' },
  { id: 6, email: 'admin@mospi.gov.in', pass: 'Admin@123', full_name: 'Sudarshan Sharma', role: 'Administrator' },
];

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('skillai_active_persona');
    return saved ? JSON.parse(saved) : PERSONAS[0];
  });
  const [loading, setLoading] = useState(true);
  const [staticDemo, setStaticDemo] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('skillai_theme') === 'dark');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('skillai_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('skillai_theme', 'light');
    }
  }, [darkMode]);

  const authenticatePersona = async (persona) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: persona.email, password: persona.pass }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = await res.json();
        localStorage.setItem('skillai_token', data.access_token);
        localStorage.setItem('skillai_active_persona', JSON.stringify(data.user));
        setUser(data.user);
        setStaticDemo(false);
        return data.user;
      }
    } catch {
      // Backend not available (e.g. static Netlify host) -> use local browser engine
    }

    const fallbackUser = STATIC_PERSONAS.find((p) => p.email === persona.email) || PERSONAS[0];
    localStorage.removeItem('skillai_token');
    localStorage.setItem('skillai_active_persona', JSON.stringify(fallbackUser));
    setUser(fallbackUser);
    setStaticDemo(true);
    // Warm up static mode probe
    await api.getRoles().catch(() => {});
    setStaticDemo(isStaticMode() || true);
    return fallbackUser;
  };

  useEffect(() => {
    const initialPersona = PERSONAS.find((p) => p.email === user?.email) || PERSONAS[0];
    authenticatePersona(initialPersona).finally(() => setLoading(false));
  }, []);

  const switchPersona = async (email) => {
    const target = PERSONAS.find((p) => p.email === email) || PERSONAS[0];
    return authenticatePersona(target);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        personas: PERSONAS,
        switchPersona,
        staticDemo,
        darkMode,
        setDarkMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
