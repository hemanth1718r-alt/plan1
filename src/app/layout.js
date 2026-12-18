import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ProcurementProvider } from "@/context/ProcurementContext";
import AppShell from "@/components/AppShell";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata = {
  title: "MAHAFPC — Procurement & Warehouse Management System",
  description:
    "End-to-end agricultural procurement, quality assaying, regional warehouse inventory, farmer payouts, and Gemini AI operations suite for MAHAFPC.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-screen bg-[#f5f7f6] text-slate-900 antialiased">
        <ProcurementProvider>
          <AppShell>{children}</AppShell>
        </ProcurementProvider>
      </body>
    </html>
  );
}
