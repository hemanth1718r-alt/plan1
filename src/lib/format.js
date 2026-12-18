import { QUALITY_STANDARDS } from "./seedData";

export function formatINR(amount, { compact = false } = {}) {
  const value = Number(amount) || 0;
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatIndianNumber(num, decimals = 0) {
  const value = Number(num) || 0;
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function daysSince(dateStr) {
  if (!dateStr) return 0;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return 0;
  const now = new Date();
  const diffMs = now.getTime() - parsed.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function getProcurementValue(lot) {
  const rate = Number(lot.finalRatePerMt ?? lot.expectedRatePerMt ?? 0);
  return Math.round((Number(lot.weightMt) || 0) * rate);
}

export function getSaleValue(lot) {
  if (!lot.salePricePerMt) return 0;
  return Math.round((Number(lot.weightMt) || 0) * Number(lot.salePricePerMt));
}

export function getGrossMargin(lot) {
  if (lot.status !== "Sold" || !lot.salePricePerMt) return null;
  const cost = getProcurementValue(lot);
  const revenue = getSaleValue(lot);
  const margin = revenue - cost;
  const marginPct = cost > 0 ? (margin / cost) * 100 : 0;
  return { cost, revenue, margin, marginPct };
}

export function computeQualityAssessment({
  crop,
  moisturePct,
  foreignMatterPct,
  grade,
  baseRatePerMt,
}) {
  const std = QUALITY_STANDARDS[crop] || QUALITY_STANDARDS.Soybean;
  const moisture = Number(moisturePct) || 0;
  const fm = Number(foreignMatterPct) || 0;
  const rate = Number(baseRatePerMt) || std.benchmarkRatePerMt;

  let assayStatus = "Passed";
  const reasons = [];
  let adjustmentPct = 0;

  if (moisture > std.maxMoisture) {
    assayStatus = "Rejected";
    reasons.push(
      `Moisture ${moisture.toFixed(1)}% exceeds safe limit of ${std.maxMoisture.toFixed(1)}%`
    );
    adjustmentPct -= Math.min(8, (moisture - std.maxMoisture) * 3 + 2);
  } else if (moisture > std.warningMoisture) {
    if (assayStatus === "Passed") assayStatus = "Conditional";
    reasons.push(
      `Moisture ${moisture.toFixed(1)}% is in warning band (${std.warningMoisture.toFixed(1)}–${std.maxMoisture.toFixed(1)}%)`
    );
    adjustmentPct -= (moisture - std.warningMoisture) * 1.5;
  }

  if (fm > std.maxForeignMatter) {
    assayStatus = "Rejected";
    reasons.push(
      `Foreign matter ${fm.toFixed(1)}% exceeds limit of ${std.maxForeignMatter.toFixed(1)}%`
    );
    adjustmentPct -= Math.min(6, (fm - std.maxForeignMatter) * 2.5 + 1.5);
  } else if (fm > std.maxForeignMatter * 0.65) {
    if (assayStatus === "Passed") assayStatus = "Conditional";
    reasons.push(`Foreign matter ${fm.toFixed(1)}% requires minor cleaning`);
    adjustmentPct -= 1;
  }

  if (grade === "A" && assayStatus === "Passed") {
    adjustmentPct += 4;
    reasons.push("Grade A quality earns +4% procurement bonus");
  } else if (grade === "B") {
    adjustmentPct += 0;
    if (reasons.length === 0) reasons.push("Grade B meets baseline FAQ pricing");
  } else if (grade === "C") {
    if (assayStatus === "Passed") assayStatus = "Conditional";
    adjustmentPct -= 5;
    reasons.push("Grade C attracts -5% quality discount");
  }

  adjustmentPct = Math.round(adjustmentPct * 10) / 10;
  const suggestedRatePerMt = Math.max(
    1000,
    Math.round(rate * (1 + adjustmentPct / 100))
  );

  return {
    assayStatus,
    adjustmentPct,
    suggestedRatePerMt,
    deltaPerMt: suggestedRatePerMt - rate,
    reasons,
    standard: std,
  };
}

export function computeAverageGradeLabel(lots) {
  const graded = lots.filter((l) => l.grade === "A" || l.grade === "B" || l.grade === "C");
  if (graded.length === 0) return { letter: "—", score: 0, count: 0 };
  const map = { A: 3, B: 2, C: 1 };
  const avg = graded.reduce((sum, l) => sum + map[l.grade], 0) / graded.length;
  let letter = "B";
  if (avg >= 2.65) letter = "A";
  else if (avg >= 2.2) letter = "A-";
  else if (avg >= 1.8) letter = "B+";
  else if (avg >= 1.4) letter = "B";
  else letter = "C";
  return { letter, score: avg, count: graded.length };
}

export function computeWarehouseStats(warehouses, lots) {
  return warehouses.map((wh) => {
    const whLots = lots.filter((l) => l.warehouseId === wh.id);
    const activeStockLots = whLots.filter(
      (l) => l.status === "Stored" || l.status === "In Transit"
    );
    const storedLots = whLots.filter((l) => l.status === "Stored");
    const liveStoredMt = storedLots.reduce((sum, l) => sum + Number(l.weightMt || 0), 0);
    const inTransitMt = whLots
      .filter((l) => l.status === "In Transit")
      .reduce((sum, l) => sum + Number(l.weightMt || 0), 0);
    const totalOccupiedMt = Math.round((wh.baseStockMt + liveStoredMt) * 10) / 10;
    const occupancyPct = Math.min(100, (totalOccupiedMt / wh.capacityMt) * 100);
    const availableMt = Math.max(0, Math.round((wh.capacityMt - totalOccupiedMt) * 10) / 10);

    const cropBreakdown = {
      Soybean: wh.baseCropBreakdown?.Soybean || 0,
      Paddy: wh.baseCropBreakdown?.Paddy || 0,
      Onion: wh.baseCropBreakdown?.Onion || 0,
    };
    storedLots.forEach((lot) => {
      cropBreakdown[lot.crop] = (cropBreakdown[lot.crop] || 0) + Number(lot.weightMt || 0);
    });

    const agingLotsCount = storedLots.filter((l) => {
      const std = QUALITY_STANDARDS[l.crop];
      return daysSince(l.storedDate || l.procuredDate) >= (std?.agingAlertDays || 21);
    }).length;

    const pendingAssayCount = whLots.filter((l) => l.assayStatus === "Pending").length;
    const isLowStock = occupancyPct < wh.lowStockThresholdPct;
    const isNearCapacity = occupancyPct >= 85;

    return {
      ...wh,
      trackedLotCount: whLots.length,
      activeLotCount: activeStockLots.length,
      liveStoredMt: Math.round(liveStoredMt * 10) / 10,
      inTransitMt: Math.round(inTransitMt * 10) / 10,
      totalOccupiedMt,
      availableMt,
      occupancyPct: Math.round(occupancyPct * 10) / 10,
      cropBreakdown,
      agingLotsCount,
      pendingAssayCount,
      isLowStock,
      isNearCapacity,
    };
  });
}

export function generateOperationalAlerts(lots, warehouseStats) {
  const alerts = [];

  // Pending assaying alerts
  const pendingAssay = lots.filter((l) => l.assayStatus === "Pending" && l.status !== "Sold");
  if (pendingAssay.length > 0) {
    alerts.push({
      id: "alert-pending-assay",
      severity: "warning",
      title: `${pendingAssay.length} lot${pendingAssay.length > 1 ? "s" : ""} awaiting quality assaying`,
      detail: `${pendingAssay.slice(0, 3).map((l) => l.id).join(", ")}${
        pendingAssay.length > 3 ? ` +${pendingAssay.length - 3} more` : ""
      } pending moisture & foreign matter grading.`,
      href: "/quality",
      actionLabel: "Open Assaying",
    });
  }

  // Rejected / high-moisture lots
  const rejected = lots.filter((l) => l.assayStatus === "Rejected");
  rejected.forEach((lot) => {
    alerts.push({
      id: `alert-reject-${lot.id}`,
      severity: "danger",
      title: `Moisture/FM hold: ${lot.id} (${lot.crop})`,
      detail: `${lot.farmerName} · ${lot.moisturePct}% moisture, ${lot.foreignMatterPct}% FM at ${lot.warehouseName}. Drying required.`,
      href: "/quality",
      actionLabel: "Re-assay Lot",
    });
  });

  // Aging inventory alerts
  lots
    .filter((l) => l.status === "Stored")
    .forEach((lot) => {
      const std = QUALITY_STANDARDS[lot.crop] || QUALITY_STANDARDS.Onion;
      const age = daysSince(lot.storedDate || lot.procuredDate);
      if (age >= std.agingAlertDays) {
        alerts.push({
          id: `alert-aging-${lot.id}`,
          severity: lot.crop === "Onion" ? "danger" : "warning",
          title: `Aging ${lot.crop} stock: ${lot.id} (${age} days)`,
          detail: `${lot.weightMt} MT in ${lot.warehouseName} (alert threshold: ${std.agingAlertDays} days). Prioritize dispatch.`,
          href: "/inventory",
          actionLabel: "Manage Stock",
        });
      }
    });

  // Low-stock warehouse alerts
  warehouseStats.forEach((wh) => {
    if (wh.isLowStock) {
      alerts.push({
        id: `alert-low-${wh.id}`,
        severity: "info",
        title: `Low utilization at ${wh.name} (${wh.occupancyPct}%)`,
        detail: `${formatIndianNumber(wh.availableMt)} MT free capacity available below ${wh.lowStockThresholdPct}% target floor.`,
        href: "/inventory",
        actionLabel: "View Hub",
      });
    } else if (wh.isNearCapacity) {
      alerts.push({
        id: `alert-high-${wh.id}`,
        severity: "warning",
        title: `High occupancy at ${wh.name} (${wh.occupancyPct}%)`,
        detail: `Only ${formatIndianNumber(wh.availableMt)} MT remaining. Route new lots to alternate hubs.`,
        href: "/inventory",
        actionLabel: "Rebalance",
      });
    }
  });

  return alerts;
}
