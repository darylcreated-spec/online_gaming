import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  Pick4OmniDrawInput,
  Pick4OmniMode,
  Pick4OmniSlipTier,
  runPick4OmniBoxEngine
} from "@/lib/pick4_4of4_omni_engine";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function loadPick4Draws(): Promise<Pick4OmniDrawInput[]> {
  const rows = await query<any>(
    "SELECT draw_number, draw_date, draw_time_slot, digit1, digit2, digit3, digit4 FROM pick4_draws ORDER BY CAST(draw_number AS INTEGER) ASC"
  );
  return (rows || [])
    .map((r: any) => ({
      drawNumber: Number(r.draw_number),
      drawDate: String(r.draw_date || "").slice(0, 10),
      drawTimeSlot: String(r.draw_time_slot || "MORNING").toUpperCase(),
      digits: [
        Number(r.digit1),
        Number(r.digit2),
        Number(r.digit3),
        Number(r.digit4)
      ] as [number, number, number, number]
    }))
    .filter((d) => d.digits.every((x) => Number.isInteger(x) && x >= 0 && x <= 9));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const modeParam = searchParams.get("mode");
    const mode: Pick4OmniMode =
      modeParam === "omni-24w" ||
      modeParam === "dual-class" ||
      modeParam === "carry-wave" ||
      modeParam === "bandit-steiner"
        ? modeParam
        : modeParam === "3lens-dual"
        ? "dual-class"
        : "omni-24w";

    const slipsParam = Number(searchParams.get("slips") || 20);
    const slipCount: Pick4OmniSlipTier =
      slipsParam === 5 ||
      slipsParam === 10 ||
      slipsParam === 20 ||
      slipsParam === 30 ||
      slipsParam === 40 ||
      slipsParam === 60
        ? slipsParam
        : 20;

    const includeAudit = searchParams.get("audit") !== "false";

    const draws = await loadPick4Draws();
    const data = runPick4OmniBoxEngine(draws, {
      mode,
      slipCount,
      includeAudit
    });

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: any) {
    console.error("[API /api/pick4/omni-box GET] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to execute Pick 4 4/4 OMNI-BOX Engine."
      },
      { status: 500 }
    );
  }
}
