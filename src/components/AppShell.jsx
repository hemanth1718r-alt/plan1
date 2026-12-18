"use client";

import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import ToastContainer from "./ToastContainer";
import ErrorBanner from "./ErrorBanner";
import { useProcurement } from "@/context/ProcurementContext";

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toasts, dismissToast, error, setError, fetchLots } = useProcurement();

  return (
    <div className="flex min-h-screen bg-[#f5f7f6]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenSidebar={() => setSidebarOpen(true)} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {error && (
            <div className="mb-5">
              <ErrorBanner
                message={error}
                onRetry={() => fetchLots({ syncLocal: false })}
                onDismiss={() => setError(null)}
              />
            </div>
          )}
          {children}
        </main>

        <footer className="border-t border-slate-200/70 bg-white/60 px-4 py-3 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          MAHAFPC — Maharashtra Farmer Producer Company · Digital Procurement &amp; 1,00,000 MT Warehouse Network
        </footer>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
