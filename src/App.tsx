/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import AuthPage from './components/AuthPage';
import HomePage from './components/HomePage';
import { User } from './types';

type ThemeMode = 'dark' | 'light';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [escalatedDoubt, setEscalatedDoubt] = useState<{ title: string; body: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const storedTheme = localStorage.getItem('askpro_theme');
    return storedTheme === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    localStorage.setItem('askpro_theme', theme);
  }, [theme]);

  // Load session from localStorage on startup
  useEffect(() => {
    const storedToken = localStorage.getItem('askpro_token');
    const storedUser = localStorage.getItem('askpro_user');

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.error('Failed to parse stored user', err);
        localStorage.removeItem('askpro_token');
        localStorage.removeItem('askpro_user');
      }
    }
    setLoading(false);
  }, []);

  const handleAuthSuccess = (newToken: string, newUser: User) => {
    localStorage.setItem('askpro_token', newToken);
    localStorage.setItem('askpro_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const handleSignOut = () => {
    localStorage.removeItem('askpro_token');
    localStorage.removeItem('askpro_user');
    setToken(null);
    setUser(null);
    setEscalatedDoubt(null);
  };

  const toggleTheme = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-6 gap-3 transition-colors ${theme === 'light' ? 'bg-slate-50 text-slate-700' : 'bg-[#0B0F1A] text-slate-300'}`}>
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm font-bold font-mono">Launching AskPro...</span>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans antialiased transition-colors ${theme === 'light' ? 'bg-slate-50 text-slate-900' : 'bg-[#0B0F1A] text-slate-200'}`}>
      {token && user ? (
        <HomePage
          user={user}
          token={token}
          onSignOut={handleSignOut}
          escalatedDoubt={escalatedDoubt}
          onClearEscalation={() => setEscalatedDoubt(null)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      ) : (
        <AuthPage onAuthSuccess={handleAuthSuccess} theme={theme} onToggleTheme={toggleTheme} />
      )}

      {/* Invisible global bridge to receive chatbot escalations */}
      {token && user && (
        <div className="hidden">
          <button
            id="global-escalator-bridge"
            onClick={() => {
              // Can be accessed globally if needed, but our React state passing is fully sufficient
            }}
          />
        </div>
      )}
    </div>
  );
}

