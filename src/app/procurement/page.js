"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useProcurement } from "@/context/ProcurementContext";
import { CROPS, LOT_STATUSES, QUALITY_STANDARDS } from "@/lib/seedData";
import { formatDate, formatINR, getProcurementValue } from "@/lib/format";
import SlipDigitizer from "@/components/SlipDigitizer";
import FormField from "@/components/FormField";
import LotTable from "@/components/LotTable";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/StatusBadge";
import LoadingSpinner from "@/components/LoadingSpinner";

const EMPTY_FORM = {
  farmerName: "",
  farmerPhone: "",
  fpcVillage: "",
  crop: "Onion",
  warehouseId: "WH-PUN",
  weightUnit: "MT",
  weightInput: "",
  bags: "",
  expectedRatePerMt: "18500",
  moisturePct: "",
  foreignMatterPct: "",
  grade: "",
  status: "Procured",
  notes: "",
};

function validateForm(form) {
  const errs = {};
  if (!form.farmerName.trim()) {
    errs.farmerName = "Enter the farmer's full name.";
  }
  if (!form.fpcVillage.trim()) {
    errs.fpcVillage = "Enter the FPC or village name.";
  }
  if (form.farmerPhone && !/^[6-9]\d{9}$/.test(form.farmerPhone.trim())) {
    errs.farmerPhone = "Enter a valid 10-digit Indian mobile number.";
  }
  const rawWeight = Number(form.weightInput);
  if (!form.weightInput || !Number.isFinite(rawWeight) || rawWeight <= 0) {
    errs.weightInput = `Enter a positive weight in ${form.weightUnit}.`;
  }
  const rate = Number(form.expectedRatePerMt);
  if (!form.expectedRatePerMt || !Number.isFinite(rate) || rate < 1000) {
    errs.expectedRatePerMt = "Enter a realistic rate per MT (min ₹1,000).";
  }
  const moist = Number(form.moisturePct);
  if (
    form.moisturePct !== "" &&
    (!Number.isFinite(moist) || moist < 0 || moist > 60)
  ) {
    errs.moisturePct = "Moisture % must be between 0 and 60.";
  }
  return errs;
}

