"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  ReceiptIndianRupee,
  TrendingUp,
} from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";
import {
  formatDate,
  formatINR,
  getGrossMargin,
  getProcurementValue,
  getSaleValue,
} from "@/lib/format";
import KpiCard from "@/components/KpiCard";
import StatusBadge from "@/components/StatusBadge";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import EmptyState from "@/components/EmptyState";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function FinancePage() {
  const { lots, loading, mutating, updateLot, showToast } = useProcurement();

  const [payoutFilter, setPayoutFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [saleLot, setSaleLot] = useState(null);
  const [saleForm, setSaleForm] = useState({
    buyerName: "",
    salePricePerMt: "",
    saleDate: new Date().toISOString().slice(0, 10),
  });

  const financials = useMemo(() => {
    const active = lots.filter((l) => l.status !== "Draft");
    const totalProcurementCost = active.reduce(
      (s, l) => s + getProcurementValue(l),
      0
    );

    const soldLots = lots.filter((l) => l.status === "Sold" && l.salePricePerMt);
    const totalRevenue = soldLots.reduce((s, l) => s + getSaleValue(l), 0);
    const soldCost = soldLots.reduce((s, l) => s + getProcurementValue(l), 0);
    const grossMargin = totalRevenue - soldCost;
    const marginPct = soldCost > 0 ? (grossMargin / soldCost) * 100 : 0;

    const pendingPayouts = lots.filter((l) => l.payoutStatus === "Pending");
    const paidPayouts = lots.filter((l) => l.payoutStatus === "Paid");

    return {
      totalProcurementCost,
      totalRevenue,
      soldCount: soldLots.length,
      grossMargin,
      marginPct: marginPct.toFixed(1),
      pendingCount: pendingPayouts.length,
      pendingAmount: pendingPayouts.reduce(
        (s, l) => s + getProcurementValue(l),
        0
      ),
      paidAmount: paidPayouts.reduce((s, l) => s + getProcurementValue(l), 0),
    };
  }, [lots]);

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      if (payoutFilter === "Sold" && lot.status !== "Sold") return false;
      if (
        (payoutFilter === "Pending" || payoutFilter === "Paid") &&
        lot.payoutStatus !== payoutFilter
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          lot.id.toLowerCase().includes(q) ||
          lot.farmerName.toLowerCase().includes(q) ||
          (lot.buyerName && lot.buyerName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [lots, payoutFilter, search]);

  const liveMarginPreview = useMemo(() => {
    if (!saleLot || !saleForm.salePricePerMt) return null;
    const cost = getProcurementValue(saleLot);
    const revenue = Math.round(
      Number(saleLot.weightMt) * Number(saleForm.salePricePerMt)
    );
    const margin = revenue - cost;
    const pct = cost > 0 ? (margin / cost) * 100 : 0;
    return { cost, revenue, margin, pct: pct.toFixed(1) };
  }, [saleLot, saleForm.salePricePerMt]);

  function openSaleModal(lot) {
    setSaleLot(lot);
    setSaleForm({
      buyerName: lot.buyerName || "",
      salePricePerMt: String(
        lot.salePricePerMt || Math.round((lot.finalRatePerMt || lot.expectedRatePerMt) * 1.12)
      ),
      saleDate: lot.saleDate || new Date().toISOString().slice(0, 10),
    });
  }

  async function handleRecordSale(e) {
    e.preventDefault();
    if (!saleLot) return;
    await updateLot(
      saleLot.id,
      {
        buyerName: saleForm.buyerName.trim(),
        salePricePerMt: Number(saleForm.salePricePerMt),
        saleDate: saleForm.saleDate,
        status: "Sold",
      },
      `Sale recorded for ${saleLot.id}`
    );
    setSaleLot(null);
  }

  async function togglePayout(lot) {
    const nextStatus = lot.payoutStatus === "Paid" ? "Pending" : "Paid";
    await updateLot(
      lot.id,
      { payoutStatus: nextStatus },
      nextStatus === "Paid"
        ? `Marked ${lot.farmerName} payout as Paid`
        : `Reverted ${lot.id} payout to Pending`
    );
  }

  function exportCsv() {
    const headers = [
      "Lot ID",
      "Farmer",
      "FPC/Village",
      "Crop",
      "Warehouse",
      "Weight (MT)",
      "Buy Rate (INR/MT)",
      "Procurement Value (INR)",
      "Buyer",
      "Sale Rate (INR/MT)",
      "Sale Revenue (INR)",
      "Gross Margin (INR)",
      "Payout Status",
      "Payout Ref",
    ];
    const rows = filteredLots.map((l) => {
      const m = getGrossMargin(l);
      return [
        l.id,
        l.farmerName,
        l.fpcVillage,
        l.crop,
        l.warehouseName,
        l.weightMt,
        l.finalRatePerMt,
        getProcurementValue(l),
        l.buyerName || "",
        l.salePricePerMt || "",
        getSaleValue(l) || "",
        m ? m.margin : "",
        l.payoutStatus,
        l.payoutRef || "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mahafpc-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast({
      title: "Ledger exported to CSV",
      description: `${filteredLots.length} rows downloaded.`,
      type: "info",
    });
  }

  if (loading && lots.length === 0) {
    return <LoadingSpinner label="Loading financial ledger..." />;
  }

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Procurement Outlay"
          value={formatINR(financials.totalProcurementCost, { compact: true })}
          subtext={`Settled: ${formatINR(financials.paidAmount, { compact: true })}`}
          icon={ReceiptIndianRupee}
          accent="slate"
        />
        <KpiCard
          label="Realized Sales"
          value={formatINR(financials.totalRevenue, { compact: true })}
          subtext={`Across ${financials.soldCount} sold lot${financials.soldCount === 1 ? "" : "s"}`}
          icon={IndianRupee}
          accent="emerald"
        />
        <KpiCard
          label="Gross Margin"
          value={formatINR(financials.grossMargin, { compact: true })}
          subtext="On realized buyer invoices"
          trend={`${financials.marginPct}% margin`}
          trendType={Number(financials.marginPct) >= 0 ? "positive" : "negative"}
          icon={TrendingUp}
          accent="sky"
        />
        <KpiCard
          label="Pending Payouts"
          value={formatINR(financials.pendingAmount, { compact: true })}
          subtext={`${financials.pendingCount} farmers awaiting transfer`}
          trend={financials.pendingCount > 0 ? "Batch due" : "Settled"}
          trendType={financials.pendingCount > 0 ? "warning" : "positive"}
          icon={Clock}
          accent="amber"
        />
      </section>

      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {["All", "Pending", "Paid", "Sold"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPayoutFilter(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                payoutFilter === item
                  ? "bg-emerald-700 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item === "All" ? `All (${lots.length})` : item}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lot, farmer, buyer..."
            className="w-52 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      {filteredLots.length === 0 ? (
        <EmptyState
          title="No ledger entries match"
          description="Try switching payout status filters or clearing search."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="table-scroll overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Lot / Farmer</th>
                  <th className="px-4 py-3">Crop / Qty</th>
                  <th className="px-4 py-3 text-right">Procurement</th>
                  <th className="px-4 py-3">Buyer / Sale</th>
                  <th className="px-4 py-3 text-right">Gross Margin</th>
                  <th className="px-4 py-3">Farmer Payout</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLots.map((lot) => {
                  const cost = getProcurementValue(lot);
                  const marginData = getGrossMargin(lot);

                  return (
                    <tr key={lot.id} className="hover:bg-slate-50/70">
                      <td className="min-w-[170px] px-4 py-3.5">
                        <p className="font-mono text-xs font-bold text-emerald-800">
                          {lot.id}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {lot.farmerName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge value={lot.crop} showDot={false} size="xs" />
                        <p className="tabular-nums mt-1 text-xs text-slate-600">
                          {lot.weightMt} MT
                        </p>
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-right">
                        <p className="font-semibold text-slate-900">
                          {formatINR(cost)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatINR(lot.finalRatePerMt)}/MT
                        </p>
                      </td>
                      <td className="min-w-[170px] px-4 py-3.5">
                        {lot.buyerName ? (
                          <>
                            <p className="text-xs font-semibold text-slate-900">
                              {lot.buyerName}
                            </p>
                            <p className="tabular-nums text-[11px] text-slate-500">
                              {lot.salePricePerMt
                                ? `${formatINR(lot.salePricePerMt)}/MT`
                                : "Invoice pending"}
                              {lot.saleDate ? ` · ${formatDate(lot.saleDate)}` : ""}
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">Unsold stock</span>
                        )}
                      </td>
                      <td className="tabular-nums whitespace-nowrap px-4 py-3.5 text-right">
                        {marginData ? (
                          <>
                            <p
                              className={`font-bold ${
                                marginData.margin >= 0
                                  ? "text-emerald-700"
                                  : "text-rose-600"
                              }`}
                            >
                              {marginData.margin >= 0 ? "+" : ""}
                              {formatINR(marginData.margin)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {marginData.marginPct.toFixed(1)}%
                            </p>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge value={lot.payoutStatus} size="xs" />
                        {lot.payoutRef && (
                          <p className="mt-1 font-mono text-[10px] text-slate-500">
                            {lot.payoutRef}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {lot.status !== "Draft" && (
                            <button
                              type="button"
                              onClick={() => openSaleModal(lot)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {lot.status === "Sold" ? "Edit Sale" : "Record Sale"}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={mutating}
                            onClick={() => togglePayout(lot)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                              lot.payoutStatus === "Pending"
                                ? "bg-emerald-700 text-white hover:bg-emerald-800"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {lot.payoutStatus === "Pending" ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Paid
                              </>
                            ) : (
                              "Set Pending"
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Buyer Sale Modal */}
      <Modal
        isOpen={Boolean(saleLot)}
        onClose={() => setSaleLot(null)}
        title={`Record Sale — ${saleLot?.id || ""}`}
        subtitle={
          saleLot
            ? `${saleLot.weightMt} MT ${saleLot.crop} · Cost ${formatINR(getProcurementValue(saleLot))}`
            : ""
        }
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSaleLot(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="sale-form"
              disabled={mutating}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Confirm Sale
            </button>
          </>
        }
      >
        {saleLot && (
          <form id="sale-form" onSubmit={handleRecordSale} className="space-y-4">
            <FormField
              label="Buyer Name"
              name="buyerName"
              required
              value={saleForm.buyerName}
              onChange={(e) =>
                setSaleForm((p) => ({ ...p, buyerName: e.target.value }))
              }
              placeholder="e.g., Sahyadri Agro Exports"
            />
            <FormField
              label="Sale Price (₹ / MT)"
              name="salePricePerMt"
              type="number"
              required
              min="1000"
              value={saleForm.salePricePerMt}
              onChange={(e) =>
                setSaleForm((p) => ({ ...p, salePricePerMt: e.target.value }))
              }
              suffix="₹/MT"
            />
            <FormField
              label="Sale Date"
              name="saleDate"
              type="date"
              required
              value={saleForm.saleDate}
              onChange={(e) =>
                setSaleForm((p) => ({ ...p, saleDate: e.target.value }))
              }
            />

            {liveMarginPreview && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  liveMarginPreview.margin >= 0
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-rose-200 bg-rose-50"
                }`}
              >
                <div className="flex justify-between">
                  <span className="text-slate-600">Revenue:</span>
                  <span className="tabular-nums font-bold text-slate-900">
                    {formatINR(liveMarginPreview.revenue)}
                  </span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-slate-600">Procurement Cost:</span>
                  <span className="tabular-nums font-semibold text-slate-700">
                    {formatINR(liveMarginPreview.cost)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-black/10 pt-2 text-sm font-extrabold">
                  <span>Gross Margin:</span>
                  <span
                    className={`tabular-nums ${
                      liveMarginPreview.margin >= 0
                        ? "text-emerald-800"
                        : "text-rose-700"
                    }`}
                  >
                    {liveMarginPreview.margin >= 0 ? "+" : ""}
                    {formatINR(liveMarginPreview.margin)} ({liveMarginPreview.pct}%)
                  </span>
                </div>
              </div>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}
