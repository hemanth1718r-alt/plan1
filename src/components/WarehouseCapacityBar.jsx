"use client";

import React from "react";
import { formatIndianNumber } from "@/lib/format";

export default function WarehouseCapacityBar({
  warehouse,
  compact = false,
  onSelect,
  isSelected = false,
}) {
  const {
    name,
    code,
    manager,
    occupancyPct,
    totalOccupiedMt,
    capacityMt,
    availableMt,
    isLowStock,
    isNearCapacity,
    temperatureC,
    humidityPct,
    cropBreakdown = {},
    agingLotsCount = 0,
    pendingAssayCount = 0,
  } = warehouse;

  const barColor = isNearCapacity
    ? "bg-rose-500"
    : isLowStock
    ? "bg-amber-500"
    : "bg-emerald-600";

  const statusPill = isNearCapacity
    ? { label: "Near Full", cls: "bg-rose-50 text-rose-700 border-rose-200" }
    : isLowStock
    ? { label: "Low Stock", cls: "bg-amber-50 text-amber-800 border-amber-200" }
    : { label: "Optimal", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" };

  return (
    <div
      onClick={onSelect ? () => onSelect(warehouse) : undefined}
      className={`rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${
        onSelect ? "cursor-pointer hover:border-emerald-300" : ""
      } ${
        isSelected
          ? "border-emerald-600 ring-2 ring-emerald-100"
          : "border-slate-200/90"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-bold text-slate-900">{name}</h3>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
              {code}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Mgr: {manager}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusPill.cls}`}
        >
          {statusPill.label}
        </span>
      </div>

      <div className="mt-3.5">
        <div className="flex items-baseline justify-between text-xs">
          <span className="tabular-nums font-bold text-slate-900">
            {formatIndianNumber(totalOccupiedMt)} MT
          </span>
          <span className="tabular-nums text-slate-500">
            {occupancyPct}% of {formatIndianNumber(capacityMt)} MT
          </span>
        </div>
        <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${Math.min(100, occupancyPct)}%` }}
          />
        </div>
      </div>

      {!compact && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
            {["Onion", "Soybean", "Paddy"].map((crop) => (
              <div key={crop} className="rounded-lg bg-slate-50 px-2 py-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {crop}
                </p>
                <p className="tabular-nums mt-0.5 text-xs font-bold text-slate-900">
                  {formatIndianNumber(Math.round(cropBreakdown[crop] || 0))} MT
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="tabular-nums">
              Free: <strong className="text-slate-800">{formatIndianNumber(availableMt)} MT</strong>
            </span>
            <span className="tabular-nums">
              {temperatureC}°C · {humidityPct}% RH
            </span>
            {(agingLotsCount > 0 || pendingAssayCount > 0) && (
              <div className="flex w-full items-center gap-2 pt-1">
                {agingLotsCount > 0 && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                    {agingLotsCount} aging
                  </span>
                )}
                {pendingAssayCount > 0 && (
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    {pendingAssayCount} pending assay
                  </span>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
