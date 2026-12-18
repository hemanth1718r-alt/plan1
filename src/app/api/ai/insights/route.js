import { NextResponse } from "next/server";
import { generateExecutiveBrief } from "@/lib/gemini";
import { getWarehouses, listLots } from "@/lib/store";

export async function POST(request) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const lots =
      Array.isArray(body.lots) && body.lots.length > 0 ? body.lots : listLots();
    const warehouses =
      Array.isArray(body.warehouses) && body.warehouses.length > 0
        ? body.warehouses
        : getWarehouses();

    const brief = await generateExecutiveBrief(lots, warehouses);
    return NextResponse.json(brief);
  } catch (error) {
    console.error("POST /api/ai/insights error:", error);
    return NextResponse.json(
      { error: "Unable to generate executive brief right now." },
      { status: 500 }
    );
  }
}
