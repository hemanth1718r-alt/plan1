import { NextResponse } from "next/server";
import { generateExecutiveBrief, parseWeighmentSlip } from "@/lib/gemini";
import { getWarehouses, listLots } from "@/lib/store";

export async function POST(request) {
  try {
    const body = await request.json();
    const mode = body.mode || "insights";

    if (mode === "parse-slip") {
      const rawText = String(body.text || "").trim();
      if (!rawText || rawText.length < 5) {
        return NextResponse.json(
          { error: "Provide at least 5 characters of slip text to parse." },
          { status: 400 }
        );
      }
      const parsed = await parseWeighmentSlip(rawText);
      return NextResponse.json(parsed);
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
    console.error("POST /api/ai-assistant error:", error);
    return NextResponse.json(
      { error: "AI assistant encountered an error." },
      { status: 500 }
    );
  }
}
