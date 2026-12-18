"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Plus, RotateCcw } from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";

const PAGE_TITLES = {
  "/": {
    title: "Operations Command Center",
    subtitle: "Real-time procurement, quality, stock & farmer payouts",
  },
  "/procurement": {
    title: "Procurement Intake & Farmer Lots",
    subtitle: "Record deliveries, auto-generate Lot IDs & digitize weighment slips",
  },
  "/quality": {
    title: "Quality Assaying & Grading",
    subtitle: "Moisture, foreign matter testing & dynamic price adjustments",
  },
  "/inventory": {
    title: "Warehouse Inventory & Logistics",
    subtitle: "Regional storage capacity & lot movement across Maharashtra",
  },
  "/finance": {
    title: "Sales, Farmer Payouts & Ledger",
    subtitle: "Buyer realization, gross margins & settlement tracking",
  },
};

export default function Navbar({ onOpenSidebar }) {
  const pathname = usePathname();
  const { alerts, resetDemoData, mutating } = useProcurement();
  const meta = PAGE_TITLES[pathname] || PAGE_TITLES["/"];

  const dangerCount = alerts.filter((a) => a.severity === "danger").length;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={resetDemoData}
            disabled={mutating}
            title="Reset demo dataset to baseline"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 sm:inline-flex"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo
          </button>

          <Link
            href="/#alerts-panel"
            aria-label={`${alerts.length} operational alerts`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <Bell className="h-4 w-4" />
            {alerts.length > 0 && (
              <span
                className={`absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white ${
                  dangerCount > 0 ? "bg-rose-500" : "bg-amber-500"
                }`}
              >
                {alerts.length}
              </span>
            )}
          </Link>

          <Link
            href="/procurement?new=1"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New Lot</span>
            <span className="sm:hidden">Lot</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
