"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";
import {
  computeQualityAssessment,
  formatINR,
} from "@/lib/format";
import { QUALITY_STANDARDS } from "@/lib/seedData";
import KpiCard from "@/components/KpiCard";
import LotTable from "@/components/LotTable";
import Modal from "@/components/Modal";
import FormField from "@/components/FormField";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function QualityPage() {
  const { lots, loading, mutating, updateLot } = useProcurement();
  const [tab, setTab] = useState("pending");
  const [selectedLot, setSelectedLot] = useState(null);
  const [assayForm, setAssayForm] = useState({
    moisturePct: "",
    foreignMatterPct: "",
    grade: "A",
    assayNotes: "",
    applySuggestedRate: true,
  });

  const stats = useMemo(() => {
    const pending = lots.filter((l) => l.assayStatus === "Pending");
    const passed = lots.filter((l) => l.assayStatus === "Passed");
    const conditional = lots.filter((l) => l.assayStatus === "Conditional");
    const rejected = lots.filter((l) => l.assayStatus === "Rejected");
    const avgMoisture =
      lots.length > 0
        ? lots.reduce((s, l) => s + Number(l.moisturePct || 0), 0) / lots.length
        : 0;
    return {
      pending: pending.length,
      passed: passed.length,
      conditional: conditional.length,
      rejected: rejected.length,
      avgMoisture: avgMoisture.toFixed(1),
    };
  }, [lots]);

  const displayedLots = useMemo(() => {
    if (tab === "pending") return lots.filter((l) => l.assayStatus === "Pending");
    if (tab === "alerts")
      return lots.filter(
        (l) => l.assayStatus === "Conditional" || l.assayStatus === "Rejected"
      );
    if (tab === "passed") return lots.filter((l) => l.assayStatus === "Passed");
    return lots;
  }, [lots, tab]);

  const liveAssessment = useMemo(() => {
    if (!selectedLot) return null;
    return computeQualityAssessment({
      crop: selectedLot.crop,
      moisturePct: assayForm.moisturePct,
      foreignMatterPct: assayForm.foreignMatterPct,
      grade: assayForm.grade,
      baseRatePerMt: selectedLot.expectedRatePerMt,
    });
  }, [selectedLot, assayForm]);

  function openAssay(lot) {
    setSelectedLot(lot);
    setAssayForm({
      moisturePct: String(lot.moisturePct ?? ""),
      foreignMatterPct: String(lot.foreignMatterPct ?? "0.8"),
      grade: lot.grade || "A",
      assayNotes: lot.assayNotes || "",
      applySuggestedRate: true,
    });
  }

  async function handleSaveAssay(e) {
    e.preventDefault();
    if (!selectedLot || !liveAssessment) return;
    const nextRate = assayForm.applySuggestedRate
      ? liveAssessment.suggestedRatePerMt
      : selectedLot.finalRatePerMt;

    await updateLot(
      selectedLot.id,
      {
        moisturePct: Number(assayForm.moisturePct),
        foreignMatterPct: Number(assayForm.foreignMatterPct),
        grade: assayForm.grade,
        assayStatus: liveAssessment.assayStatus,
        finalRatePerMt: nextRate,
        assayNotes: assayForm.assayNotes.trim(),
      },
      `Assay saved for ${selectedLot.id} (${liveAssessment.assayStatus})`
    );
    setSelectedLot(null);
  }

  if (loading && lots.length === 0) {
    return <LoadingSpinner label="Loading quality assay queue..." />;
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Awaiting Assaying"
          value={stats.pending}
          subtext="Samples queued for lab check"
          icon={FlaskConical}
          accent="amber"
          trend={stats.pending > 0 ? "Action queue" : "All clear"}
          trendType={stats.pending > 0 ? "warning" : "positive"}
        />
        <KpiCard
          label="Passed Lots"
          value={stats.passed}
          subtext="Safe for warehouse stacking"
          icon={CheckCircle2}
          accent="emerald"
        />
        <KpiCard
          label="Conditional / Rejected"
          value={stats.conditional + stats.rejected}
          subtext={`${stats.rejected} held for drying`}
          icon={ShieldAlert}
          accent="rose"
          trend={stats.rejected > 0 ? `${stats.rejected} Reject` : "No holds"}
          trendType={stats.rejected > 0 ? "negative" : "positive"}
        />
        <KpiCard
          label="Avg Lot Moisture"
          value={`${stats.avgMoisture}%`}
          subtext="Across Soybean, Paddy & Onion"
          icon={AlertTriangle}
          accent="sky"
        />
      </section>

      {/* Crop Standards Reference Strip */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {Object.entries(QUALITY_STANDARDS).map(([crop, std]) => (
          <div
            key={crop}
            className="flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5"
          >
            <div>
              <StatusBadge value={crop} showDot={false} size="xs" />
              <p className="mt-1.5 text-xs text-slate-600">
                Benchmark: <strong className="tabular-nums">{formatINR(std.benchmarkRatePerMt)}/MT</strong>
              </p>
            </div>
            <div className="tabular-nums text-right text-xs text-slate-600">
              <p>
                Max Moisture: <strong className="text-slate-900">{std.maxMoisture}%</strong>
              </p>
              <p className="mt-0.5">
                Max FM: <strong className="text-slate-900">{std.maxForeignMatter}%</strong>
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: "pending", label: `Awaiting Grading (${stats.pending})` },
            {
              id: "alerts",
              label: `Conditional / Hold (${stats.conditional + stats.rejected})`,
            },
            { id: "passed", label: `Passed (${stats.passed})` },
            { id: "all", label: `All Lots (${lots.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === item.id
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <LotTable
        lots={displayedLots}
        columns={["id", "farmer", "crop", "warehouse", "weight", "quality", "value"]}
        emptyTitle="No lots in this assaying view"
        emptyDescription="Switch tabs above to inspect other quality states."
        renderActions={(lot) => (
          <div className="flex items-center gap-2">
            <StatusBadge value={lot.assayStatus} size="xs" />
            <button
              type="button"
              onClick={() => openAssay(lot)}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              {lot.assayStatus === "Pending" ? "Grade Lot" : "Re-assay"}
            </button>
          </div>
        )}
      />

      {/* Assay Modal */}
      <Modal
        isOpen={Boolean(selectedLot)}
        onClose={() => setSelectedLot(null)}
        title={`Quality Assay — ${selectedLot?.id || ""}`}
        subtitle={
          selectedLot
            ? `${selectedLot.crop} · ${selectedLot.farmerName} · Base Rate ${formatINR(selectedLot.expectedRatePerMt)}/MT`
            : ""
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSelectedLot(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="assay-form"
              disabled={mutating}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Save Assay Result
            </button>
          </>
        }
      >
        {selectedLot && liveAssessment && (
          <form id="assay-form" onSubmit={handleSaveAssay} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Moisture %"
                name="moisturePct"
                type="number"
                step="0.1"
                min="0"
                max="60"
                required
                value={assayForm.moisturePct}
                onChange={(e) =>
                  setAssayForm((p) => ({ ...p, moisturePct: e.target.value }))
                }
                suffix="%"
                hint={`Max safe: ${liveAssessment.standard.maxMoisture}%`}
              />
              <FormField
                label="Foreign Matter %"
                name="foreignMatterPct"
                type="number"
                step="0.1"
                min="0"
                max="30"
                required
                value={assayForm.foreignMatterPct}
                onChange={(e) =>
                  setAssayForm((p) => ({
                    ...p,
                    foreignMatterPct: e.target.value,
                  }))
                }
                suffix="%"
                hint={`Max safe: ${liveAssessment.standard.maxForeignMatter}%`}
              />
              <FormField
                label="Assigned Grade"
                name="grade"
                type="select"
                required
                value={assayForm.grade}
                onChange={(e) =>
                  setAssayForm((p) => ({ ...p, grade: e.target.value }))
                }
                options={[
                  { value: "A", label: "Grade A (Premium)" },
                  { value: "B", label: "Grade B (FAQ)" },
                  { value: "C", label: "Grade C (Sub-FAQ)" },
                ]}
              />
            </div>

            {/* Live Pass/Reject & Pricing Adjustment Panel */}
            <div
              className={`rounded-2xl border p-4 ${
                liveAssessment.assayStatus === "Rejected"
                  ? "border-rose-200 bg-rose-50"
                  : liveAssessment.assayStatus === "Conditional"
                  ? "border-amber-200 bg-amber-50"
                  : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Decision:
                  </span>
                  <StatusBadge value={liveAssessment.assayStatus} />
                </div>

                <div className="flex items-center gap-1.5 text-sm font-extrabold">
                  {liveAssessment.deltaPerMt >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-rose-700" />
                  )}
                  <span className="tabular-nums text-slate-900">
                    {formatINR(liveAssessment.suggestedRatePerMt)}/MT
                  </span>
                  <span
                    className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      liveAssessment.adjustmentPct >= 0
                        ? "bg-emerald-200/80 text-emerald-900"
                        : "bg-rose-200/80 text-rose-900"
                    }`}
                  >
                    {liveAssessment.adjustmentPct > 0 ? "+" : ""}
                    {liveAssessment.adjustmentPct}%
                  </span>
                </div>
              </div>

              <ul className="mt-3 space-y-1 text-xs text-slate-700">
                {liveAssessment.reasons.map((reason, idx) => (
                  <li key={idx}>• {reason}</li>
                ))}
              </ul>

              <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={assayForm.applySuggestedRate}
                  onChange={(e) =>
                    setAssayForm((p) => ({
                      ...p,
                      applySuggestedRate: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Apply suggested rate ({formatINR(liveAssessment.suggestedRatePerMt)}/MT) to lot ledger
              </label>
            </div>

            <FormField
              label="Assayer Remarks"
              name="assayNotes"
              type="textarea"
              rows={2}
              value={assayForm.assayNotes}
              onChange={(e) =>
                setAssayForm((p) => ({ ...p, assayNotes: e.target.value }))
              }
              placeholder="Curing observations, broken grain %, drying recommendation..."
            />
          </form>
        )}
      </Modal>
    </div>
  );
}
