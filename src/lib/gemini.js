import { GoogleGenAI } from "@google/genai";
import {
  computeAverageGradeLabel,
  computeWarehouseStats,
  daysSince,
  formatINR,
  formatIndianNumber,
  getProcurementValue,
} from "./format";
import { QUALITY_STANDARDS } from "./seedData";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

function getModelName() {
  return process.env.GEMINI_MODEL || "gemini-2.5-flash";
}

function cleanJsonString(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

export function fallbackParseSlip(rawText) {
  const text = String(rawText || "").trim();

  // Crop detection
  let crop = "Onion";
  if (/\b(soy|soybean|soya|soyabean)\b/i.test(text)) crop = "Soybean";
  else if (/\b(paddy|rice|dhan|indrayani|basmati)\b/i.test(text)) crop = "Paddy";
  else if (/\b(onion|kanda|pyaz|garwa)\b/i.test(text)) crop = "Onion";

  // Weight in MT or Quintals or bags
  let weightMt = null;
  const mtMatch = text.match(/~?\s*(\d+(?:\.\d+)?)\s*(?:mt|m\.?t\.?|metric\s*ton(?:ne)?s?|ton(?:ne)?s?)\b/i);
  const quintalMatch = text.match(/~?\s*(\d+(?:\.\d+)?)\s*(?:qtl|quintals?|q)\b/i);
  const kgMatch = text.match(/~?\s*(\d+(?:\.\d+)?)\s*(?:kgs?|kilograms?)\b/i);
  const bagsMatch = text.match(/(\d+)\s*(?:bags?|sacks?|bori|gunny)\b/i);

  if (mtMatch) weightMt = parseFloat(mtMatch[1]);
  else if (quintalMatch && !/₹\s*\d+(?:\.\d+)?\s*\/\s*q/i.test(quintalMatch[0])) {
    weightMt = Math.round((parseFloat(quintalMatch[1]) / 10) * 100) / 100;
  } else if (kgMatch) {
    weightMt = Math.round((parseFloat(kgMatch[1]) / 1000) * 100) / 100;
  } else if (bagsMatch) {
    weightMt = Math.round(parseInt(bagsMatch[1], 10) * 0.05 * 100) / 100;
  }

  // bags count
  const bags = bagsMatch ? parseInt(bagsMatch[1], 10) : weightMt ? Math.round(weightMt * 20) : "";

  // Moisture %
  let moisturePct = "";
  const moistureMatch = text.match(/moisture\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*%?/i) ||
    text.match(/(\d+(?:\.\d+)?)\s*%\s*moist/i);
  if (moistureMatch) moisturePct = parseFloat(moistureMatch[1]);

  // Foreign matter %
  let foreignMatterPct = "";
  const fmMatch = text.match(/(?:fm|foreign\s*matter|impurity|trash)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*%?/i);
  if (fmMatch) foreignMatterPct = parseFloat(fmMatch[1]);

  // Grade
  let grade = "";
  const gradeMatch = text.match(/grade\s*[:=-]?\s*([abc])\b/i);
  if (gradeMatch) grade = gradeMatch[1].toUpperCase();

  // Expected Rate / MT (detect /q or /quintal and convert × 10)
  let expectedRatePerMt = "";
  const ratePerQ = text.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:\/|\s*per\s*)\s*(?:q|qtl|quintal)\b/i);
  const ratePerMt = text.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:\/|\s*per\s*)\s*(?:mt|ton|tonne)\b/i);
  const rateGeneric = text.match(/(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)/i);

  if (ratePerMt) {
    expectedRatePerMt = Math.round(parseFloat(ratePerMt[1].replace(/,/g, "")));
  } else if (ratePerQ) {
    expectedRatePerMt = Math.round(parseFloat(ratePerQ[1].replace(/,/g, "")) * 10);
  } else if (rateGeneric) {
    const val = parseFloat(rateGeneric[1].replace(/,/g, ""));
    expectedRatePerMt = val < 10000 ? Math.round(val * 10) : Math.round(val);
  }

  // Phone number
  const phoneMatch = text.match(/\b([6-9]\d{9})\b/);
  const farmerPhone = phoneMatch ? phoneMatch[1] : "";

  // Segment-based extraction for Farmer Name & Village/FPC
  const segments = text
    .split(/[,;\n|]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let farmerName = "";
  let fpcVillage = "";

  for (const seg of segments) {
    const lower = seg.toLowerCase();
    const looksLikeMetric =
      /\b(bag|sack|bori|mt|ton|qtl|quintal|moist|grade|rs\.?|inr|₹|fm|foreign|kg)\b/i.test(seg) ||
      /^\d/.test(seg);
    if (looksLikeMetric) continue;

    if (!farmerName) {
      farmerName = seg.replace(/^(farmer|name)\s*[:=-]\s*/i, "").trim();
    } else if (!fpcVillage) {
      fpcVillage = seg.replace(/^(village|fpc|location|from)\s*[:=-]\s*/i, "").trim();
    } else if (
      lower.includes("fpc") ||
      lower.includes("pune") ||
      lower.includes("nashik") ||
      lower.includes("latur")
    ) {
      fpcVillage = `${fpcVillage}, ${seg}`;
    }
  }

  // Warehouse guess from village/text
  let warehouseId = "WH-PUN";
  if (/nashik|lasalgaon|pimpalgaon|sinnar|igatpuri|dindori/i.test(text)) {
    warehouseId = "WH-NSK";
  } else if (/latur|ausa|udgir|nilanga|chakur/i.test(text)) {
    warehouseId = "WH-LTR";
  } else if (/pune|shirur|baramati|maval|khed|junnar/i.test(text)) {
    warehouseId = "WH-PUN";
  }

  return {
    farmerName,
    farmerPhone,
    fpcVillage: fpcVillage ? (fpcVillage.includes("FPC") ? fpcVillage : `${fpcVillage} FPC`) : "",
    crop,
    warehouseId,
    weightMt: weightMt ?? "",
    bags: bags ?? "",
    expectedRatePerMt: expectedRatePerMt ?? "",
    moisturePct: moisturePct ?? "",
    foreignMatterPct: foreignMatterPct ?? "",
    grade,
    notes: text,
  };
}

