import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import AuthPage from './components/AuthPage';
import StepIndicator from './components/StepIndicator';
import Step1Input from './components/Step1Input';
import Step2Ingredients from './components/Step2Ingredients';
import Step3Products from './components/Step3Products';
import Step4CartReview from './components/Step4CartReview';
import Step5OrderDone from './components/Step5OrderDone';
import { api, parseMcpAddresses } from './api';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function App() {
  // Auth state
  const [token, setToken] = useState(() => localStorage.getItem('swiggy_chef_token') || null);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('swiggy_chef_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Swiggy & Location State
  const [swiggyConnected, setSwiggyConnected] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  // Workflow & Wizard State
  const [step, setStep] = useState('INPUT'); // 'INPUT' | 'SHOPPING_LIST' | 'PRODUCTS' | 'CART_REVIEW' | 'ORDER_DONE'
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [sessionData, setSessionData] = useState({});
  const [sessions, setSessions] = useState([]);

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingAction, setLoadingAction] = useState(null); // 'starting' | 'updating_feedback' | 'searching_instamart' | 'updating_cart' | 'placing_order' | 'syncing_swiggy'
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }

  // Theme state ('light' | 'dark')
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('pantry_sage_theme');
    if (saved) return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('pantry_sage_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 6000);
  };

  // Sync Swiggy status & addresses
  const refreshSwiggyStatus = useCallback(async (authToken) => {
    if (!authToken) return;
    try {
      const statusRes = await api.getSwiggyStatus(authToken);
      const isConn = Boolean(statusRes.is_connected ?? statusRes.connected);
      setSwiggyConnected(isConn);

      if (isConn) {
        try {
          const rawAddrs = await api.getAddresses(authToken);
          const parsed = parseMcpAddresses(rawAddrs);
          setAddresses(parsed);
          if (parsed.length > 0 && !selectedAddressId) {
            setSelectedAddressId(parsed[0].id);
          }
        } catch (e) {
          console.warn('Could not parse addresses:', e);
        }
      } else {
        setAddresses([]);
      }
    } catch (e) {
      console.warn('Failed to fetch swiggy status:', e);
    }
  }, [selectedAddressId]);

  // Load user sessions list
  const refreshSessions = useCallback(async (authToken) => {
    if (!authToken) return;
    try {
      const list = await api.listSessions(authToken);
      setSessions(list || []);
    } catch (e) {
      console.warn('Failed to fetch session list:', e);
    }
  }, []);

  // Initial load on mount or token change
  useEffect(() => {
    if (token) {
      api.getMe(token)
        .then((u) => {
          setUser(u);
          localStorage.setItem('swiggy_chef_user', JSON.stringify(u));
        })
        .catch(() => handleLogout());

      refreshSwiggyStatus(token);
      refreshSessions(token);
    }
  }, [token, refreshSwiggyStatus, refreshSessions]);

  // Auth Handlers
  const handleLogin = async (email, password) => {
    const res = await api.login(email, password);
    const newToken = res.access_token;
    setToken(newToken);
    localStorage.setItem('swiggy_chef_token', newToken);

    const userData = { id: res.user_id, email: res.email, full_name: res.full_name };
    setUser(userData);
    localStorage.setItem('swiggy_chef_user', JSON.stringify(userData));

    showToast('success', `Welcome back, ${res.full_name || res.email}!`);
  };

  const handleRegister = async (email, password, fullName) => {
    const res = await api.register(email, password, fullName);
    const newToken = res.access_token;
    setToken(newToken);
    localStorage.setItem('swiggy_chef_token', newToken);

    const userData = { id: res.user_id, email: res.email, full_name: res.full_name };
    setUser(userData);
    localStorage.setItem('swiggy_chef_user', JSON.stringify(userData));

    showToast('success', 'Account registered successfully!');
  };

  const handleLogout = () => {
    localStorage.removeItem('swiggy_chef_token');
    localStorage.removeItem('swiggy_chef_user');
    setToken(null);
    setUser(null);
    setSwiggyConnected(false);
    setAddresses([]);
    setStep('INPUT');
    setCurrentSessionId(null);
    setSessionData({});
    setSessions([]);
  };

  // Swiggy Handlers
  const handleSyncSwiggy = async () => {
    setLoadingAction('syncing_swiggy');
    try {
      await api.syncSwiggyLocal(token);
      await refreshSwiggyStatus(token);
      showToast('success', 'Swiggy account synced successfully!');
    } catch (e) {
      showToast('error', e.message || 'Failed to sync Swiggy account.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDisconnectSwiggy = async () => {
    setLoadingAction('syncing_swiggy');
    try {
      await api.disconnectSwiggy(token);
      setSwiggyConnected(false);
      setAddresses([]);
      showToast('success', 'Swiggy disconnected.');
    } catch (e) {
      showToast('error', e.message);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSaveManualToken = async (accessToken) => {
    setLoadingAction('syncing_swiggy');
    try {
      await api.saveSwiggyToken(token, accessToken);
      await refreshSwiggyStatus(token);
      showToast('success', 'Swiggy token saved!');
    } catch (e) {
      showToast('error', e.message);
    } finally {
      setLoadingAction(null);
    }
  };

  // Agent Session Workflow Handlers
  const handleStartSession = async (query) => {
    setLoadingAction('starting');
    try {
      const res = await api.startSession(token, query, selectedAddressId);
      setCurrentSessionId(res.session_id);
      setSessionData(res.data || {});
      setStep('SHOPPING_LIST');
      await refreshSessions(token);
      showToast('success', 'Shopping list generated! Please review below.');
    } catch (e) {
      showToast('error', e.message || 'Failed to analyze recipe.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleApplyFeedback = async (feedbackText) => {
    setLoadingAction('updating_feedback');
    try {
      const res = await api.resumeIngredients(token, currentSessionId, false, feedbackText);
      setSessionData((prev) => ({ ...prev, ...(res.data || {}) }));
      showToast('success', 'Shopping list modified successfully!');
    } catch (e) {
      showToast('error', e.message || 'Failed to update shopping list.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleApproveIngredients = async () => {
    setLoadingAction('searching_instamart');
    try {
      const res = await api.resumeIngredients(token, currentSessionId, true);
      setSessionData((prev) => ({ ...prev, ...(res.data || {}) }));
      setStep('PRODUCTS');
      await refreshSessions(token);
      showToast('success', 'Matched available products on Instamart!');
    } catch (e) {
      showToast('error', e.message || 'Failed to search Instamart products.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleApproveProducts = async () => {
    setLoadingAction('updating_cart');
    try {
      const res = await api.resumeProducts(token, currentSessionId, true);
      setSessionData((prev) => ({ ...prev, ...(res.data || {}) }));
      setStep('CART_REVIEW');
      await refreshSessions(token);
      showToast('success', 'Items added to your Swiggy cart!');
    } catch (e) {
      showToast('error', e.message || 'Failed to add items to cart.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleConfirmOrder = async ({ paymentMethod, generateUpiQr, addressId }) => {
    setLoadingAction('placing_order');
    try {
      const res = await api.resumeOrder(
        token,
        currentSessionId,
        true,
        paymentMethod,
        generateUpiQr,
        null,
        addressId
      );
      setSessionData((prev) => ({ ...prev, ...(res.data || {}) }));
      setStep('ORDER_DONE');
      await refreshSessions(token);
      showToast('success', 'Order initiated on Swiggy Instamart!');
    } catch (e) {
      showToast('error', e.message || 'Checkout failed.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCancelOrder = async () => {
    if (currentSessionId && step === 'CART_REVIEW') {
      try {
        await api.resumeOrder(token, currentSessionId, false);
      } catch (e) {}
    }
    handleReset();
    showToast('info', 'Session cancelled.');
  };

  const handleLoadSession = async (sessionId) => {
    try {
      const details = await api.getSessionDetails(token, sessionId);
      setCurrentSessionId(sessionId);
      const vals = details.values || {};
      setSessionData(vals);

      const status = details.status;
      if (status === 'SHOPPING_LIST_REVIEW') setStep('SHOPPING_LIST');
      else if (status === 'INSTAMART_PRODUCT_REVIEW') setStep('PRODUCTS');
      else if (status === 'ORDER_PLACEMENT_APPROVAL') setStep('CART_REVIEW');
      else if (status === 'COMPLETED') setStep('ORDER_DONE');
      else setStep('INPUT');

      setSidebarOpen(false);
      showToast('success', `Loaded session #${sessionId.substring(0, 8)}`);
    } catch (e) {
      showToast('error', 'Failed to load session details.');
    }
  };

  const handleReset = () => {
    setStep('INPUT');
    setCurrentSessionId(null);
    setSessionData({});
  };

  // If not logged in, render Auth screen
  if (!token) {
    return <AuthPage onLogin={handleLogin} onRegister={handleRegister} theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 animate-bounce-in max-w-md">
          <div className={`p-4 rounded-2xl shadow-lg border flex items-center justify-between gap-3 ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/80 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-emerald-950/80 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
          }`}>
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
              {toast.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button onClick={() => setToast(null)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        user={user}
        swiggyConnected={swiggyConnected}
        onLogout={handleLogout}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* 5-Step Process Pipeline Indicator */}
      <StepIndicator currentStep={step} />

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          user={user}
          swiggyConnected={swiggyConnected}
          addresses={addresses}
          selectedAddressId={selectedAddressId}
          onSelectAddress={setSelectedAddressId}
          onSyncSwiggy={handleSyncSwiggy}
          onDisconnectSwiggy={handleDisconnectSwiggy}
          onSaveManualToken={handleSaveManualToken}
          sessions={sessions}
          onLoadSession={handleLoadSession}
          currentSessionId={currentSessionId}
          loadingAction={Boolean(loadingAction)}
        />

        {/* Dynamic Wizard Stage Component */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
          {step === 'INPUT' && (
            <Step1Input
              swiggyConnected={swiggyConnected}
              selectedAddressId={selectedAddressId}
              onSubmit={handleStartSession}
              loading={loadingAction === 'starting'}
            />
          )}

          {step === 'SHOPPING_LIST' && (
            <Step2Ingredients
              shoppingList={sessionData.shopping_list || []}
              reasonResult={sessionData.reason_result}
              extractResult={sessionData.extract_result}
              clarificationQuestion={sessionData.clarification_question}
              onApplyFeedback={handleApplyFeedback}
              onApprove={handleApproveIngredients}
              onCancel={handleReset}
              loadingAction={loadingAction}
            />
          )}

          {step === 'PRODUCTS' && (
            <Step3Products
              products={sessionData.instamart_products || []}
              totalEstimatedCost={sessionData.total_estimated_cost || 0}
              onApprove={handleApproveProducts}
              onCancel={handleReset}
              loadingAction={loadingAction}
            />
          )}

          {step === 'CART_REVIEW' && (
            <Step4CartReview
              cartResult={sessionData.cart_result}
              cartStatus={sessionData.cart_status}
              totalEstimatedCost={sessionData.total_estimated_cost}
              addresses={addresses}
              selectedAddressId={selectedAddressId}
              onConfirmOrder={handleConfirmOrder}
              onCancel={handleCancelOrder}
              loadingAction={loadingAction}
            />
          )}

          {step === 'ORDER_DONE' && (
            <Step5OrderDone
              orderResult={sessionData.order_result}
              orderStatus={sessionData.order_status}
              paymentMethod={sessionData.payment_method}
              paymentOptions={sessionData.payment_options}
              onReset={handleReset}
            />
          )}
        </main>
      </div>
    </div>
  );
}
