"use client";

import React, { useState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";

const SAMPLE_SLIPS = [
  "Ramesh Patil, Shirur, 42 bags onion ~2.1MT, moisture 11%, Grade A, ₹1850/q",
  "Sandeep Shinde, Ausa Latur, 180 bags soybean 9MT, moisture 10.2%, FM 0.8%, Grade A, Rs 4650/q, 9822110044",
  "Lata Kadam, Igatpuri Nashik, 120 bags Indrayani paddy ~6 MT, moisture 13.1%, Grade B, ₹2340/quintal",
];

export default function SlipDigitizer({ onExtract }) {
  const [text, setText] = useState(SAMPLE_SLIPS[0]);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");

  async function handleParse() {
    setError("");
    if (!text.trim() || text.trim().length < 5) {
      setError("Paste a weighment slip or register note first.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/ai/parse-slip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to parse slip.");
      }
      setMeta({ source: json.source, model: json.model, note: json.note });
      onExtract?.(json.data, json);
    } catch (err) {
      setError(err.message || "Unable to digitize slip.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 p-5 shadow-[0_1px_2px_rgba(6,78,59,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              AI Slip &amp; Register Digitizer
            </h2>
            <p className="text-xs text-slate-600">
              Paste raw SMS, weighbridge slip, or register notes to auto-fill the form
            </p>
          </div>
        </div>
        {meta && (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              meta.source === "gemini"
                ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                : "border-amber-300 bg-amber-100 text-amber-800"
            }`}
          >
            {meta.source === "gemini" ? "Gemini Live" : "Local Parser"}
          </span>
        )}
      </div>

      {/* Quick sample pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-slate-500">Samples:</span>
        {["Onion (Shirur)", "Soybean (Latur)", "Paddy (Nashik)"].map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              setText(SAMPLE_SLIPS[i]);
              setError("");
            }}
            className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            {label}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (error) setError("");
        }}
        rows={3}
        placeholder="e.g., Ramesh Patil, Shirur, 42 bags onion ~2.1MT, moisture 11%, Grade A, ₹1850/q"
        aria-label="Raw weighment slip text"
        className="mt-3 w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
      />

      {error && (
        <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-slate-500">
          {meta?.note || "Auto-converts ₹/quintal → ₹/MT and estimates weight from bags."}
        </p>
        <button
          type="button"
          onClick={handleParse}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Extracting...
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              Parse &amp; Auto-Fill Form
            </>
          )}
        </button>
      </div>
    </div>
  );
}
