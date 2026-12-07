import React, { useState } from 'react';
import { 
  ShoppingBag, 
  MapPin, 
  History, 
  ExternalLink, 
  RefreshCw, 
  Key, 
  LogOut, 
  X, 
  CheckCircle2, 
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export default function Sidebar({
  isOpen,
  onClose,
  user,
  swiggyConnected,
  addresses,
  selectedAddressId,
  onSelectAddress,
  onSyncSwiggy,
  onDisconnectSwiggy,
  onSaveManualToken,
  sessions,
  onLoadSession,
  currentSessionId,
  loadingAction
}) {
  const [showManualToken, setShowManualToken] = useState(false);
  const [manualTokenInput, setManualTokenInput] = useState('');

  const handleSaveToken = (e) => {
    e.preventDefault();
    if (!manualTokenInput.trim()) return;
    onSaveManualToken(manualTokenInput.trim());
    setManualTokenInput('');
    setShowManualToken(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose} 
          className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed lg:static top-0 bottom-0 left-0 z-50
        w-80 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full
        transition-all duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Header (Mobile Close) */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 lg:hidden">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-orange-500" />
            <span className="font-bold text-slate-800 dark:text-slate-200">Control Panel</span>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Swiggy Account Box */}
          <section className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-orange-500" />
                Swiggy Instamart
              </h2>
              {swiggyConnected ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/60">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/60">
                  Unlinked
                </span>
              )}
            </div>

            {swiggyConnected ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Your personal Swiggy Instamart session is active and authenticated.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={onSyncSwiggy}
                    disabled={loadingAction}
                    className="flex-1 py-1.5 px-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 flex items-center justify-center gap-1.5 transition shadow-2xs"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingAction ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                  <button
                    onClick={onDisconnectSwiggy}
                    disabled={loadingAction}
                    className="py-1.5 px-3 bg-white dark:bg-slate-800 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg text-xs font-medium transition"
                  >
                    Unlink
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Connect your Swiggy account to search real-time stock and checkout.
                </p>

                <a
                  href={`${import.meta.env.VITE_SWIGGY_AUTH_URL || 'http://localhost:3001'}/login`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 bg-slate-900 dark:bg-slate-750 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Step 1: Log in via Swiggy OAuth
                </a>

                <button
                  onClick={onSyncSwiggy}
                  disabled={loadingAction}
                  className="w-full py-2 px-3 gradient-swiggy text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition shadow-xs shadow-orange-500/20"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAction ? 'animate-spin' : ''}`} />
                  Step 2: Sync Swiggy Account
                </button>

                {/* Manual Token Collapsible */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800">
                  <button
                    onClick={() => setShowManualToken(!showManualToken)}
                    className="w-full text-left text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 flex items-center justify-between font-medium"
                  >
                    <span>Paste token manually</span>
                    {showManualToken ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {showManualToken && (
                    <form onSubmit={handleSaveToken} className="mt-2 space-y-2">
                      <input
                        type="password"
                        placeholder="Swiggy Bearer Token..."
                        value={manualTokenInput}
                        onChange={(e) => setManualTokenInput(e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-orange-500 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        className="w-full py-1 text-xs bg-slate-800 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-700 dark:hover:bg-slate-600 transition"
                      >
                        Save Token
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Delivery Location Section */}
          <section className="bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-2xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-orange-500" />
              Delivery Location
            </h2>

            {addresses && addresses.length > 0 ? (
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Saved Addresses</label>
                <select
                  value={selectedAddressId || ''}
                  onChange={(e) => onSelectAddress(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20"
                >
                  {addresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.label}
                    </option>
                  ))}
                </select>
                {selectedAddressId && (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate">
                    ID: {selectedAddressId}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Address ID (or custom)</label>
                <input
                  type="text"
                  placeholder="e.g. 332485642__AMX..."
                  value={selectedAddressId || ''}
                  onChange={(e) => onSelectAddress(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-orange-500 font-mono"
                />
                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                  Connect Swiggy to auto-load saved addresses.
                </p>
              </div>
            )}
          </section>

          {/* Recipe History */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <History className="w-4 h-4 text-slate-400" />
                Recipe History
              </h2>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono font-medium">
                {sessions?.length || 0}
              </span>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {sessions && sessions.length > 0 ? (
                sessions.map((s) => {
                  const isCurrent = s.session_id === currentSessionId;
                  const queryText = s.query.length > 38 ? s.query.substring(0, 38) + '...' : s.query;
                  
                  let badgeColor = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
                  if (s.status === 'COMPLETED') badgeColor = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
                  else if (s.status.includes('REVIEW') || s.status.includes('APPROVAL')) badgeColor = 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300';
                  else if (s.status === 'FAILED') badgeColor = 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';

                  return (
                    <button
                      key={s.session_id}
                      onClick={() => onLoadSession(s.session_id)}
                      className={`
                        w-full text-left p-2.5 rounded-xl border transition group
                        ${isCurrent
                          ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-300 dark:border-orange-800/80 shadow-xs'
                          : 'bg-white dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }
                      `}
                    >
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition truncate mb-1">
                        {queryText}
                      </p>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={`px-1.5 py-0.5 rounded-md font-medium ${badgeColor}`}>
                          {s.status}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 font-mono">
                          {new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="p-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-400 dark:text-slate-500">
                  No previous sessions found.
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 text-[11px] text-slate-400 dark:text-slate-500 text-center">
          Pantry Sage &bull; Swiggy Instamart MCP &bull; LangGraph
        </div>
      </aside>
    </>
  );
}
