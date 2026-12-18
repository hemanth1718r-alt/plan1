"use client";

import React from "react";
import { Loader2, RefreshCw, Sparkles, TrendingUp, ShieldAlert, Warehouse } from "lucide-react";

const CATEGORY_META = {
  "Post-Harvest Risk": {
    icon: ShieldAlert,
    badge: "bg-rose-500/20 text-rose-200 border-rose-400/30",
  },
  "Capacity & Routing": {
    icon: Warehouse,
    badge: "bg-sky-500/20 text-sky-200 border-sky-400/30",
  },
  "Pricing & Cashflow": {
    icon: TrendingUp,
    badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30",
  },
};

export default function AiBriefCard({ brief, loading = false, onGenerate }) {
  return (
    <section
      aria-label="AI Executive and Pricing Brief"
      className="relative overflow-hidden rounded-2xl border border-emerald-800/70 bg-gradient-to-br from-[#062118] via-[#0b3326] to-[#0f4030] p-5 text-white shadow-md sm:p-6"
    >
      {/* Subtle decorative glow */}
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-400/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-300/30">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-white">
                AI Executive &amp; Pricing Brief
              </h2>
              {brief && (
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    brief.source === "gemini"
                      ? "border-emerald-300/40 bg-emerald-400/20 text-emerald-200"
                      : "border-amber-300/40 bg-amber-400/20 text-amber-200"
                  }`}
                >
                  {brief.source === "gemini" ? "Live Gemini AI" : "Local Fallback Engine"}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-emerald-200/80">
              {brief?.headline ||
                "Analyzes live stock, crop grades, aging risk & pending payouts for margin decisions."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-[#062118] shadow-sm hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:opacity-60 sm:text-sm"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              {brief ? "Refresh Brief" : "Generate AI Brief"}
            </>
          )}
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="relative mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-emerald-700/50 bg-emerald-950/40"
            />
          ))}
        </div>
      ) : brief?.bullets?.length > 0 ? (
        <>
          <div className="relative mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {brief.bullets.map((bullet, idx) => {
              const meta =
                CATEGORY_META[bullet.category] || CATEGORY_META["Pricing & Cashflow"];
              const Icon = meta.icon;
              return (
                <article
                  key={`${bullet.category}-${idx}`}
                  className="flex flex-col rounded-xl border border-emerald-700/60 bg-white/[0.06] p-4 backdrop-blur-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${meta.badge}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {bullet.category}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold leading-snug text-white">
                    {bullet.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/80">
                    {bullet.recommendation}
                  </p>
                </article>
              );
            })}
          </div>
          {brief.note && (
            <p className="relative mt-3 text-[11px] text-emerald-300/75">
              {brief.note} · Model: <span className="font-mono">{brief.model}</span>
            </p>
          )}
        </>
      ) : (
        <div className="relative mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-700/50 bg-white/[0.05] p-4 sm:flex-row sm:items-center">
          <p className="text-xs leading-relaxed text-emerald-100/85">
            Click <strong className="text-white">Generate AI Brief</strong> to synthesize a
            3-bullet executive report covering aging onion shrinkage risk, regional warehouse
            rebalancing, and farmer payout cashflow recommendations from your live ledger.
          </p>
        </div>
      )}
    </section>
  );
}
