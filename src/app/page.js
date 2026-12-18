"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  IndianRupee,
  Info,
  Scale,
  Search,
  ShieldAlert,
  Warehouse,
} from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";
import {
  computeAverageGradeLabel,
  formatINR,
  formatIndianNumber,
  getProcurementValue,
} from "@/lib/format";
import { CROPS, LOT_STATUSES, NETWORK_CAPACITY_TARGET_MT } from "@/lib/seedData";
import KpiCard from "@/components/KpiCard";
import AiBriefCard from "@/components/AiBriefCard";
import LotTable from "@/components/LotTable";
import WarehouseCapacityBar from "@/components/WarehouseCapacityBar";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function DashboardPage() {
  const {
    lots,
    warehouses,
    warehouseStats,
    alerts,
    loading,
    filters,
    setFilters,
    aiBrief,
    aiBriefLoading,
    generateAiBrief,
  } = useProcurement();

  const metrics = useMemo(() => {
    const activeProcuredMt = lots
      .filter((l) => l.status !== "Draft")
      .reduce((sum, l) => sum + Number(l.weightMt || 0), 0);

    const totalOccupiedMt = warehouseStats.reduce(
      (sum, w) => sum + w.totalOccupiedMt,
      0
    );
    const occupancyPct = (totalOccupiedMt / NETWORK_CAPACITY_TARGET_MT) * 100;

    const pendingPayoutLots = lots.filter((l) => l.payoutStatus === "Pending");
    const pendingPayoutAmount = pendingPayoutLots.reduce(
      (sum, l) => sum + getProcurementValue(l),
      0
    );

    const avgGrade = computeAverageGradeLabel(lots);

    return {
      activeProcuredMt: Math.round(activeProcuredMt * 10) / 10,
      draftCount: lots.filter((l) => l.status === "Draft").length,
      totalOccupiedMt: Math.round(totalOccupiedMt),
      occupancyPct: Math.round(occupancyPct * 10) / 10,
      pendingPayoutCount: pendingPayoutLots.length,
      pendingPayoutAmount,
      avgGrade,
    };
  }, [lots, warehouseStats]);

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      if (filters.crop !== "All" && lot.crop !== filters.crop) return false;
      if (filters.status !== "All" && lot.status !== filters.status) return false;
      if (
        filters.warehouseId !== "All" &&
        lot.warehouseId !== filters.warehouseId
      ) {
        return false;
      }
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const match =
          lot.id.toLowerCase().includes(q) ||
          lot.farmerName.toLowerCase().includes(q) ||
          lot.fpcVillage.toLowerCase().includes(q) ||
          lot.crop.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [lots, filters]);

  if (loading && lots.length === 0) {
    return <LoadingSpinner label="Syncing MAHAFPC regional hubs..." />;
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section
        aria-label="Key performance indicators"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"
      >
        <KpiCard
          label="Total Procured (Lots)"
          value={`${formatIndianNumber(metrics.activeProcuredMt, 1)} MT`}
          subtext={`${lots.length - metrics.draftCount} active · ${metrics.draftCount} draft`}
          trend="Live ledger"
          trendType="positive"
          icon={Scale}
          accent="emerald"
        />
        <KpiCard
          label="Warehouse Occupancy"
          value={`${metrics.occupancyPct}%`}
          subtext={`${formatIndianNumber(metrics.totalOccupiedMt)} / 1,00,000 MT`}
          trend={metrics.occupancyPct >= 80 ? "High load" : "Healthy"}
          trendType={metrics.occupancyPct >= 80 ? "warning" : "positive"}
          icon={Warehouse}
          accent="sky"
        />
        <KpiCard
          label="Pending Farmer Payouts"
          value={formatINR(metrics.pendingPayoutAmount, { compact: true })}
          subtext={`${metrics.pendingPayoutCount} lots awaiting release`}
          trend={metrics.pendingPayoutCount > 6 ? "Action needed" : "On track"}
          trendType={metrics.pendingPayoutCount > 6 ? "warning" : "neutral"}
          icon={IndianRupee}
          accent="amber"
        />
        <KpiCard
          label="Average Quality Grade"
          value={`Grade ${metrics.avgGrade.letter}`}
          subtext={`${metrics.avgGrade.count} of ${lots.length} lots assayed`}
          trend={
            metrics.avgGrade.score >= 2.2 ? "Premium mix" : "Review mix"
          }
          trendType={metrics.avgGrade.score >= 2.2 ? "positive" : "warning"}
          icon={Award}
          accent="emerald"
        />
      </section>

      {/* AI Executive & Pricing Brief */}
      <AiBriefCard
        brief={aiBrief}
        loading={aiBriefLoading}
        onGenerate={generateAiBrief}
      />

      {/* Alerts + Warehouse Snapshot */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Alerts Panel */}
        <section
          id="alerts-panel"
          className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Operational Alerts
              </h2>
              <p className="text-xs text-slate-500">
                Low-stock hubs, aging lots &amp; assay holds
              </p>
            </div>
            <span className="tabular-nums rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
              {alerts.length} active
            </span>
          </div>

          <div className="mt-4 max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
            {alerts.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-6 text-center text-xs font-semibold text-emerald-800">
                All warehouses, moisture readings, and inventory ages are within healthy thresholds.
              </div>
            ) : (
              alerts.map((alert) => {
                const isDanger = alert.severity === "danger";
                const isInfo = alert.severity === "info";
                const wrap = isDanger
                  ? "border-rose-200 bg-rose-50/70"
                  : isInfo
                  ? "border-sky-200 bg-sky-50/70"
                  : "border-amber-200 bg-amber-50/70";
                const Icon = isDanger
                  ? ShieldAlert
                  : isInfo
                  ? Info
                  : AlertTriangle;
                const iconColor = isDanger
                  ? "text-rose-600"
                  : isInfo
                  ? "text-sky-600"
                  : "text-amber-600";

                return (
                  <div
                    key={alert.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${wrap}`}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">
                          {alert.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                          {alert.detail}
                        </p>
                      </div>
                    </div>
                    <Link
                      href={alert.href}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      {alert.actionLabel}
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Regional Warehouse Snapshot */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] xl:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Regional Storage Network
              </h2>
              <p className="text-xs text-slate-500">
                Baseline hub inventory + live tracked lots toward 1,00,000 MT
              </p>
            </div>
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Manage hubs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {warehouseStats.map((wh) => (
              <WarehouseCapacityBar key={wh.id} warehouse={wh} compact />
            ))}
          </div>

          {/* Crop distribution strip */}
          <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-3">
            {CROPS.map((crop) => {
              const cropMt = lots
                .filter((l) => l.crop === crop && l.status !== "Draft")
                .reduce((s, l) => s + Number(l.weightMt || 0), 0);
              const count = lots.filter((l) => l.crop === crop).length;
              return (
                <div key={crop} className="text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {crop}
                  </p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-slate-900">
                    {formatIndianNumber(cropMt, 1)} MT
                  </p>
                  <p className="text-[11px] text-slate-500">{count} lots</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Filterable Recent Activity List */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Recent Procurement &amp; Stock Activity
            </h2>
            <p className="text-xs text-slate-500">
              Showing {filteredLots.length} of {lots.length} tracked farmer lots
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, search: e.target.value }))
                }
                placeholder="Search lot or farmer..."
                aria-label="Search lots"
                className="w-44 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 sm:w-52"
              />
            </div>

            <select
              value={filters.crop}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, crop: e.target.value }))
              }
              aria-label="Filter by crop"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            >
              <option value="All">All Crops</option>
              {CROPS.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, status: e.target.value }))
              }
              aria-label="Filter by status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            >
              <option value="All">All Statuses</option>
              {LOT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={filters.warehouseId}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, warehouseId: e.target.value }))
              }
              aria-label="Filter by warehouse"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            >
              <option value="All">All Warehouses</option>
              {warehouses.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.name}
                </option>
              ))}
            </select>

            {(filters.crop !== "All" ||
              filters.status !== "All" ||
              filters.warehouseId !== "All" ||
              filters.search) && (
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    crop: "All",
                    status: "All",
                    warehouseId: "All",
                    search: "",
                  })
                }
                className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <LotTable
          lots={filteredLots}
          renderActions={(lot) => (
            <Link
              href={
                lot.assayStatus === "Pending"
                  ? "/quality"
                  : lot.status === "Draft"
                  ? "/procurement"
                  : "/inventory"
              }
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50"
            >
              {lot.assayStatus === "Pending"
                ? "Assay"
                : lot.status === "Draft"
                ? "Edit"
                : "Manage"}
            </Link>
          )}
        />
      </section>
    </div>
  );
}
