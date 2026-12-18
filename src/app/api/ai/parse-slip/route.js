import { NextResponse } from "next/server";
import { parseWeighmentSlip } from "@/lib/gemini";

export async function POST(request) {
  try {
    const body = await request.json();
    const rawText = String(body.text || "").trim();

    if (!rawText || rawText.length < 5) {
      return NextResponse.json(
        { error: "Please paste a weighment slip, SMS, or register note (at least 5 characters)." },
        { status: 400 }
      );
    }

    if (rawText.length > 3000) {
      return NextResponse.json(
        { error: "Slip text is too long (maximum 3,000 characters)." },
        { status: 400 }
      );
    }

    const result = await parseWeighmentSlip(rawText);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/ai/parse-slip error:", error);
    return NextResponse.json(
      { error: "Unable to parse weighment slip right now." },
      { status: 500 }
    );
  }
}