export default function ProcurementPage() {
  const {
    lots,
    warehouses,
    loading,
    mutating,
    createLot,
    updateLot,
    deleteLot,
    showToast,
  } = useProcurement();

  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [search, setSearch] = useState("");
  const [cropFilter, setCropFilter] = useState("All");
  const [aiHighlight, setAiHighlight] = useState(false);

  // Modals
  const [viewLot, setViewLot] = useState(null);
  const [editLot, setEditLot] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const weightMtPreview = useMemo(() => {
    const val = Number(form.weightInput) || 0;
    return form.weightUnit === "Quintals"
      ? Math.round((val / 10) * 100) / 100
      : Math.round(val * 100) / 100;
  }, [form.weightInput, form.weightUnit]);

  const estimatedTotalValue = useMemo(() => {
    return Math.round(weightMtPreview * (Number(form.expectedRatePerMt) || 0));
  }, [weightMtPreview, form.expectedRatePerMt]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "crop" && !prev.expectedRatePerMt) {
        next.expectedRatePerMt = String(
          QUALITY_STANDARDS[value]?.benchmarkRatePerMt || 20000
        );
      }
      return next;
    });
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function handleAiExtract(data, meta) {
    setForm((prev) => ({
      ...prev,
      farmerName: data.farmerName || prev.farmerName,
      farmerPhone: data.farmerPhone || prev.farmerPhone,
      fpcVillage: data.fpcVillage || prev.fpcVillage,
      crop: data.crop || prev.crop,
      warehouseId: data.warehouseId || prev.warehouseId,
      weightUnit: "MT",
      weightInput: data.weightMt !== "" && data.weightMt !== null ? String(data.weightMt) : prev.weightInput,
      bags: data.bags !== "" && data.bags !== null ? String(data.bags) : prev.bags,
      expectedRatePerMt:
        data.expectedRatePerMt !== "" && data.expectedRatePerMt !== null
          ? String(data.expectedRatePerMt)
          : String(QUALITY_STANDARDS[data.crop || prev.crop]?.benchmarkRatePerMt || 18500),
      moisturePct:
        data.moisturePct !== "" && data.moisturePct !== null ? String(data.moisturePct) : prev.moisturePct,
      foreignMatterPct:
        data.foreignMatterPct !== "" && data.foreignMatterPct !== null
          ? String(data.foreignMatterPct)
          : prev.foreignMatterPct,
      grade: data.grade || prev.grade,
      notes: data.notes || prev.notes,
    }));
    setFormErrors({});
    setAiHighlight(true);
    setTimeout(() => setAiHighlight(false), 2600);
    showToast({
      title:
        meta?.source === "gemini"
          ? "Form auto-filled by Gemini AI"
          : "Form auto-filled (local parser)",
      description: `Review fields and click Record Lot to save.`,
      type: "success",
    });
  }

  async function handleSubmit(e, forcedStatus) {
    e?.preventDefault();
    const errs = validateForm(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    const payload = {
      farmerName: form.farmerName.trim(),
      farmerPhone: form.farmerPhone.trim(),
      fpcVillage: form.fpcVillage.trim(),
      crop: form.crop,
      warehouseId: form.warehouseId,
      weightMt: weightMtPreview,
      bags: form.bags ? Number(form.bags) : undefined,
      expectedRatePerMt: Number(form.expectedRatePerMt),
      moisturePct: form.moisturePct === "" ? 0 : Number(form.moisturePct),
      foreignMatterPct: form.foreignMatterPct === "" ? 0 : Number(form.foreignMatterPct),
      grade: form.grade || null,
      status: forcedStatus || form.status,
      notes: form.notes.trim(),
    };

    try {
      await createLot(payload);
      setForm({
        ...EMPTY_FORM,
        crop: form.crop,
        warehouseId: form.warehouseId,
        expectedRatePerMt: String(
          QUALITY_STANDARDS[form.crop]?.benchmarkRatePerMt || 18500
        ),
      });
      setFormErrors({});
    } catch {
      // handled in context toast
    }
  }

  function openEdit(lot) {
    setEditLot(lot);
    setEditForm({
      farmerName: lot.farmerName,
      fpcVillage: lot.fpcVillage,
      warehouseId: lot.warehouseId,
      weightMt: String(lot.weightMt),
      expectedRatePerMt: String(lot.expectedRatePerMt),
      moisturePct: String(lot.moisturePct),
      status: lot.status,
      notes: lot.notes || "",
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editLot) return;
    await updateLot(
      editLot.id,
      {
        farmerName: editForm.farmerName,
        fpcVillage: editForm.fpcVillage,
        warehouseId: editForm.warehouseId,
        weightMt: Number(editForm.weightMt),
        expectedRatePerMt: Number(editForm.expectedRatePerMt),
        moisturePct: Number(editForm.moisturePct),
        status: editForm.status,
        notes: editForm.notes,
      },
      `Updated lot ${editLot.id}`
    );
    setEditLot(null);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    await deleteLot(deleteTarget.id);
    setDeleteTarget(null);
  }

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      if (cropFilter !== "All" && lot.crop !== cropFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          lot.id.toLowerCase().includes(q) ||
          lot.farmerName.toLowerCase().includes(q) ||
          lot.fpcVillage.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [lots, cropFilter, search]);

  if (loading && lots.length === 0) {
    return <LoadingSpinner label="Loading procurement register..." />;
  }

  return (
    <div className="space-y-6">
      {/* Top Intake Workspace: AI Digitizer + Controlled Form */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <SlipDigitizer onExtract={handleAiExtract} />

          {/* Quick guide card */}
          <div className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Lot ID &amp; Conversion Rules
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <li>
                • Auto-IDs follow{" "}
                <span className="font-mono font-semibold text-emerald-800">
                  MH-SOY / PAD / ONI-2026-XXX
                </span>
                .
              </li>
              <li>• 1 MT = 10 Quintals ≈ 20 standard 50 kg bags.</li>
              <li>
                • Save as <strong>Draft</strong> to edit or delete freely before
                weighbridge confirmation.
              </li>
            </ul>
          </div>
        </div>

        <form
          onSubmit={(e) => handleSubmit(e, "Procured")}
          noValidate
          className={`rounded-2xl border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 sm:p-6 xl:col-span-7 ${
            aiHighlight
              ? "border-emerald-500 ring-4 ring-emerald-100"
              : "border-slate-200/90"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Record New Farmer Delivery
              </h2>
              <p className="text-xs text-slate-500">
                Controlled intake form with live validation &amp; auto-generated Lot ID
              </p>
            </div>
            {aiHighlight && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Auto-filled!
              </span>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Farmer Name"
              name="farmerName"
              required
              value={form.farmerName}
              onChange={handleChange}
              placeholder="e.g., Ramesh Patil"
              error={formErrors.farmerName}
            />
            <FormField
              label="FPC / Village"
              name="fpcVillage"
              required
              value={form.fpcVillage}
              onChange={handleChange}
              placeholder="e.g., Shirur FPC, Pune"
              error={formErrors.fpcVillage}
            />
            <FormField
              label="Farmer Mobile (optional)"
              name="farmerPhone"
              type="tel"
              value={form.farmerPhone}
              onChange={handleChange}
              placeholder="9822011234"
              error={formErrors.farmerPhone}
            />
            <FormField
              label="Crop Type"
              name="crop"
              type="select"
              required
              value={form.crop}
              onChange={handleChange}
              options={CROPS}
            />
            <FormField
              label="Destination Warehouse"
              name="warehouseId"
              type="select"
              required
              value={form.warehouseId}
              onChange={handleChange}
              options={warehouses.map((w) => ({
                value: w.id,
                label: `${w.name} (${w.district})`,
              }))}
            />
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-3">
                <FormField
                  label="Weight"
                  name="weightInput"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.weightInput}
                  onChange={handleChange}
                  placeholder={form.weightUnit === "MT" ? "2.1" : "21"}
                  error={formErrors.weightInput}
                  hint={
                    form.weightInput
                      ? `= ${weightMtPreview.toFixed(2)} MT`
                      : undefined
                  }
                />
              </div>
              <div className="col-span-2">
                <FormField
                  label="Unit"
                  name="weightUnit"
                  type="select"
                  value={form.weightUnit}
                  onChange={handleChange}
                  options={["MT", "Quintals"]}
                />
              </div>
            </div>
            <FormField
              label="Expected Rate (₹ / MT)"
              name="expectedRatePerMt"
              type="number"
              min="1000"
              step="10"
              required
              value={form.expectedRatePerMt}
              onChange={handleChange}
              suffix="₹/MT"
              error={formErrors.expectedRatePerMt}
              hint={
                form.expectedRatePerMt
                  ? `₹${Math.round(Number(form.expectedRatePerMt) / 10).toLocaleString("en-IN")} / quintal`
                  : undefined
              }
            />
            <FormField
              label="Moisture %"
              name="moisturePct"
              type="number"
              step="0.1"
              min="0"
              max="60"
              value={form.moisturePct}
              onChange={handleChange}
              placeholder={`Std ≤ ${QUALITY_STANDARDS[form.crop]?.maxMoisture}%`}
              suffix="%"
              error={formErrors.moisturePct}
            />
            <FormField
              label="Bags Count (optional)"
              name="bags"
              type="number"
              min="1"
              value={form.bags}
              onChange={handleChange}
              placeholder="Auto-estimated if blank"
            />
            <FormField
              label="Preliminary Grade (optional)"
              name="grade"
              type="select"
              value={form.grade}
              onChange={handleChange}
              options={[
                { value: "", label: "Await Lab Assaying" },
                { value: "A", label: "Grade A" },
                { value: "B", label: "Grade B" },
                { value: "C", label: "Grade C" },
              ]}
            />
            <FormField
              label="Notes / Weighbridge Ref"
              name="notes"
              type="textarea"
              rows={2}
              value={form.notes}
              onChange={handleChange}
              placeholder="Vehicle number, bag condition, or SMS slip note..."
              className="sm:col-span-2"
            />
          </div>

          <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl bg-slate-50 p-3.5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Estimated Procurement Value
              </p>
              <p className="tabular-nums text-lg font-extrabold text-emerald-800">
                {formatINR(estimatedTotalValue)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={mutating}
                onClick={(e) => handleSubmit(e, "Draft")}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Save as Draft
              </button>
              <button
                type="submit"
                disabled={mutating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                {mutating ? "Saving..." : "Record Lot"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Lots Directory */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All Procurement Lots ({filteredLots.length})
            </h2>
            <p className="text-xs text-slate-500">
              View details, edit intake records, or delete Draft lots
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, farmer, FPC..."
                className="w-52 rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </div>
            <select
              value={cropFilter}
              onChange={(e) => setCropFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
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

        <LotTable
          lots={filteredLots}
          onRowClick={(lot) => setViewLot(lot)}
          renderActions={(lot) => (
            <>
              <button
                type="button"
                onClick={() => setViewLot(lot)}
                title="View lot details"
                aria-label={`View ${lot.id}`}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(lot)}
                title="Edit lot"
                aria-label={`Edit ${lot.id}`}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {lot.status === "Draft" && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(lot)}
                  title="Delete draft lot"
                  aria-label={`Delete draft ${lot.id}`}
                  className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          )}
        />
      </section>

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewLot)}
        onClose={() => setViewLot(null)}
        title={viewLot?.id || ""}
        subtitle={
          viewLot ? `${viewLot.farmerName} · ${viewLot.fpcVillage}` : ""
        }
        footer={
          <button
            type="button"
            onClick={() => setViewLot(null)}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Close
          </button>
        }
      >
        {viewLot && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge value={viewLot.crop} showDot={false} />
              <StatusBadge value={viewLot.status} />
              <StatusBadge value={viewLot.assayStatus} prefix="Assay:" />
              {viewLot.grade && (
                <StatusBadge value={viewLot.grade} prefix="Grade" showDot={false} />
              )}
              <StatusBadge value={viewLot.payoutStatus} prefix="Payout:" />
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">Warehouse</dt>
                <dd className="mt-0.5 font-bold text-slate-900">
                  {viewLot.warehouseName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Quantity</dt>
                <dd className="tabular-nums mt-0.5 font-bold text-slate-900">
                  {viewLot.weightMt} MT ({viewLot.bags} bags)
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Procured Date</dt>
                <dd className="mt-0.5 font-bold text-slate-900">
                  {formatDate(viewLot.procuredDate)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Moisture / FM</dt>
                <dd className="tabular-nums mt-0.5 font-bold text-slate-900">
                  {viewLot.moisturePct}% / {viewLot.foreignMatterPct}%
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Final Rate</dt>
                <dd className="tabular-nums mt-0.5 font-bold text-slate-900">
                  {formatINR(viewLot.finalRatePerMt)}/MT
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Total Value</dt>
                <dd className="tabular-nums mt-0.5 font-bold text-emerald-800">
                  {formatINR(getProcurementValue(viewLot))}
                </dd>
              </div>
            </dl>

            {viewLot.farmerPhone && (
              <p className="text-xs text-slate-600">
                <strong>Phone:</strong> {viewLot.farmerPhone}
              </p>
            )}
            {viewLot.assayNotes && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                <strong>Lab Assay Notes:</strong> {viewLot.assayNotes}
              </div>
            )}
            {viewLot.notes && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                <strong>Intake Notes:</strong> {viewLot.notes}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editLot)}
        onClose={() => setEditLot(null)}
        title={`Edit ${editLot?.id || ""}`}
        subtitle="Update status, weight, expected rate, moisture or notes"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditLot(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-lot-form"
              disabled={mutating}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Save Changes
            </button>
          </>
        }
      >
        {editLot && (
          <form
            id="edit-lot-form"
            onSubmit={handleSaveEdit}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <FormField
              label="Farmer Name"
              name="farmerName"
              value={editForm.farmerName}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, farmerName: e.target.value }))
              }
            />
            <FormField
              label="FPC / Village"
              name="fpcVillage"
              value={editForm.fpcVillage}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, fpcVillage: e.target.value }))
              }
            />
            <FormField
              label="Lifecycle Status"
              name="status"
              type="select"
              value={editForm.status}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, status: e.target.value }))
              }
              options={LOT_STATUSES}
            />
            <FormField
              label="Warehouse"
              name="warehouseId"
              type="select"
              value={editForm.warehouseId}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, warehouseId: e.target.value }))
              }
              options={warehouses.map((w) => ({ value: w.id, label: w.name }))}
            />
            <FormField
              label="Weight (MT)"
              name="weightMt"
              type="number"
              step="0.01"
              value={editForm.weightMt}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, weightMt: e.target.value }))
              }
            />
            <FormField
              label="Moisture %"
              name="moisturePct"
              type="number"
              step="0.1"
              value={editForm.moisturePct}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, moisturePct: e.target.value }))
              }
            />
            <FormField
              label="Expected Rate (₹/MT)"
              name="expectedRatePerMt"
              type="number"
              value={editForm.expectedRatePerMt}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, expectedRatePerMt: e.target.value }))
              }
              className="sm:col-span-2"
            />
            <FormField
              label="Notes"
              name="notes"
              type="textarea"
              rows={2}
              value={editForm.notes}
              onChange={(e) =>
                setEditForm((p) => ({ ...p, notes: e.target.value }))
              }
              className="sm:col-span-2"
            />
          </form>
        )}
      </Modal>

      {/* Delete Draft Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Draft Lot?"
        subtitle={
          deleteTarget
            ? `Permanently remove ${deleteTarget.id} (${deleteTarget.farmerName})`
            : ""
        }
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Keep Draft
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={mutating}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              Delete Draft
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This removes the unconfirmed draft entry from the server store and local
          session. Active procured or stored lots cannot be deleted.
        </p>
      </Modal>
    </div>
  );
}
