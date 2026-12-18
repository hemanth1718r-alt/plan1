"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, ArrowRightLeft, PackageCheck } from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";
import {
  CROPS,
  LOT_STATUSES,
  NETWORK_CAPACITY_TARGET_MT,
} from "@/lib/seedData";
import { formatIndianNumber } from "@/lib/format";
import WarehouseCapacityBar from "@/components/WarehouseCapacityBar";
import LotTable from "@/components/LotTable";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";

const FLOW_ORDER = ["Procured", "In Transit", "Stored", "Dispatched", "Sold"];

function getNextStatus(current) {
  if (current === "Draft") return "Procured";
  const idx = FLOW_ORDER.indexOf(current);
  if (idx === -1 || idx === FLOW_ORDER.length - 1) return null;
  return FLOW_ORDER[idx + 1];
}

export default function InventoryPage() {
  const { lots, warehouses, warehouseStats, loading, mutating, updateLot } =
    useProcurement();

  const [selectedWhId, setSelectedWhId] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [cropFilter, setCropFilter] = useState("All");
  const [transferLot, setTransferLot] = useState(null);
  const [targetWhId, setTargetWhId] = useState("");
  const [targetStatus, setTargetStatus] = useState("");

  const networkTotals = useMemo(() => {
    const occupied = warehouseStats.reduce((s, w) => s + w.totalOccupiedMt, 0);
    const inTransit = warehouseStats.reduce((s, w) => s + w.inTransitMt, 0);
    const pct = Math.min(100, (occupied / NETWORK_CAPACITY_TARGET_MT) * 100);
    return {
      occupied: Math.round(occupied),
      available: Math.max(0, NETWORK_CAPACITY_TARGET_MT - Math.round(occupied)),
      inTransit: Math.round(inTransit * 10) / 10,
      pct: Math.round(pct * 10) / 10,
    };
  }, [warehouseStats]);

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      if (selectedWhId !== "All" && lot.warehouseId !== selectedWhId) return false;
      if (statusFilter !== "All" && lot.status !== statusFilter) return false;
      if (cropFilter !== "All" && lot.crop !== cropFilter) return false;
      return true;
    });
  }, [lots, selectedWhId, statusFilter, cropFilter]);

  function openTransfer(lot) {
    setTransferLot(lot);
    setTargetWhId(lot.warehouseId);
    setTargetStatus(lot.status);
  }

  async function handleSaveTransfer(e) {
    e.preventDefault();
    if (!transferLot) return;
    await updateLot(
      transferLot.id,
      { warehouseId: targetWhId, status: targetStatus },
      `Updated logistics for ${transferLot.id}`
    );
    setTransferLot(null);
  }

  if (loading && lots.length === 0) {
    return <LoadingSpinner label="Loading warehouse stock ledger..." />;
  }

  return (
    <div className="space-y-6">
      {/* 1,00,000 MT Network Goal Banner */}
      <section className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              MAHAFPC 1,00,000 MT Scale Model
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
              {formatIndianNumber(networkTotals.occupied)} MT occupied across 3 regional hubs
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {formatIndianNumber(networkTotals.available)} MT free capacity ·{" "}
              {networkTotals.inTransit} MT currently in transit
            </p>
          </div>
          <span className="tabular-nums rounded-full bg-emerald-100 px-3 py-1 text-sm font-extrabold text-emerald-800">
            {networkTotals.pct}% Full
          </span>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-700 via-emerald-500 to-teal-400 transition-all duration-500"
            style={{ width: `${networkTotals.pct}%` }}
          />
        </div>
      </section>

      {/* Warehouse Cards (Click to filter) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {warehouseStats.map((wh) => (
          <WarehouseCapacityBar
            key={wh.id}
            warehouse={wh}
            isSelected={selectedWhId === wh.id}
            onSelect={(w) =>
              setSelectedWhId((prev) => (prev === w.id ? "All" : w.id))
            }
          />
        ))}
      </section>

      {/* Lifecycle Filter Chips */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {["All", ...LOT_STATUSES].map((status) => {
              const count =
                status === "All"
                  ? lots.length
                  : lots.filter((l) => l.status === status).length;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === status
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800"
                  }`}
                >
                  {status}
                  <span
                    className={`tabular-nums rounded-full px-1.5 py-0.2 text-[10px] ${
                      statusFilter === status
                        ? "bg-emerald-500/40 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {selectedWhId !== "All" && (
              <button
                type="button"
                onClick={() => setSelectedWhId("All")}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
              >
                Hub: {warehouses.find((w) => w.id === selectedWhId)?.name} ×
              </button>
            )}
            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="All">All Crops</option>
              {CROPS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Workflow legend */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-[11px] font-medium text-slate-500">
          <PackageCheck className="h-4 w-4 text-emerald-600" />
          <span className="font-semibold text-slate-700">Stock Flow:</span>
          {FLOW_ORDER.map((step, idx) => (
            <React.Fragment key={step}>
              <StatusBadge value={step} size="xs" />
              {idx < FLOW_ORDER.length - 1 && (
                <ArrowRight className="h-3 w-3 text-slate-300" />
              )}
            </React.Fragment>
          ))}
        </div>

        <LotTable
          lots={filteredLots}
          columns={["id", "farmer", "crop", "warehouse", "weight", "quality", "status"]}
          renderActions={(lot) => {
            const nextStatus = getNextStatus(lot.status);
            return (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openTransfer(lot)}
                  title="Update warehouse or status"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowRightLeft className="h-3 w-3" />
                  Move
                </button>
                {nextStatus && (
                  <button
                    type="button"
                    disabled={mutating}
                    onClick={() =>
                      updateLot(
                        lot.id,
                        { status: nextStatus },
                        `${lot.id} moved to ${nextStatus}`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    → {nextStatus}
                  </button>
                )}
              </div>
            );
          }}
        />
      </section>

      {/* Transfer / Status Modal */}
      <Modal
        isOpen={Boolean(transferLot)}
        onClose={() => setTransferLot(null)}
        title={`Move Lot — ${transferLot?.id || ""}`}
        subtitle="Reassign warehouse bay or update lifecycle stage"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTransferLot(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="transfer-form"
              disabled={mutating}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Update Logistics
            </button>
          </>
        }
      >
        <form id="transfer-form" onSubmit={handleSaveTransfer} className="space-y-4">
          <FormField
            label="Warehouse Location"
            name="targetWhId"
            type="select"
            value={targetWhId}
            onChange={(e) => setTargetWhId(e.target.value)}
            options={warehouses.map((w) => ({
              value: w.id,
              label: `${w.name} (${w.district})`,
            }))}
          />
          <FormField
            label="Lifecycle Status"
            name="targetStatus"
            type="select"
            value={targetStatus}
            onChange={(e) => setTargetStatus(e.target.value)}
            options={LOT_STATUSES}
          />
        </form>
      </Modal>
    </div>
  );
}
