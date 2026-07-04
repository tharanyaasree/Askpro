import React, { useState } from 'react';
import { Bot, LogIn, UserPlus, ShieldAlert, CheckCircle2, Moon, Sun } from 'lucide-react';

interface AuthPageProps {
  onAuthSuccess: (token: string, user: { id: string; name: string; email: string; creditPoints: number }) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export default function AuthPage({ onAuthSuccess, theme, onToggleTheme }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isLight = theme === 'light';
  const cardClasses = isLight
    ? 'bg-white/90 border-slate-200 shadow-[0_20px_50px_rgba(15,23,42,0.08)]'
    : 'bg-slate-900/50 border-slate-800 shadow-xl';
  const inputClasses = isLight
    ? 'border-slate-200 bg-white text-slate-800 placeholder-slate-400 focus:border-indigo-500'
    : 'border-slate-700 bg-slate-800/40 text-slate-100 placeholder-slate-500 focus:border-indigo-500';
  const tabInactiveClasses = isLight
    ? 'border-transparent text-slate-500 hover:text-slate-700'
    : 'border-transparent text-slate-500 hover:text-slate-300';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';
  const subtlePanel = isLight ? 'bg-slate-100/80 text-slate-700' : 'bg-slate-800/70 text-slate-300';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (!isLogin) {
      if (!name) {
        setError('Please enter your name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const body = isLogin ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(isLogin ? 'Login successful!' : 'Registration successful! Logging you in...');
        setTimeout(() => {
          onAuthSuccess(data.token, data.user);
        }, 1000);
      } else {
        setError(data.error || 'Authentication failed.');
      }
    } catch (err) {
      console.error(err);
      setError('Network connection failed. Please check if server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans hero-glow transition-colors ${isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#0B0F1A] text-slate-200'}`}>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/40 mb-4">
          <Bot className="w-8 h-8" />
        </div>
        <h1 className={`text-3xl font-extrabold tracking-tight font-display ${isLight ? 'text-slate-900' : 'text-white'}`}>AskPro</h1>
        <p className={`mt-2 text-sm font-medium ${mutedText}`}>
          The ultimate peer-to-peer technical doubt solving platform
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className={`glass-panel border py-8 px-4 rounded-3xl sm:px-10 ${cardClasses}`}>
          <div className="mb-5 flex items-center justify-end">
            <button
              type="button"
              onClick={onToggleTheme}
              className={`rounded-full border p-2 transition-colors ${isLight ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200' : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'}`}
              aria-label="Toggle theme"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>

          <div className={`mb-5 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold ${mutedText}`}>
            <div className={`rounded-xl px-2 py-2 ${subtlePanel}`}>
              <div className={`text-sm font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>24/7</div>
              <div>Community</div>
            </div>
            <div className={`rounded-xl px-2 py-2 ${subtlePanel}`}>
              <div className="text-emerald-500 text-sm font-black">+5</div>
              <div>Rewards</div>
            </div>
            <div className={`rounded-xl px-2 py-2 ${subtlePanel}`}>
              <div className="text-indigo-500 text-sm font-black">Top</div>
              <div>Mentors</div>
            </div>
          </div>

          <div className={`flex border-b pb-4 mb-6 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <button
              id="tab-login"
              onClick={() => { setIsLogin(true); setError(null); }}
              className={`flex-1 pb-3 text-center text-sm font-bold border-b-2 transition-all cursor-pointer ${
                isLogin ? 'border-indigo-500 text-indigo-500' : `${tabInactiveClasses} border-transparent`
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                <LogIn className="w-4 h-4" />
                Sign In
              </span>
            </button>
            <button
              id="tab-register"
              onClick={() => { setIsLogin(false); setError(null); }}
              className={`flex-1 pb-3 text-center text-sm font-bold border-b-2 transition-all cursor-pointer ${
                !isLogin ? 'border-indigo-500 text-indigo-500' : `${tabInactiveClasses} border-transparent`
              }`}
            >
              <span className="flex items-center justify-center gap-1.5">
                <UserPlus className="w-4 h-4" />
                Register
              </span>
            </button>
          </div>

          {error && (
            <div id="auth-error" className={`mb-4 p-3.5 border text-xs rounded-xl flex items-center gap-2 ${isLight ? 'bg-red-50 border-red-200 text-red-700' : 'bg-red-950/40 border-red-900 text-red-200'}`}>
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {success && (
            <div id="auth-success" className={`mb-4 p-3.5 border text-xs rounded-xl flex items-center gap-2 ${isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-emerald-950/40 border-emerald-900 text-emerald-200'}`}>
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span className="font-medium">{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Full Name</label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${inputClasses}`}
                />
              </div>
            )}

            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Email Address</label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${inputClasses}`}
              />
            </div>

            <div>
              <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Password</label>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${inputClasses}`}
              />
            </div>

            {!isLogin && (
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${mutedText}`}>Confirm Password</label>
                <input
                  id="reg-confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-3.5 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 ${inputClasses}`}
                />
              </div>
            )}

            <button
              id="auth-submit"
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow transition-colors cursor-pointer disabled:opacity-50 mt-6"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isLogin ? (
                'Sign In'
              ) : (
                'Create Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
