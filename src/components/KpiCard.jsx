"use client";

import React from "react";

export default function KpiCard({
  label,
  value,
  subtext,
  icon: Icon,
  trend,
  trendType = "neutral",
  accent = "emerald",
}) {
  const accentStyles = {
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
    amber: "bg-amber-50 text-amber-700 ring-amber-200/70",
    sky: "bg-sky-50 text-sky-700 ring-sky-200/70",
    rose: "bg-rose-50 text-rose-700 ring-rose-200/70",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  };

  const trendStyles = {
    positive: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    warning: "bg-amber-50 text-amber-700 border-amber-200/80",
    negative: "bg-rose-50 text-rose-700 border-rose-200/80",
    neutral: "bg-slate-100 text-slate-600 border-slate-200",
  };

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-emerald-200 hover:shadow-[0_4px_12px_rgba(6,78,59,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.7rem]">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
              accentStyles[accent] || accentStyles.emerald
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
        )}
      </div>

      {(subtext || trend) && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          {subtext && (
            <span className="text-xs font-medium text-slate-500">{subtext}</span>
          )}
          {trend && (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                trendStyles[trendType] || trendStyles.neutral
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
