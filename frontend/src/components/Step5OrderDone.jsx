import React, { useState } from 'react';
import { 
  PartyPopper, 
  ExternalLink, 
  Copy, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  RotateCcw, 
  MapPin 
} from 'lucide-react';
import { extractBridgeUrl } from '../api';

export default function Step5OrderDone({
  orderResult,
  orderStatus,
  paymentMethod,
  paymentOptions,
  onReset
}) {
  const [copied, setCopied] = useState(false);
  const [showJson, setShowJson] = useState(false);

  // Extract bridge URL from result or payment options
  const bridgeUrl = extractBridgeUrl(orderResult) || extractBridgeUrl(paymentOptions);

  // Extract metadata if available in orderResult text
  let orderData = {};
  if (Array.isArray(orderResult)) {
    for (const item of orderResult) {
      if (item && item.text && item.text.includes('{')) {
        try {
          const parsed = JSON.parse(item.text);
          orderData = { ...orderData, ...parsed };
        } catch (e) {}
      }
    }
  } else if (typeof orderResult === 'object' && orderResult !== null) {
    orderData = orderResult;
  }

  const handleCopyLink = () => {
    if (!bridgeUrl) return;
    navigator.clipboard.writeText(bridgeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Celebration Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-xs text-center relative overflow-hidden transition-colors duration-200">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 shadow-sm">
          <PartyPopper className="w-8 h-8" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mb-2">
          Swiggy Instamart Order Initiated!
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
          Your grocery items have been successfully checked out on Swiggy Instamart. Complete payment below to dispatch your order.
        </p>

        {/* Prominent Payment Callout Card */}
        {bridgeUrl ? (
          <div className="gradient-payment rounded-3xl p-6 sm:p-8 text-white text-center my-6 shadow-xl shadow-teal-950/15 max-w-2xl mx-auto">
            <h3 className="text-lg sm:text-xl font-bold mb-2">
              📱 Complete Payment via Google Pay / UPI
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 mb-6 max-w-md mx-auto">
              Click the button below to open Google Pay and approve the instant UPI payment for your groceries:
            </p>

            <a
              href={bridgeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-slate-900 font-extrabold text-sm sm:text-base rounded-2xl hover:bg-slate-100 hover:scale-102 transition shadow-lg shadow-black/20"
            >
              <span>🚀 Open Google Pay / Complete Payment</span>
              <ExternalLink className="w-4 h-4 text-slate-500" />
            </a>

            {/* Direct Link Copy Button */}
            <div className="mt-5 flex items-center justify-center gap-2">
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition backdrop-blur-xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied Payment Link!' : 'Copy Payment URL'}</span>
              </button>
            </div>
          </div>
        ) : paymentMethod === 'Cash' ? (
          <div className="my-6 p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-sm max-w-xl mx-auto">
            <p className="font-bold mb-1">💵 Cash on Delivery (COD) Selected</p>
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              Your order is placed. Please have cash or UPI ready at your doorstep for the delivery executive.
            </p>
          </div>
        ) : (
          <div className="my-6 p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-sm max-w-xl mx-auto">
            <p className="font-bold mb-1">Order Placed</p>
            <p className="text-xs text-blue-700 dark:text-blue-400">
              Please check your Swiggy mobile app notifications to complete payment.
            </p>
          </div>
        )}

        {/* Order Meta Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto my-6 text-left">
          {orderData.orderId && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">
                Order ID
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
                #{orderData.orderId}
              </span>
            </div>
          )}

          {orderData.cartTotal && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">
                Total Bill
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 font-mono">
                ₹{orderData.cartTotal}
              </span>
            </div>
          )}

          {orderData.status && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block mb-0.5">
                Payment Status
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 inline-block">
                {orderData.status}
              </span>
            </div>
          )}
        </div>

        {/* Delivery Address Details if available */}
        {orderData.deliveryAddress && (
          <div className="max-w-2xl mx-auto p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-left mb-6 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
            <MapPin className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-200">Delivering to: </span>
              <span>{orderData.deliveryAddress}</span>
            </div>
          </div>
        )}

        {/* Raw Response Collapsible */}
        <div className="max-w-2xl mx-auto border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-xs text-left mb-6">
          <button
            onClick={() => setShowJson(!showJson)}
            className="w-full p-3 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold transition"
          >
            <span>View Complete Swiggy Confirmation Response</span>
            {showJson ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showJson && (
            <div className="p-3 bg-white dark:bg-slate-850 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 max-h-60 overflow-y-auto text-slate-700 dark:text-slate-300 font-mono text-[11px] leading-relaxed">
              <pre>{JSON.stringify(orderResult, null, 2)}</pre>
            </div>
          )}
        </div>

        {/* Start Fresh Button */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={onReset}
            className="px-8 py-3 rounded-2xl text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center gap-2 mx-auto transition shadow-2xs"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Plan Another Meal</span>
          </button>
        </div>
      </div>
    </div>
  );
}
