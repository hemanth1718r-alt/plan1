import { CROP_CODES, INITIAL_LOTS, INITIAL_WAREHOUSES, LOT_STATUSES } from "./seedData";
import { computeQualityAssessment } from "./format";

function getStore() {
  if (!globalThis.__mahafpcStore) {
    globalThis.__mahafpcStore = {
      lots: INITIAL_LOTS.map((lot) => ({ ...lot })),
      warehouses: INITIAL_WAREHOUSES.map((wh) => ({
        ...wh,
        specialization: [...wh.specialization],
        baseCropBreakdown: { ...wh.baseCropBreakdown },
      })),
    };
  }
  return globalThis.__mahafpcStore;
}

export function getWarehouses() {
  return getStore().warehouses;
}

export function getWarehouseById(id) {
  return getStore().warehouses.find((w) => w.id === id) || null;
}

export function generateLotId(crop) {
  const store = getStore();
  const code = CROP_CODES[crop] || "CRP";
  const year = new Date().getFullYear();
  let maxSeq = 0;

  for (const lot of store.lots) {
    const match = String(lot.id).match(/^MH-[A-Z]{3}-\d{4}-(\d+)$/);
    if (match) {
      const seq = parseInt(match[1], 10);
      if (seq > maxSeq) maxSeq = seq;
    }
  }

  return `MH-${code}-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export function listLots({ crop, status, warehouseId, search } = {}) {
  let result = [...getStore().lots];

  if (crop && crop !== "All") {
    result = result.filter((l) => l.crop.toLowerCase() === crop.toLowerCase());
  }
  if (status && status !== "All") {
    result = result.filter((l) => l.status.toLowerCase() === status.toLowerCase());
  }
  if (warehouseId && warehouseId !== "All") {
    result = result.filter((l) => l.warehouseId === warehouseId);
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (l) =>
        l.id.toLowerCase().includes(q) ||
        l.farmerName.toLowerCase().includes(q) ||
        l.fpcVillage.toLowerCase().includes(q) ||
        l.crop.toLowerCase().includes(q) ||
        (l.buyerName && l.buyerName.toLowerCase().includes(q))
    );
  }

  result.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return result;
}

export function getLotById(id) {
  return getStore().lots.find((l) => l.id === id) || null;
}

export function createLot(payload) {
  const store = getStore();
  const crop = payload.crop || "Onion";
  const warehouse =
    getWarehouseById(payload.warehouseId) || store.warehouses[0];

  const weightMt = Number(payload.weightMt);
  const expectedRatePerMt = Number(payload.expectedRatePerMt);
  const moisturePct = Number(payload.moisturePct ?? 0);
  const foreignMatterPct = Number(payload.foreignMatterPct ?? 0);
  const bags = payload.bags ? Number(payload.bags) : Math.max(1, Math.round(weightMt * 20));
  const status = LOT_STATUSES.includes(payload.status) ? payload.status : "Procured";
  const today = new Date().toISOString().slice(0, 10);

  let grade = payload.grade || null;
  let assayStatus = "Pending";
  let finalRatePerMt = expectedRatePerMt;

  if (grade === "A" || grade === "B" || grade === "C") {
    const assessment = computeQualityAssessment({
      crop,
      moisturePct,
      foreignMatterPct,
      grade,
      baseRatePerMt: expectedRatePerMt,
    });
    assayStatus = assessment.assayStatus;
    finalRatePerMt = payload.finalRatePerMt
      ? Number(payload.finalRatePerMt)
      : assessment.suggestedRatePerMt;
  }

  const newLot = {
    id: generateLotId(crop),
    farmerName: String(payload.farmerName || "").trim(),
    farmerPhone: String(payload.farmerPhone || "").trim(),
    fpcVillage: String(payload.fpcVillage || "").trim(),
    crop,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    weightMt: Math.round(weightMt * 100) / 100,
    bags,
    expectedRatePerMt: Math.round(expectedRatePerMt),
    finalRatePerMt: Math.round(finalRatePerMt),
    moisturePct: Math.round(moisturePct * 10) / 10,
    foreignMatterPct: Math.round(foreignMatterPct * 10) / 10,
    grade,
    assayStatus,
    assayNotes: String(payload.assayNotes || "").trim(),
    status,
    procuredDate: payload.procuredDate || today,
    storedDate: status === "Stored" ? payload.storedDate || today : null,
    buyerName: String(payload.buyerName || "").trim(),
    salePricePerMt: payload.salePricePerMt ? Number(payload.salePricePerMt) : null,
    saleDate: payload.saleDate || null,
    payoutStatus: payload.payoutStatus === "Paid" ? "Paid" : "Pending",
    payoutDate: payload.payoutDate || null,
    payoutRef: String(payload.payoutRef || "").trim(),
    notes: String(payload.notes || "").trim(),
    updatedAt: new Date().toISOString(),
  };

  store.lots.unshift(newLot);
  return newLot;
}

export function updateLot(id, patch) {
  const store = getStore();
  const idx = store.lots.findIndex((l) => l.id === id);
  if (idx === -1) return null;

  const current = store.lots[idx];
  const updated = { ...current };
  const today = new Date().toISOString().slice(0, 10);

  const editableFields = [
    "farmerName",
    "farmerPhone",
    "fpcVillage",
    "crop",
    "weightMt",
    "bags",
    "expectedRatePerMt",
    "finalRatePerMt",
    "moisturePct",
    "foreignMatterPct",
    "grade",
    "assayStatus",
    "assayNotes",
    "status",
    "procuredDate",
    "storedDate",
    "buyerName",
    "salePricePerMt",
    "saleDate",
    "payoutStatus",
    "payoutDate",
    "payoutRef",
    "notes",
  ];

  for (const key of editableFields) {
    if (patch[key] !== undefined) {
      updated[key] = patch[key];
    }
  }

  if (patch.warehouseId && patch.warehouseId !== current.warehouseId) {
    const wh = getWarehouseById(patch.warehouseId);
    if (wh) {
      updated.warehouseId = wh.id;
      updated.warehouseName = wh.name;
    }
  }

  if (patch.weightMt !== undefined) {
    updated.weightMt = Math.round(Number(patch.weightMt) * 100) / 100;
  }
  if (patch.expectedRatePerMt !== undefined) {
    updated.expectedRatePerMt = Math.round(Number(patch.expectedRatePerMt));
  }
  if (patch.finalRatePerMt !== undefined) {
    updated.finalRatePerMt = Math.round(Number(patch.finalRatePerMt));
  }
  if (patch.moisturePct !== undefined) {
    updated.moisturePct = Math.round(Number(patch.moisturePct) * 10) / 10;
  }
  if (patch.foreignMatterPct !== undefined) {
    updated.foreignMatterPct = Math.round(Number(patch.foreignMatterPct) * 10) / 10;
  }
  if (patch.salePricePerMt !== undefined) {
    updated.salePricePerMt =
      patch.salePricePerMt === null || patch.salePricePerMt === ""
        ? null
        : Math.round(Number(patch.salePricePerMt));
  }

  if (updated.status === "Stored" && !updated.storedDate) {
    updated.storedDate = today;
  }
  if (updated.status === "Sold" && !updated.saleDate) {
    updated.saleDate = today;
  }
  if (updated.payoutStatus === "Paid" && !updated.payoutDate) {
    updated.payoutDate = today;
    if (!updated.payoutRef) {
      updated.payoutRef = `NEFT${today.replace(/-/g, "").slice(2)}${Math.floor(
        10000 + Math.random() * 89999
      )}`;
    }
  }
  if (patch.payoutStatus === "Pending") {
    updated.payoutDate = null;
    updated.payoutRef = "";
  }

  updated.updatedAt = new Date().toISOString();
  store.lots[idx] = updated;
  return updated;
}

export function deleteLot(id) {
  const store = getStore();
  const idx = store.lots.findIndex((l) => l.id === id);
  if (idx === -1) return null;
  const [removed] = store.lots.splice(idx, 1);
  return removed;
}

export function hydrateLots(lots) {
  const store = getStore();
  if (!Array.isArray(lots) || lots.length === 0) return store.lots;
  store.lots = lots.map((lot) => ({ ...lot }));
  return store.lots;
}

export function resetStore() {
  const store = getStore();
  store.lots = INITIAL_LOTS.map((lot) => ({ ...lot }));
  return store.lots;
}
