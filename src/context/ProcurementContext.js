"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { INITIAL_LOTS, INITIAL_WAREHOUSES } from "@/lib/seedData";
import { computeWarehouseStats, generateOperationalAlerts } from "@/lib/format";

const STORAGE_KEY = "mahafpc_lots_v1";
const DIRTY_KEY = "mahafpc_lots_dirty_v1";

const ProcurementContext = createContext(null);

export function ProcurementProvider({ children }) {
  const [lots, setLots] = useState([]);
  const [warehouses, setWarehouses] = useState(INITIAL_WAREHOUSES);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [filters, setFilters] = useState({
    crop: "All",
    status: "All",
    warehouseId: "All",
    search: "",
  });
  const [aiBrief, setAiBrief] = useState(null);
  const [aiBriefLoading, setAiBriefLoading] = useState(false);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = "", type = "success", duration = 4000 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, type }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  const persistToLocal = useCallback((nextLots, markDirty = true) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextLots));
      if (markDirty) {
        window.localStorage.setItem(DIRTY_KEY, "1");
      }
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, []);

  const fetchLots = useCallback(
    async ({ syncLocal = true } = {}) => {
      setLoading(true);
      setError(null);
      try {
        let localLots = null;
        let isDirty = false;
        if (syncLocal && typeof window !== "undefined") {
          try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            isDirty = window.localStorage.getItem(DIRTY_KEY) === "1";
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed) && parsed.length > 0) {
                localLots = parsed;
              }
            }
          } catch {
            localLots = null;
          }
        }

        const res = await fetch("/api/lots", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Failed to fetch lots (${res.status})`);
        }
        const data = await res.json();

        // If browser has persisted demo edits and server restarted to defaults, re-sync server
        if (isDirty && localLots) {
          const syncRes = await fetch("/api/lots", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lots: localLots }),
          });
          if (syncRes.ok) {
            const synced = await syncRes.json();
            setLots(synced.lots || localLots);
            setWarehouses(synced.warehouses || INITIAL_WAREHOUSES);
            return;
          }
        }

        setLots(data.lots || INITIAL_LOTS);
        setWarehouses(data.warehouses || INITIAL_WAREHOUSES);
        persistToLocal(data.lots || INITIAL_LOTS, false);
      } catch (err) {
        console.error("Error fetching lots:", err);
        setError(err.message || "Unable to load procurement data.");
      } finally {
        setLoading(false);
      }
    },
    [persistToLocal]
  );

  useEffect(() => {
    fetchLots({ syncLocal: true });
  }, [fetchLots]);

  const createLot = useCallback(
    async (payload) => {
      setMutating(true);
      setError(null);
      try {
        const res = await fetch("/api/lots", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to create procurement lot.");
        }
        setLots((prev) => {
          const next = [data.lot, ...prev];
          persistToLocal(next, true);
          return next;
        });
        showToast({
          title: `Lot ${data.lot.id} recorded`,
          description: `${data.lot.weightMt} MT ${data.lot.crop} from ${data.lot.farmerName}`,
          type: "success",
        });
        return data.lot;
      } catch (err) {
        setError(err.message);
        showToast({
          title: "Could not create lot",
          description: err.message,
          type: "error",
        });
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [persistToLocal, showToast]
  );

  const updateLot = useCallback(
    async (id, patch, successMessage) => {
      setMutating(true);
      setError(null);
      try {
        const res = await fetch(`/api/lots/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Failed to update lot ${id}.`);
        }
        setLots((prev) => {
          const next = prev.map((lot) => (lot.id === id ? data.lot : lot));
          persistToLocal(next, true);
          return next;
        });
        showToast({
          title: successMessage || `Updated ${id}`,
          description: `Status: ${data.lot.status}${
            data.lot.grade ? ` · Grade ${data.lot.grade}` : ""
          }`,
          type: "success",
        });
        return data.lot;
      } catch (err) {
        setError(err.message);
        showToast({
          title: "Update failed",
          description: err.message,
          type: "error",
        });
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [persistToLocal, showToast]
  );

  const deleteLot = useCallback(
    async (id) => {
      setMutating(true);
      setError(null);
      try {
        const res = await fetch(`/api/lots/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Failed to delete lot ${id}.`);
        }
        setLots((prev) => {
          const next = prev.filter((lot) => lot.id !== id);
          persistToLocal(next, true);
          return next;
        });
        showToast({
          title: `Deleted draft lot ${id}`,
          description: "The lot was removed from the procurement ledger.",
          type: "info",
        });
        return data.deleted;
      } catch (err) {
        setError(err.message);
        showToast({
          title: "Delete failed",
          description: err.message,
          type: "error",
        });
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [persistToLocal, showToast]
  );

  const resetDemoData = useCallback(async () => {
    setMutating(true);
    setError(null);
    try {
      const res = await fetch("/api/lots", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      if (!res.ok) throw new Error("Failed to reset demo data.");
      const data = await res.json();
      setLots(data.lots || INITIAL_LOTS);
      setWarehouses(data.warehouses || INITIAL_WAREHOUSES);
      try {
        window.localStorage.removeItem(DIRTY_KEY);
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(data.lots || INITIAL_LOTS)
        );
      } catch {
        // ignore
      }
      setAiBrief(null);
      showToast({
        title: "Demo data restored",
        description: "All warehouses and 14 regional lots reset to baseline.",
        type: "info",
      });
    } catch (err) {
      showToast({
        title: "Reset failed",
        description: err.message,
        type: "error",
      });
    } finally {
      setMutating(false);
    }
  }, [showToast]);

  const generateAiBrief = useCallback(async () => {
    setAiBriefLoading(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lots, warehouses }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate executive brief.");
      }
      setAiBrief(data);
      return data;
    } catch (err) {
      showToast({
        title: "AI Brief unavailable",
        description: err.message,
        type: "error",
      });
      return null;
    } finally {
      setAiBriefLoading(false);
    }
  }, [lots, warehouses, showToast]);

  const warehouseStats = useMemo(
    () => computeWarehouseStats(warehouses, lots),
    [warehouses, lots]
  );

  const alerts = useMemo(
    () => generateOperationalAlerts(lots, warehouseStats),
    [lots, warehouseStats]
  );

  const value = useMemo(
    () => ({
      lots,
      warehouses,
      warehouseStats,
      alerts,
      loading,
      mutating,
      error,
      setError,
      filters,
      setFilters,
      toasts,
      showToast,
      dismissToast,
      fetchLots,
      createLot,
      updateLot,
      deleteLot,
      resetDemoData,
      aiBrief,
      aiBriefLoading,
      generateAiBrief,
    }),
    [
      lots,
      warehouses,
      warehouseStats,
      alerts,
      loading,
      mutating,
      error,
      filters,
      toasts,
      showToast,
      dismissToast,
      fetchLots,
      createLot,
      updateLot,
      deleteLot,
      resetDemoData,
      aiBrief,
      aiBriefLoading,
      generateAiBrief,
    ]
  );

  return (
    <ProcurementContext.Provider value={value}>
      {children}
    </ProcurementContext.Provider>
  );
}

export function useProcurement() {
  const ctx = useContext(ProcurementContext);
  if (!ctx) {
    throw new Error("useProcurement must be used within a ProcurementProvider");
  }
  return ctx;
}
