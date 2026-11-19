import React, { useState } from 'react';
import { CookingPot, Sparkles, ShoppingBag, ShieldCheck, ArrowRight, Loader2, AlertCircle, Sun, Moon } from 'lucide-react';

export default function AuthPage({ onLogin, onRegister, theme, onToggleTheme }) {
  const [tab, setTab] = useState('login'); // 'login' or 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (tab === 'login') {
        await onLogin(email.trim(), password);
      } else {
        await onRegister(email.trim(), password, fullName.trim());
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-200">
      {/* Floating Theme Toggle in top-right */}
      <div className="absolute top-4 right-4 z-20">
        <button
          onClick={onToggleTheme}
          className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>
      </div>

      {/* Decorative Background Blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-radial from-orange-200/40 dark:from-orange-950/20 to-transparent rounded-bl-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-radial from-indigo-200/30 dark:from-indigo-950/20 to-transparent rounded-tr-full pointer-events-none" />

      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left Side: Brand & Value Prop */}
        <div className="space-y-6 text-center md:text-left">
          <div className="inline-flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl gradient-swiggy flex items-center justify-center text-white shadow-lg shadow-orange-500/25">
              <CookingPot className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Pantry Sage
              </h1>
              <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider">
                Autonomous Instamart Grocery Assistant
              </p>
            </div>
          </div>

          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed max-w-md mx-auto md:mx-0">
            Tell our multi-agent assistant what you want to cook and how many guests you are hosting. It calculates required quantities, deducts your pantry stock, matches real Instamart items, and places your order securely with Google Pay.
          </p>

          <div className="space-y-3 max-w-md mx-auto md:mx-0">
            <div className="flex items-center gap-3 p-3 bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs">
              <Sparkles className="w-5 h-5 text-orange-500 shrink-0" />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Multi-agent recipe reasoning & pantry deduction
              </span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs">
              <ShoppingBag className="w-5 h-5 text-emerald-500 shrink-0" />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Live Swiggy Instamart inventory matching with real prices
              </span>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-2xs">
              <ShieldCheck className="w-5 h-5 text-indigo-500 shrink-0" />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                3-stage Human-in-the-Loop review & Google Pay UPI redirect
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Auth Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl shadow-slate-200/50 dark:shadow-none transition-colors duration-200">
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl mb-6">
            <button
              onClick={() => { setTab('login'); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                tab === 'login'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab('register'); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                tab === 'register'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 rounded-xl flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Senthilvelaa Palani"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none text-xs sm:text-sm bg-slate-50/50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none text-xs sm:text-sm bg-slate-50/50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none text-xs sm:text-sm bg-slate-50/50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl text-xs sm:text-sm font-bold text-white gradient-swiggy hover:brightness-105 flex items-center justify-center gap-2 transition shadow-md shadow-orange-500/25 mt-2 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{tab === 'login' ? 'Sign In to Dashboard' : 'Register Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
