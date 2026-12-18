"use client";

import React from "react";
import StatusBadge from "./StatusBadge";
import EmptyState from "./EmptyState";
import { formatDate, formatINR, getProcurementValue } from "@/lib/format";

export default function LotTable({
  lots = [],
  columns = [
    "id",
    "farmer",
    "crop",
    "warehouse",
    "weight",
    "quality",
    "status",
    "value",
    "payout",
  ],
  renderActions,
  onRowClick,
  emptyTitle = "No lots match your filters",
  emptyDescription = "Adjust your search or filter selections, or record a new farmer delivery.",
  emptyAction,
}) {
  if (lots.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const colConfig = {
    id: {
      header: "Lot ID",
      cell: (lot) => (
        <div className="min-w-[138px]">
          <p className="tabular-nums font-mono text-xs font-bold text-emerald-800">
            {lot.id}
          </p>
          <p className="text-[11px] text-slate-500">{formatDate(lot.procuredDate)}</p>
        </div>
      ),
    },
    farmer: {
      header: "Farmer / FPC",
      cell: (lot) => (
        <div className="min-w-[160px]">
          <p className="text-sm font-semibold text-slate-900">{lot.farmerName}</p>
          <p className="truncate text-xs text-slate-500">{lot.fpcVillage}</p>
        </div>
      ),
    },
    crop: {
      header: "Crop",
      cell: (lot) => <StatusBadge value={lot.crop} showDot={false} size="xs" />,
    },
    warehouse: {
      header: "Warehouse",
      cell: (lot) => (
        <span className="whitespace-nowrap text-xs font-medium text-slate-700">
          {lot.warehouseName}
        </span>
      ),
    },
    weight: {
      header: "Quantity",
      align: "right",
      cell: (lot) => (
        <div className="tabular-nums whitespace-nowrap text-right">
          <p className="text-sm font-semibold text-slate-900">
            {Number(lot.weightMt).toFixed(2)} MT
          </p>
          <p className="text-[11px] text-slate-500">
            {lot.bags} bags · {Math.round(Number(lot.weightMt) * 10)} qtl
          </p>
        </div>
      ),
    },
    quality: {
      header: "Quality",
      cell: (lot) => (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            {lot.grade ? (
              <StatusBadge value={lot.grade} prefix="Grade" showDot={false} size="xs" />
            ) : (
              <StatusBadge value="Pending" size="xs" />
            )}
          </div>
          <span className="tabular-nums text-[11px] text-slate-500">
            M: {lot.moisturePct}% · FM: {lot.foreignMatterPct}%
          </span>
        </div>
      ),
    },
    status: {
      header: "Lifecycle",
      cell: (lot) => <StatusBadge value={lot.status} size="xs" />,
    },
    value: {
      header: "Procurement Value",
      align: "right",
      cell: (lot) => (
        <div className="tabular-nums whitespace-nowrap text-right">
          <p className="text-sm font-semibold text-slate-900">
            {formatINR(getProcurementValue(lot))}
          </p>
          <p className="text-[11px] text-slate-500">
            {formatINR(lot.finalRatePerMt || lot.expectedRatePerMt)}/MT
          </p>
        </div>
      ),
    },
    payout: {
      header: "Payout",
      cell: (lot) => <StatusBadge value={lot.payoutStatus} size="xs" />,
    },
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="table-scroll overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {columns.map((key) => {
                const cfg = colConfig[key];
                if (!cfg) return null;
                return (
                  <th
                    key={key}
                    scope="col"
                    className={`whitespace-nowrap px-4 py-3 ${
                      cfg.align === "right" ? "text-right" : ""
                    }`}
                  >
                    {cfg.header}
                  </th>
                );
              })}
              {renderActions && (
                <th
                  scope="col"
                  className="whitespace-nowrap px-4 py-3 text-right"
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lots.map((lot) => (
              <tr
                key={lot.id}
                onClick={onRowClick ? () => onRowClick(lot) : undefined}
                className={`group ${
                  onRowClick
                    ? "cursor-pointer hover:bg-emerald-50/40"
                    : "hover:bg-slate-50/70"
                }`}
              >
                {columns.map((key) => {
                  const cfg = colConfig[key];
                  if (!cfg) return null;
                  return (
                    <td key={key} className="px-4 py-3.5 align-middle">
                      {cfg.cell(lot)}
                    </td>
                  );
                })}
                {renderActions && (
                  <td
                    className="whitespace-nowrap px-4 py-3.5 text-right align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {renderActions(lot)}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
