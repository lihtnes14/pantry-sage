import React, { useState } from 'react';
import { 
  CreditCard, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  QrCode, 
  Banknote, 
  Loader2, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';

export default function Step4CartReview({
  cartResult,
  cartStatus,
  totalEstimatedCost,
  addresses = [],
  selectedAddressId,
  onConfirmOrder,
  onCancel,
  loadingAction
}) {
  const [chosenAddressId, setChosenAddressId] = useState(selectedAddressId || (addresses[0]?.id || ''));
  const [paymentMethod, setPaymentMethod] = useState('UPI'); // 'UPI' or 'Cash'
  const [showCartJson, setShowCartJson] = useState(false);

  const handlePlaceOrder = () => {
    if (loadingAction) return;
    const generateUpiQr = paymentMethod === 'UPI';
    onConfirmOrder({
      paymentMethod,
      generateUpiQr,
      addressId: chosenAddressId || selectedAddressId
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors duration-200">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 font-bold text-xs flex items-center justify-center">
            3
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Checkpoint 3: Cart Review & Authorize Payment
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-6">
          Your items are now synced into your real Swiggy cart. Review the delivery destination, payment mode, and authorize order placement:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Cart & Status */}
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Cart Status
              </h3>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {cartStatus || 'Items successfully synced to Instamart cart.'}
              </p>

              {totalEstimatedCost && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-750 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span>Estimated Items Subtotal:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">₹{Number(totalEstimatedCost).toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* Cart JSON Inspector */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-xs">
              <button
                onClick={() => setShowCartJson(!showCartJson)}
                className="w-full p-3 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold transition"
              >
                <span>View Verified Swiggy Cart Breakdown</span>
                {showCartJson ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showCartJson && (
                <div className="p-3 bg-white dark:bg-slate-850 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 max-h-60 overflow-y-auto text-slate-700 dark:text-slate-300 font-mono text-[11px] leading-relaxed">
                  <pre>{JSON.stringify(cartResult, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Address & Payment Selection */}
          <div className="space-y-5">
            {/* Delivery Address Selector */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-orange-500" />
                Confirm Delivery Address
              </label>

              {addresses && addresses.length > 0 ? (
                <select
                  value={chosenAddressId}
                  onChange={(e) => setChosenAddressId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-orange-500 outline-none"
                >
                  {addresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {addr.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={chosenAddressId}
                  onChange={(e) => setChosenAddressId(e.target.value)}
                  placeholder="Address ID..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-800 dark:text-slate-100"
                />
              )}

              {chosenAddressId && (
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono truncate">
                  Target ID: {chosenAddressId}
                </p>
              )}
            </div>

            {/* Payment Mode Selector */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-orange-500" />
                Choose Payment Method
              </label>

              <div className="space-y-2">
                <label
                  onClick={() => setPaymentMethod('UPI')}
                  className={`
                    p-3 rounded-xl border flex items-center justify-between cursor-pointer transition
                    ${paymentMethod === 'UPI'
                      ? 'bg-white dark:bg-slate-800 border-orange-500 ring-2 ring-orange-100 dark:ring-orange-950/60 shadow-2xs'
                      : 'bg-white/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-750 hover:bg-white dark:hover:bg-slate-800'
                    }
                  `}
                >
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">UPI (Scan & Pay QR / Google Pay App)</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Fast desktop QR or GPay direct redirect link</p>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="pay_mode"
                    checked={paymentMethod === 'UPI'}
                    onChange={() => setPaymentMethod('UPI')}
                    className="accent-orange-500"
                  />
                </label>

                <label
                  onClick={() => setPaymentMethod('Cash')}
                  className={`
                    p-3 rounded-xl border flex items-center justify-between cursor-pointer transition
                    ${paymentMethod === 'Cash'
                      ? 'bg-white dark:bg-slate-800 border-orange-500 ring-2 ring-orange-100 dark:ring-orange-950/60 shadow-2xs'
                      : 'bg-white/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-750 hover:bg-white dark:hover:bg-slate-800'
                    }
                  `}
                >
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Cash on Delivery (COD)</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Pay cash/UPI at your doorstep to the partner</p>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="pay_mode"
                    checked={paymentMethod === 'Cash'}
                    onChange={() => setPaymentMethod('Cash')}
                    className="accent-orange-500"
                  />
                </label>
              </div>
            </div>
          </div>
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
            Cancel Order
          </button>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={Boolean(loadingAction)}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl text-xs sm:text-sm font-bold text-white gradient-swiggy hover:brightness-105 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 flex items-center justify-center gap-2 transition shadow-md shadow-orange-500/25"
          >
            {loadingAction === 'placing_order' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Placing Swiggy Instamart Order...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Place Order</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
