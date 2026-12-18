"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FlaskConical,
  IndianRupee,
  LayoutDashboard,
  Sprout,
  Truck,
  Warehouse,
  X,
} from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";
import { NETWORK_CAPACITY_TARGET_MT } from "@/lib/seedData";
import { formatIndianNumber } from "@/lib/format";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard, badgeKey: null },
  { href: "/procurement", label: "Procurement", icon: Truck, badgeKey: "drafts" },
  { href: "/quality", label: "Quality Assay", icon: FlaskConical, badgeKey: "pendingAssay" },
  { href: "/inventory", label: "Warehouses", icon: Warehouse, badgeKey: null },
  { href: "/finance", label: "Sales & Payouts", icon: IndianRupee, badgeKey: "pendingPayout" },
];

export default function Sidebar({ isOpen = false, onClose }) {
  const pathname = usePathname();
  const { lots, warehouseStats } = useProcurement();

  const totalStockMt = warehouseStats.reduce((sum, w) => sum + w.totalOccupiedMt, 0);
  const targetPct = Math.min(
    100,
    Math.round((totalStockMt / NETWORK_CAPACITY_TARGET_MT) * 1000) / 10
  );

  const badgeCounts = {
    drafts: lots.filter((l) => l.status === "Draft").length,
    pendingAssay: lots.filter((l) => l.assayStatus === "Pending").length,
    pendingPayout: lots.filter((l) => l.payoutStatus === "Pending").length,
  };

  const renderContent = (
    <div className="flex h-full flex-col bg-[#062118] text-slate-100">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-emerald-900/80 px-5 py-4">
        <Link href="/" onClick={onClose} className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-[#062118] shadow-sm shadow-emerald-950/50">
            <Sprout className="h-5 w-5 stroke-[2.3]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight text-white">
              MAHAFPC
            </p>
            <p className="text-[11px] font-medium text-emerald-300/80">
              Procurement &amp; WMS
            </p>
          </div>
        </Link>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-emerald-900 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400/70">
          Operations
        </p>
        {NAV_ITEMS.map(({ href, label, icon: Icon, badgeKey }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname?.startsWith(href);
          const count = badgeKey ? badgeCounts[badgeKey] : 0;

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                isActive
                  ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/30"
                  : "text-slate-300 hover:bg-emerald-900/50 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-emerald-300" : "text-emerald-400/70"
                  }`}
                  aria-hidden="true"
                />
                {label}
              </span>
              {count > 0 && (
                <span
                  className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? "bg-emerald-400/25 text-emerald-100"
                      : "bg-emerald-900/90 text-emerald-200"
                  }`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* 1,00,000 MT Target Tracker */}
      <div className="border-t border-emerald-900/80 p-4">
        <div className="rounded-xl border border-emerald-800/70 bg-[#0b3326]/90 p-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="text-emerald-200/90">Network Capacity</span>
            <span className="tabular-nums text-emerald-300">{targetPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-950">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-500"
              style={{ width: `${targetPct}%` }}
            />
          </div>
          <p className="tabular-nums mt-2 text-[11px] text-emerald-100/70">
            {formatIndianNumber(totalStockMt)} / {formatIndianNumber(NETWORK_CAPACITY_TARGET_MT)} MT
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2.5 px-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-800 text-xs font-bold text-emerald-100">
            SS
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">Sanjay Shinde</p>
            <p className="truncate text-[11px] text-emerald-300/70">FPC Manager · Pune</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{renderContent}</div>
      </aside>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {renderContent}
          </aside>
        </div>
      )}
    </>
  );
}
