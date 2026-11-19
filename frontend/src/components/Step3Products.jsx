import React from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Loader2, 
  Package, 
  AlertCircle 
} from 'lucide-react';

export default function Step3Products({
  products = [],
  totalEstimatedCost = 0,
  onApprove,
  onCancel,
  loadingAction
}) {
  const inStockCount = products.filter((p) => p.selected_product).length;
  const outOfStockCount = products.length - inStockCount;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Top Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors duration-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 font-bold text-xs flex items-center justify-center">
              2
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Checkpoint 2: Review Instamart Matches
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/60">
              {inStockCount} matched in-stock
            </span>
            {outOfStockCount > 0 && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/60">
                {outOfStockCount} unavailable
              </span>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-6">
          We queried your nearest Instamart dark store and matched the best pack sizes and brands for each ingredient:
        </p>

        {/* Product Grid / Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-6">
          {products.map((item, idx) => {
            const prod = item.selected_product;
            return (
              <div
                key={idx}
                className={`
                  p-4 rounded-2xl border transition-all duration-200 flex flex-col justify-between
                  ${prod
                    ? 'bg-white dark:bg-slate-800/60 border-slate-200/90 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-500/50 hover:shadow-xs'
                    : 'bg-slate-50/70 dark:bg-slate-800/20 border-slate-200/60 dark:border-slate-800 opacity-80'
                  }
                `}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Target: <span className="text-slate-800 dark:text-slate-200 font-bold capitalize">{item.ingredient}</span>
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium shrink-0">
                      Need: {item.required_quantity}
                    </span>
                  </div>

                  {prod ? (
                    <>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug mb-1">
                        {prod.product_name}
                      </h4>
                      {prod.brand && (
                        <p className="text-xs text-orange-600 dark:text-orange-400 font-semibold mb-2">
                          {prod.brand}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="py-2 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>Out of stock at this location</span>
                    </div>
                  )}
                </div>

                {prod && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
                      <Package className="w-3.5 h-3.5" />
                      <span>{prod.quantity}</span>
                    </div>
                    <div className="flex items-center text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">
                      <span>₹{prod.price || 0}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Total Estimated Cost Banner */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm border border-transparent dark:border-slate-700">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
              Estimated Instamart Total
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-white font-mono mt-0.5">
              ₹{Number(totalEstimatedCost || 0).toFixed(2)}
            </p>
          </div>
          <p className="text-xs text-slate-400 max-w-xs text-center sm:text-right">
            Items will be pushed into your Swiggy cart where exact delivery charges & handling fees will be calculated.
          </p>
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
            Cancel
          </button>

          <button
            type="button"
            onClick={onApprove}
            disabled={inStockCount === 0 || Boolean(loadingAction)}
            className="w-full sm:w-auto px-7 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white gradient-swiggy hover:brightness-105 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition shadow-md shadow-orange-500/25"
          >
            {loadingAction === 'updating_cart' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Adding Items to Live Swiggy Cart...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Add Items to Swiggy Cart</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
