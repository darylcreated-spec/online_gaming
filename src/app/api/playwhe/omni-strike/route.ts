import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  PlayWheOmniDrawInput,
  PlayWheOmniMarkTier,
  PlayWheOmniMode,
  runPlayWheOmniStrikeEngine
} from "@/lib/playwhe_omni_strike_engine";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function loadPlayWheDraws(): Promise<PlayWheOmniDrawInput[]> {
  // Load latest 11,500 chronological draws (full 10,000-draw 7-year audit + 1,500-draw causal warm-up)
  const rows = await query<any>(
    "SELECT draw_number, draw_date, draw_time_slot, winning_number FROM playwhe_draws ORDER BY CAST(draw_number AS INTEGER) DESC LIMIT 11500"
  );
  return (rows || [])
    .reverse()
    .map((r: any) => ({
      drawNumber: Number(r.draw_number),
      drawDate: String(r.draw_date || "").slice(0, 10),
      drawTimeSlot: String(r.draw_time_slot || "Morning"),
      winningNumber: Number(r.winning_number)
    }))
    .filter((d) => Number.isInteger(d.winningNumber) && d.winningNumber >= 1 && d.winningNumber <= 36);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const modeParam = searchParams.get("mode");
    const mode: PlayWheOmniMode =
      modeParam === "soft-gap-v3" ||
      modeParam === "3lens-slot" ||
      modeParam === "soft-cd12" ||
      modeParam === "omni-cd12" ||
      modeParam === "ewma-halo" ||
      modeParam === "omni-bandit"
        ? modeParam
        : "omni-bandit";

    const marksParam = Number(searchParams.get("marks") || 10);
    const markCount: PlayWheOmniMarkTier =
      marksParam === 1 ||
      marksParam === 3 ||
      marksParam === 5 ||
      marksParam === 7 ||
      marksParam === 10
        ? marksParam
        : 10;

    const includeAudit = searchParams.get("audit") !== "false";
    const draws = await loadPlayWheDraws();
    const data = runPlayWheOmniStrikeEngine(draws, {
      mode,
      markCount,
      includeAudit
    });

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: any) {
    console.error("[API /api/playwhe/omni-strike GET] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to execute Play Whe 1/36 OMNI-STRIKE Engine."
      },
      { status: 500 }
    );
  }
}
