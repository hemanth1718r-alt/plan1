"use client";

import React from "react";

const STATUS_STYLES = {
  // Lot lifecycle
  Draft: "bg-slate-100 text-slate-700 border-slate-200",
  Procured: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "In Transit": "bg-sky-50 text-sky-700 border-sky-200",
  Stored: "bg-teal-50 text-teal-800 border-teal-200",
  Dispatched: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Sold: "bg-emerald-700 text-white border-emerald-700",

  // Quality assay
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  Passed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Conditional: "bg-amber-50 text-amber-800 border-amber-300",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",

  // Payout
  Paid: "bg-emerald-50 text-emerald-700 border-emerald-200",

  // Grades
  A: "bg-emerald-100 text-emerald-800 border-emerald-300",
  B: "bg-sky-50 text-sky-800 border-sky-200",
  C: "bg-amber-50 text-amber-800 border-amber-200",

  // Crops
  Soybean: "bg-amber-50 text-amber-900 border-amber-200/80",
  Paddy: "bg-lime-50 text-lime-900 border-lime-200/80",
  Onion: "bg-rose-50 text-rose-800 border-rose-200/80",
};

const DOT_STYLES = {
  Draft: "bg-slate-400",
  Procured: "bg-emerald-500",
  "In Transit": "bg-sky-500",
  Stored: "bg-teal-600",
  Dispatched: "bg-indigo-500",
  Sold: "bg-emerald-200",
  Pending: "bg-amber-500",
  Passed: "bg-emerald-500",
  Conditional: "bg-amber-500",
  Rejected: "bg-rose-500",
  Paid: "bg-emerald-500",
};

export default function StatusBadge({ value, prefix = "", showDot = true, size = "sm" }) {
  if (!value) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-400">
        Unassigned
      </span>
    );
  }

  const label = prefix ? `${prefix} ${value}` : value;
  const style =
    STATUS_STYLES[value] || "bg-slate-100 text-slate-700 border-slate-200";
  const dot = DOT_STYLES[value];
  const padding = size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold ${padding} ${style}`}
    >
      {showDot && dot && (
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      )}
      {label}
    </span>
  );
}
