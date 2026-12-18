import { NextResponse } from "next/server";
import { createLot, getWarehouses, hydrateLots, listLots, resetStore } from "@/lib/store";
import { CROPS } from "@/lib/seedData";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const crop = searchParams.get("crop") || "All";
    const status = searchParams.get("status") || "All";
    const warehouseId = searchParams.get("warehouseId") || "All";
    const search = searchParams.get("search") || "";

    const lots = listLots({ crop, status, warehouseId, search });
    const warehouses = getWarehouses();

    return NextResponse.json({
      lots,
      warehouses,
      count: lots.length,
    });
  } catch (error) {
    console.error("GET /api/lots error:", error);
    return NextResponse.json(
      { error: "Failed to load procurement lots." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    const errors = [];
    if (!body.farmerName || !String(body.farmerName).trim()) {
      errors.push("Farmer name is required.");
    }
    if (!body.fpcVillage || !String(body.fpcVillage).trim()) {
      errors.push("FPC / village name is required.");
    }
    if (!body.crop || !CROPS.includes(body.crop)) {
      errors.push("Crop must be one of Soybean, Paddy, or Onion.");
    }
    const weight = Number(body.weightMt);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 5000) {
      errors.push("Weight must be a valid number between 0.01 and 5,000 MT.");
    }
    const rate = Number(body.expectedRatePerMt);
    if (!Number.isFinite(rate) || rate < 1000 || rate > 500000) {
      errors.push("Expected rate must be between ₹1,000 and ₹5,00,000 per MT.");
    }
    if (body.moisturePct !== undefined && body.moisturePct !== "") {
      const m = Number(body.moisturePct);
      if (!Number.isFinite(m) || m < 0 || m > 60) {
        errors.push("Moisture % must be between 0 and 60.");
      }
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { error: errors.join(" "), errors },
        { status: 400 }
      );
    }

    const lot = createLot(body);
    return NextResponse.json({ lot }, { status: 201 });
  } catch (error) {
    console.error("POST /api/lots error:", error);
    return NextResponse.json(
      { error: "Invalid request payload or server error." },
      { status: 400 }
    );
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    if (body.reset) {
      const lots = resetStore();
      return NextResponse.json({ lots, warehouses: getWarehouses() });
    }
    if (Array.isArray(body.lots)) {
      const lots = hydrateLots(body.lots);
      return NextResponse.json({ lots, warehouses: getWarehouses() });
    }
    return NextResponse.json(
      { error: "Expected { reset: true } or { lots: [...] }." },
      { status: 400 }
    );
  } catch (error) {
    console.error("PUT /api/lots error:", error);
    return NextResponse.json(
      { error: "Failed to synchronize store." },
      { status: 500 }
    );
  }
}
