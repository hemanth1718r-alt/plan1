# MAHAFPC — End-to-End Procurement & Warehouse Management System

A responsive full-stack web application built with **Next.js (App Router)**, **React**, **Tailwind CSS**, and the **Google Gemini API** (`@google/genai`) to help **MAHAFPC** manage procurement intake, quality assaying, regional warehouse inventory, buyer sales, and farmer payouts at a **1,00,000 MT** network scale.

## Features

- **Dashboard (`/`)**: Live KPIs (Total Procured MT, Network Occupancy %, Pending Farmer Payouts ₹, Average Quality Grade), operational alerts, regional warehouse snapshot, filterable recent activity table, and embedded **AI Executive & Pricing Brief**.
- **Procurement Intake (`/procurement`)**: Controlled form with validation, MT/Quintals toggle, auto-generated unique Lot IDs (`MH-SOY/PAD/ONI-2026-XXX`), full CRUD (create, view details, edit, delete draft lots), and embedded **AI Slip & Register Digitizer** to auto-fill messy SMS/weighment notes.
- **Quality Assaying (`/quality`)**: Queue of ungraded lots, moisture & foreign matter checks, Grade A/B/C assignment, live Pass/Conditional/Reject decisions, and automatic price adjustment suggestions.
- **Warehouse Inventory (`/inventory`)**: Regional hub cards (`Pune Central`, `Nashik Hub`, `Latur Storage`) with capacity progress bars, crop breakdowns, aging alerts, hub transfers, and lifecycle progression (`Procured → In Transit → Stored → Dispatched → Sold`).
- **Sales & Payouts (`/finance`)**: Buyer sales recording with live gross margin calculation, farmer payout status tracking (`Pending` / `Paid`) with NEFT/RTGS references, and CSV ledger export.

## Setup & Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment (optional for local testing)**
   Copy `.env.example` to `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ```
   > If `GEMINI_API_KEY` is omitted, the app runs seamlessly using built-in deterministic fallback parsing and live executive brief generation, clearly labeled in the UI.

3. **Run development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Production build**
   ```bash
   npm run build
   npm start
   ```

## Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) under **Project Settings → Environment Variables**.
4. Click **Deploy**.
