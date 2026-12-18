"use client";

import React from "react";

export default function FormField({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  error,
  hint,
  required = false,
  disabled = false,
  options = [],
  rows = 3,
  min,
  max,
  step,
  suffix,
  className = "",
}) {
  const inputId = `field-${name}`;
  const baseClass = `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    error
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
      : "border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:ring-emerald-100"
  } ${disabled ? "cursor-not-allowed bg-slate-50 text-slate-500" : ""}`;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="flex items-center gap-1 text-xs font-semibold text-slate-700"
        >
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {type === "select" ? (
        <select
          id={inputId}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={`${baseClass} pr-8`}
        >
          {options.map((opt) => {
            const optVal = typeof opt === "object" ? opt.value : opt;
            const optLabel = typeof opt === "object" ? opt.label : opt;
            return (
              <option key={optVal} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>
      ) : type === "textarea" ? (
        <textarea
          id={inputId}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={baseClass}
        />
      ) : (
        <div className="relative">
          <input
            id={inputId}
            name={name}
            type={type}
            value={value ?? ""}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            min={min}
            max={max}
            step={step}
            aria-invalid={Boolean(error)}
            className={`${baseClass} ${suffix ? "pr-12" : ""}`}
          />
          {suffix && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-slate-400">
              {suffix}
            </span>
          )}
        </div>
      )}

      {error ? (
        <p className="text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}
