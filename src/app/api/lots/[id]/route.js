import { NextResponse } from "next/server";
import { deleteLot, getLotById, updateLot } from "@/lib/store";
import { LOT_STATUSES } from "@/lib/seedData";

export async function GET(_request, { params }) {
  try {
    const { id } = await params;
    const lot = getLotById(decodeURIComponent(id));
    if (!lot) {
      return NextResponse.json({ error: `Lot ${id} not found.` }, { status: 404 });
    }
    return NextResponse.json({ lot });
  } catch (error) {
    console.error("GET /api/lots/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch lot details." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const decodedId = decodeURIComponent(id);
    const existing = getLotById(decodedId);

    if (!existing) {
      return NextResponse.json(
        { error: `Lot ${decodedId} not found.` },
        { status: 404 }
      );
    }

    const body = await request.json();

    if (body.status !== undefined && !LOT_STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: `Invalid lot status: ${body.status}` },
        { status: 400 }
      );
    }

    if (body.weightMt !== undefined) {
      const w = Number(body.weightMt);
      if (!Number.isFinite(w) || w <= 0 || w > 5000) {
        return NextResponse.json(
          { error: "Weight must be between 0.01 and 5,000 MT." },
          { status: 400 }
        );
      }
    }

    if (body.moisturePct !== undefined && body.moisturePct !== "") {
      const m = Number(body.moisturePct);
      if (!Number.isFinite(m) || m < 0 || m > 60) {
        return NextResponse.json(
          { error: "Moisture % must be between 0 and 60." },
          { status: 400 }
        );
      }
    }

    if (body.foreignMatterPct !== undefined && body.foreignMatterPct !== "") {
      const fm = Number(body.foreignMatterPct);
      if (!Number.isFinite(fm) || fm < 0 || fm > 40) {
        return NextResponse.json(
          { error: "Foreign matter % must be between 0 and 40." },
          { status: 400 }
        );
      }
    }

    const updated = updateLot(decodedId, body);
    return NextResponse.json({ lot: updated });
  } catch (error) {
    console.error("PATCH /api/lots/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update lot." },
      { status: 400 }
    );
  }
}

export async function DELETE(_request, { params }) {
  try {
    const { id } = await params;
    const decodedId = decodeURIComponent(id);
    const existing = getLotById(decodedId);

    if (!existing) {
      return NextResponse.json(
        { error: `Lot ${decodedId} not found.` },
        { status: 404 }
      );
    }

    if (existing.status !== "Draft") {
      return NextResponse.json(
        {
          error:
            "Only Draft lots can be deleted. Move active lots through the logistics workflow instead.",
        },
        { status: 409 }
      );
    }

    const deleted = deleteLot(decodedId);
    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("DELETE /api/lots/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete lot." },
      { status: 500 }
    );
  }
}