export async function parseWeighmentSlip(rawText) {
  const client = getGeminiClient();

  if (!client) {
    return {
      data: fallbackParseSlip(rawText),
      source: "fallback",
      model: "rule-based-parser",
      note: "GEMINI_API_KEY is not configured. Using intelligent local slip parser.",
    };
  }

  try {
    const prompt = `You are a structured data extraction engine for MAHAFPC (Maharashtra Farmer Producer Company) procurement desks.
Extract procurement lot fields from the messy weighment slip, SMS, or register note below.

Return ONLY valid JSON with these exact keys (use "" for unknown strings and null for unknown numbers):
{
  "farmerName": string,
  "farmerPhone": string,
  "fpcVillage": string,
  "crop": "Soybean" | "Paddy" | "Onion",
  "warehouseId": "WH-PUN" | "WH-NSK" | "WH-LTR",
  "weightMt": number | null,
  "bags": number | null,
  "expectedRatePerMt": number | null,
  "moisturePct": number | null,
  "foreignMatterPct": number | null,
  "grade": "A" | "B" | "C" | "",
  "notes": string
}

Conversion rules:
- 1 Quintal (q / qtl) = 0.1 MT. So ₹1850/q = 18500 ₹/MT (multiply ₹/q by 10).
- If only bags are given and no MT weight, estimate 1 bag = 0.05 MT (50 kg).
- Map Pune/Shirur/Baramati/Maval/Khed/Junnar -> "WH-PUN"; Nashik/Lasalgaon/Pimpalgaon/Sinnar/Igatpuri/Dindori -> "WH-NSK"; Latur/Ausa/Udgir/Nilanga/Chakur -> "WH-LTR".
- Put any extra context or original note summary in "notes".

Input note:
"""
${rawText}
"""`;

    const response = await client.models.generateContent({
      model: getModelName(),
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(cleanJsonString(response.text));
    const safeCrop = ["Soybean", "Paddy", "Onion"].includes(parsed.crop)
      ? parsed.crop
      : "Onion";
    const safeWh = ["WH-PUN", "WH-NSK", "WH-LTR"].includes(parsed.warehouseId)
      ? parsed.warehouseId
      : "WH-PUN";
    const safeGrade = ["A", "B", "C"].includes(parsed.grade) ? parsed.grade : "";

    return {
      data: {
        farmerName: parsed.farmerName || "",
        farmerPhone: parsed.farmerPhone || "",
        fpcVillage: parsed.fpcVillage || "",
        crop: safeCrop,
        warehouseId: safeWh,
        weightMt: parsed.weightMt ?? "",
        bags: parsed.bags ?? "",
        expectedRatePerMt: parsed.expectedRatePerMt ?? "",
        moisturePct: parsed.moisturePct ?? "",
        foreignMatterPct: parsed.foreignMatterPct ?? "",
        grade: safeGrade,
        notes: parsed.notes || rawText,
      },
      source: "gemini",
      model: getModelName(),
      note: "Extracted live via Google Gemini.",
    };
  } catch (error) {
    console.error("Gemini parse-slip error, using fallback:", error);
    return {
      data: fallbackParseSlip(rawText),
      source: "fallback",
      model: "rule-based-parser",
      note: "Live Gemini request failed; fell back to local slip parser.",
    };
  }
}

export function fallbackExecutiveBrief(lots, warehouses) {
  const whStats = computeWarehouseStats(warehouses, lots);
  const totalStockMt = whStats.reduce((sum, w) => sum + w.totalOccupiedMt, 0);
  const totalCapMt = whStats.reduce((sum, w) => sum + w.capacityMt, 0);
  const occupancyPct = ((totalStockMt / totalCapMt) * 100).toFixed(1);

  const pendingLots = lots.filter((l) => l.payoutStatus === "Pending");
  const pendingValue = pendingLots.reduce((sum, l) => sum + getProcurementValue(l), 0);

  const agingOnions = lots.filter(
    (l) =>
      l.status === "Stored" &&
      l.crop === "Onion" &&
      daysSince(l.storedDate || l.procuredDate) >= QUALITY_STANDARDS.Onion.agingAlertDays
  );

  const pendingAssay = lots.filter((l) => l.assayStatus === "Pending");
  const rejected = lots.filter((l) => l.assayStatus === "Rejected");
  const avgGrade = computeAverageGradeLabel(lots);

  const soldLots = lots.filter((l) => l.status === "Sold" && l.salePricePerMt);
  const soldRevenue = soldLots.reduce(
    (s, l) => s + Number(l.weightMt) * Number(l.salePricePerMt),
    0
  );
  const soldCost = soldLots.reduce((s, l) => s + getProcurementValue(l), 0);
  const grossMarginPct =
    soldCost > 0 ? (((soldRevenue - soldCost) / soldCost) * 100).toFixed(1) : "0.0";

  const busiestWh = [...whStats].sort((a, b) => b.occupancyPct - a.occupancyPct)[0];
  const freestWh = [...whStats].sort((a, b) => a.occupancyPct - b.occupancyPct)[0];

  const bullets = [
    {
      category: "Post-Harvest Risk",
      title:
        agingOnions.length > 0
          ? `Prioritize ${agingOnions.length} aging onion lot${agingOnions.length > 1 ? "s" : ""} & ${rejected.length} moisture hold${rejected.length === 1 ? "" : "s"}`
          : `Clear ${pendingAssay.length} pending quality assays to lock safe stacking`,
      recommendation:
        agingOnions.length > 0
          ? `Auction ${agingOnions.map((l) => l.id).slice(0, 2).join(", ")} (${agingOnions.reduce((s, l) => s + Number(l.weightMt), 0).toFixed(1)} MT) within 72 hrs to cut shrinkage below 2.5%. ${rejected.length > 0 ? `Keep ${rejected[0].id} in drying yard until moisture drops under ${QUALITY_STANDARDS[rejected[0].crop].maxMoisture}%.` : ""}`
          : `Network average grade stands at ${avgGrade.letter}. Complete lab readings on ${pendingAssay.length} intake lot(s) before warehouse stacking to prevent cross-lot spoilage.`,
    },
    {
      category: "Capacity & Routing",
      title: `Rebalance intake from ${busiestWh.name} (${busiestWh.occupancyPct}%) toward ${freestWh.name} (${freestWh.occupancyPct}%)`,
      recommendation: `Combined network occupancy is ${occupancyPct}% (${formatIndianNumber(totalStockMt)} / ${formatIndianNumber(totalCapMt)} MT). Redirect upcoming Soybean/Paddy loads to ${freestWh.name} (${formatIndianNumber(freestWh.availableMt)} MT free) to ease peak congestion.`,
    },
    {
      category: "Pricing & Cashflow",
      title: `Protect ${grossMarginPct}% gross margin while clearing ${formatINR(pendingValue, { compact: true })} in farmer payouts`,
      recommendation: `${pendingLots.length} lots await settlement (${formatINR(pendingValue)}). Fast-track payouts for Sold lots first and negotiate Grade A Soybean contracts near ₹51,500–₹53,000/MT to sustain positive working capital.`,
    },
  ];

  return {
    headline: `Network at ${occupancyPct}% of 1,00,000 MT target · Avg Grade ${avgGrade.letter} · ${grossMarginPct}% realized margin`,
    bullets,
    source: "fallback",
    model: "mahafpc-rules-engine",
    generatedAt: new Date().toISOString(),
    note: "GEMINI_API_KEY is not configured. Generated live data-driven brief locally.",
  };
}

export async function generateExecutiveBrief(lots, warehouses) {
  const client = getGeminiClient();

  if (!client) {
    return fallbackExecutiveBrief(lots, warehouses);
  }

  try {
    const whStats = computeWarehouseStats(warehouses, lots);
    const snapshot = {
      networkTargetMt: 100000,
      warehouses: whStats.map((w) => ({
        name: w.name,
        occupiedMt: w.totalOccupiedMt,
        capacityMt: w.capacityMt,
        occupancyPct: w.occupancyPct,
        agingLotsCount: w.agingLotsCount,
        pendingAssayCount: w.pendingAssayCount,
      })),
      lotsSummary: {
        totalTrackedLots: lots.length,
        avgGrade: computeAverageGradeLabel(lots).letter,
        pendingAssay: lots.filter((l) => l.assayStatus === "Pending").length,
        rejectedLots: lots
          .filter((l) => l.assayStatus === "Rejected")
          .map((l) => ({ id: l.id, crop: l.crop, moisturePct: l.moisturePct, weightMt: l.weightMt })),
        agingStoredLots: lots
          .filter((l) => l.status === "Stored")
          .map((l) => ({
            id: l.id,
            crop: l.crop,
            warehouse: l.warehouseName,
            weightMt: l.weightMt,
            daysStored: daysSince(l.storedDate || l.procuredDate),
            grade: l.grade,
          }))
          .filter((l) => l.daysStored >= 15),
        pendingPayoutCount: lots.filter((l) => l.payoutStatus === "Pending").length,
        pendingPayoutINR: lots
          .filter((l) => l.payoutStatus === "Pending")
          .reduce((s, l) => s + getProcurementValue(l), 0),
        soldLots: lots
          .filter((l) => l.status === "Sold" && l.salePricePerMt)
          .map((l) => ({
            crop: l.crop,
            weightMt: l.weightMt,
            buyRate: l.finalRatePerMt,
            saleRate: l.salePricePerMt,
          })),
      },
    };

    const prompt = `You are the Chief Operations Analyst for MAHAFPC (Maharashtra Farmer Producer Company) scaling to a 1,00,000 MT warehouse model.
Analyze the live operational snapshot below and return a concise, actionable 3-bullet executive brief focused on reducing post-harvest loss, optimizing warehouse routing, and improving margins / payout velocity.

Return ONLY valid JSON with this exact shape:
{
  "headline": "single crisp line with 2-3 headline metrics",
  "bullets": [
    {
      "category": "Post-Harvest Risk" | "Capacity & Routing" | "Pricing & Cashflow",
      "title": "concise action headline (under 14 words)",
      "recommendation": "specific recommendation citing actual Lot IDs, warehouse names, MT, or ₹ numbers from the snapshot (under 40 words)"
    }
  ]
}
Keep exactly 3 bullets. Use ₹ and Indian formatting (L / Cr) for currency.

Live Snapshot:
${JSON.stringify(snapshot, null, 2)}`;

    const response = await client.models.generateContent({
      model: getModelName(),
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(cleanJsonString(response.text));
    if (!Array.isArray(parsed.bullets) || parsed.bullets.length === 0) {
      throw new Error("Invalid bullet array from Gemini");
    }

    return {
      headline: parsed.headline || "Live MAHAFPC Executive Brief",
      bullets: parsed.bullets.slice(0, 3),
      source: "gemini",
      model: getModelName(),
      generatedAt: new Date().toISOString(),
      note: "Live analysis powered by Google Gemini.",
    };
  } catch (error) {
    console.error("Gemini insights error, using fallback:", error);
    return {
      ...fallbackExecutiveBrief(lots, warehouses),
      note: "Live Gemini request failed; showing data-driven local brief.",
    };
  }
}
