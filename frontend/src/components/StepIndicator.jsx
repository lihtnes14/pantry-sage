import React from 'react';
import { Check, Utensils, ListChecks, ShoppingBag, CreditCard, PartyPopper } from 'lucide-react';

export default function StepIndicator({ currentStep }) {
  const steps = [
    { key: 'INPUT', label: 'Meal & Pantry', icon: Utensils, num: 1 },
    { key: 'SHOPPING_LIST', label: 'Ingredients (HITL #1)', icon: ListChecks, num: 2 },
    { key: 'PRODUCTS', label: 'Products (HITL #2)', icon: ShoppingBag, num: 3 },
    { key: 'CART_REVIEW', label: 'Cart & Pay (HITL #3)', icon: CreditCard, num: 4 },
    { key: 'ORDER_DONE', label: 'Order Placed', icon: PartyPopper, num: 5 },
  ];

  const getStepIndex = (key) => {
    return steps.findIndex((s) => s.key === key);
  };

  const currentIndex = getStepIndex(currentStep);

  return (
    <div className="w-full bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 lg:px-8 transition-colors duration-200">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between relative">
          {/* Progress Connecting Line */}
          <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 dark:bg-slate-800 z-0 hidden sm:block" />
          <div
            className="absolute left-6 top-1/2 -translate-y-1/2 h-0.5 bg-orange-500 z-0 transition-all duration-500 hidden sm:block"
            style={{
              width: `${(Math.max(0, currentIndex) / (steps.length - 1)) * 90}%`,
            }}
          />

          {steps.map((step, idx) => {
            const isCompleted = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            const Icon = step.icon;

            return (
              <div key={step.key} className="flex flex-col items-center relative z-10 group">
                <div
                  className={`
                    w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all duration-300
                    ${isCompleted
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                      : isCurrent
                      ? 'bg-orange-500 text-white ring-4 ring-orange-100 dark:ring-orange-950/60 shadow-md shadow-orange-500/30 scale-105'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700'
                    }
                  `}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                  ) : (
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  )}
                </div>

                <span
                  className={`
                    mt-2 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition
                    ${isCurrent
                      ? 'text-orange-600 dark:text-orange-400'
                      : isCompleted
                      ? 'text-slate-700 dark:text-slate-300'
                      : 'text-slate-400 dark:text-slate-500'
                    }
                  `}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
