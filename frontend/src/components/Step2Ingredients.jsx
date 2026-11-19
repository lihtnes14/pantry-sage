import React, { useState } from 'react';
import { 
  CheckCircle2, 
  RefreshCw, 
  ArrowRight, 
  XCircle, 
  BrainCircuit, 
  PackageOpen, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  AlertTriangle 
} from 'lucide-react';

export default function Step2Ingredients({
  shoppingList = [],
  reasonResult,
  extractResult,
  clarificationQuestion,
  onApplyFeedback,
  onApprove,
  onCancel,
  loadingAction
}) {
  const [feedback, setFeedback] = useState('');
  const [showReasoning, setShowReasoning] = useState(false);
  const [showPantry, setShowPantry] = useState(false);

  const handleApply = (e) => {
    e.preventDefault();
    if (!feedback.trim() || loadingAction) return;
    onApplyFeedback(feedback.trim());
    setFeedback('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors duration-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 font-bold text-xs flex items-center justify-center">
              1
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Checkpoint 1: Review Shopping List
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            {shoppingList.length} items required
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Our AI scaled the dish recipe and deducted your home pantry stock. Review what needs to be ordered:
        </p>

        {/* Clarification Alert if model needs more info */}
        {clarificationQuestion && (
          <div className="mt-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3 text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold mb-0.5">💬 AI Needs Clarification:</p>
              <p className="leading-relaxed">{clarificationQuestion}</p>
            </div>
          </div>
        )}

        {/* Shopping List Table */}
        <div className="mt-5 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Ingredient</th>
                <th className="py-3 px-4 text-right">Quantity Required</th>
                <th className="py-3 px-4">Unit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {shoppingList.length > 0 ? (
                shoppingList.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 text-center font-mono text-slate-400 dark:text-slate-500 font-medium">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200 capitalize">
                      {item.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-slate-700 dark:text-slate-300">
                      {item.quantity}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-medium">
                      {item.unit}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400 dark:text-slate-500">
                    No items in shopping list. You have all ingredients or dish query was empty.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Expanders for Reasoning & Extracted Pantry Context */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
            <button
              onClick={() => setShowReasoning(!showReasoning)}
              className="w-full p-3 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold transition"
            >
              <span className="flex items-center gap-1.5">
                <BrainCircuit className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                Recipe Reasoning Output
              </span>
              {showReasoning ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showReasoning && (
              <div className="p-3 bg-white dark:bg-slate-850 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 max-h-48 overflow-y-auto leading-relaxed whitespace-pre-wrap font-mono text-[11px]">
                {reasonResult || 'No reasoning trace available.'}
              </div>
            )}
          </div>

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
            <button
              onClick={() => setShowPantry(!showPantry)}
              className="w-full p-3 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold transition"
            >
              <span className="flex items-center gap-1.5">
                <PackageOpen className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                Extracted Pantry Inventory
              </span>
              {showPantry ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showPantry && (
              <div className="p-3 bg-white dark:bg-slate-850 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 max-h-48 overflow-y-auto leading-relaxed whitespace-pre-wrap font-mono text-[11px]">
                {extractResult || 'No pantry items extracted.'}
              </div>
            )}
          </div>
        </div>

        {/* Natural Language Adjustment Section */}
        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2">
            Need to make adjustments?
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Use plain English to add, delete, or change quantities (e.g. <i>"add 500ml Aavin milk, remove tomatoes, set basmati rice to 1kg"</i>).
          </p>

          <form onSubmit={handleApply} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. 'Add 500ml milk, remove tomatoes, add butter'..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/15 outline-none text-xs sm:text-sm bg-slate-50/50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={!feedback.trim() || loadingAction}
              className="px-5 py-2.5 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition shrink-0 shadow-2xs"
            >
              {loadingAction === 'updating_feedback' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Apply Changes</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Action Controls */}
        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={Boolean(loadingAction)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center gap-1.5"
          >
            <XCircle className="w-4 h-4" />
            Cancel & Start Over
          </button>

          <button
            type="button"
            onClick={onApprove}
            disabled={shoppingList.length === 0 || Boolean(loadingAction)}
            className="w-full sm:w-auto px-7 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white gradient-swiggy hover:brightness-105 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition shadow-md shadow-orange-500/25"
          >
            {loadingAction === 'searching_instamart' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Searching Real-Time Instamart Inventory (20-30s)...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve & Search Instamart</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
