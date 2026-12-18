"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading MAHAFPC operations data...", compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        compact ? "py-8" : "py-20"
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-emerald-600" aria-hidden="true" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
