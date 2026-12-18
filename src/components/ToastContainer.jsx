"use client";

import React from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

export default function ToastContainer({ toasts = [], onDismiss }) {
  if (toasts.length === 0) return null;

  const styles = {
    success: {
      wrap: "border-emerald-200 bg-white text-slate-900",
      icon: CheckCircle2,
      iconColor: "text-emerald-600",
    },
    error: {
      wrap: "border-rose-200 bg-white text-slate-900",
      icon: XCircle,
      iconColor: "text-rose-600",
    },
    info: {
      wrap: "border-sky-200 bg-white text-slate-900",
      icon: Info,
      iconColor: "text-sky-600",
    },
  };

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = styles[toast.type] || styles.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`animate-toast flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${cfg.wrap}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-500">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Close notification"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
