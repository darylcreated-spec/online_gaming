import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  CashPotStrikeDraw,
  runCashPot5of5StrikeEngine,
  StrikeOverlapMode,
  StrikeSlipTier
} from "@/lib/cashpot_5of5_strike_engine";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function loadCashPotDraws(): Promise<CashPotStrikeDraw[]> {
  const rows = await query<any>(
    "SELECT draw_number, draw_date, num1, num2, num3, num4, num5, multiplier FROM cashpot_draws ORDER BY CAST(draw_number AS INTEGER) ASC"
  );
  return (rows || [])
    .map((r) => ({
      drawNumber: Number(r.draw_number),
      drawDate: String(r.draw_date || "").slice(0, 10),
      numbers: [
        Number(r.num1),
        Number(r.num2),
        Number(r.num3),
        Number(r.num4),
        Number(r.num5)
      ].sort((a, b) => a - b),
      multiplier: Math.max(1, Math.min(4, Number(r.multiplier || 1)))
    }))
    .filter((d) => d.numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 20));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const modeParam = searchParams.get("mode");
    const mode: StrikeOverlapMode =
      modeParam === "v5-omega" ||
      modeParam === "v6-apex" ||
      modeParam === "v4-forensic-rrf" ||
      modeParam === "rrf6" ||
      modeParam === "tri-manifold" ||
      modeParam === "genetic" ||
      modeParam === "focus" ||
      modeParam === "spread"
        ? modeParam
        : "v4-forensic-rrf";

    const slipsParam = Number(searchParams.get("slips") || 10);
    const slipCount: StrikeSlipTier =
      slipsParam === 15 ||
      slipsParam === 20 ||
      slipsParam === 25 ||
      slipsParam === 30 ||
      slipsParam === 40
        ? slipsParam
        : 10;

    const includeAudit = searchParams.get("audit") !== "false";

    const draws = await loadCashPotDraws();
    const data = runCashPot5of5StrikeEngine(draws, {
      mode,
      slipCount,
      includeAudit
    });

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: any) {
    console.error("[API /api/cashpot/strike-5of5 GET] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to execute Cash Pot 5/5 Dual-Manifold Strike Engine."
      },
      { status: 500 }
    );
  }
}
