import React, { useState } from 'react';
import { Sparkles, Utensils, ArrowRight, ShieldCheck, ShoppingCart, Loader2, AlertCircle } from 'lucide-react';

const SAMPLE_PROMPT = "I want to make Chicken Biryani for 5 members. I have 200 grams of basmati rice. I have 400 grams chicken";

export default function Step1Input({
  swiggyConnected,
  selectedAddressId,
  onSubmit,
  loading
}) {
  const [query, setQuery] = useState('');

  const handleFillSample = () => {
    setQuery(SAMPLE_PROMPT);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim() || loading || !swiggyConnected) return;
    onSubmit(query.trim());
  };

  const isDisabled = !swiggyConnected || !query.trim() || loading;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      {/* Title & Quick Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden transition-colors duration-200">
        <div className="absolute top-0 right-0 w-64 h-64 bg-radial from-orange-100/60 dark:from-orange-950/20 to-transparent rounded-bl-full pointer-events-none -mr-16 -mt-16" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              What are we cooking today?
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Describe your dish, serving size, and what ingredients you already have at home.
            </p>
          </div>

          <button
            type="button"
            onClick={handleFillSample}
            className="self-start sm:self-auto px-3.5 py-2 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Fill Example Recipe
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          <div>
            <textarea
              rows={4}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. I want to make Chicken Biryani for 5 members. I have 200 grams of basmati rice and 400 grams chicken..."
              className="w-full p-4 rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-3 focus:ring-orange-500/15 outline-none transition text-sm sm:text-base leading-relaxed bg-slate-50/50 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-y"
            />
          </div>

          {/* Connection Alert if needed */}
          {!swiggyConnected && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Swiggy Not Connected:</span> Please connect your Swiggy account in the left sidebar to enable live Instamart store search and one-click cart checkout.
              </div>
            </div>
          )}

          {/* Address pill */}
          {selectedAddressId && (
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
              <span className="font-sans font-medium text-slate-700 dark:text-slate-300">Delivering to:</span>
              <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md text-slate-800 dark:text-slate-200 truncate max-w-md">
                {selectedAddressId}
              </span>
            </div>
          )}

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isDisabled}
              className={`
                w-full sm:w-auto px-8 py-3.5 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2.5 transition shadow-md
                ${isDisabled
                  ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 dark:text-slate-600 cursor-not-allowed shadow-none'
                  : 'gradient-swiggy hover:brightness-105 shadow-orange-500/25'
                }
              `}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>AI Agents Planning Recipe & Deducting Pantry...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Recipe & Generate Shopping List</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Feature Highlights Card */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs transition-colors duration-200">
          <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center mb-3">
            <Utensils className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-1">Recipe Reasoning</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Multi-agent LLMs compute precise ingredient quantities scaled to your guests.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs transition-colors duration-200">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-1">Pantry Deduction</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Automatically subtracts what you already have at home to avoid duplicate purchases.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs transition-colors duration-200">
          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-1">3x Human Guardrails</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Review shopping lists, inspect matched pack sizes, and confirm payment securely.
          </p>
        </div>
      </div>
    </div>
  );
}
