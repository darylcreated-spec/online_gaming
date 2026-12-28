import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  runWinForLife6of6StrikeEngine,
  WflStrikeCbStrategy,
  WflStrikeDrawInput,
  WflStrikeMode,
  WflStrikeSlipTier
} from "@/lib/winforlife_6of6_strike_engine";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function loadWinForLifeDraws(): Promise<WflStrikeDrawInput[]> {
  const rows = await query<any>(
    "SELECT draw_number, draw_date, num1, num2, num3, num4, num5, num6, cash_ball FROM winforlife_draws ORDER BY CAST(draw_number AS INTEGER) ASC"
  );
  return (rows || [])
    .map((r) => {
      const cb = Number(r.cash_ball);
      return {
        drawNumber: Number(r.draw_number),
        drawDate: String(r.draw_date || "").slice(0, 10),
        numbers: [
          Number(r.num1),
          Number(r.num2),
          Number(r.num3),
          Number(r.num4),
          Number(r.num5),
          Number(r.num6)
        ].sort((a, b) => a - b),
        cashBall: cb >= 1 && cb <= 3 ? cb : 1
      };
    })
    .filter((d) => d.numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 28));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const modeParam = searchParams.get("mode");
    const mode: WflStrikeMode =
      modeParam === "v3-omega" ||
      modeParam === "v4-apex" ||
      modeParam === "3lens-split" ||
      modeParam === "jackpot-fusion" ||
      modeParam === "direct-sniper" ||
      modeParam === "master-rrf" ||
      modeParam === "crossover-mw"
        ? modeParam
        : "v3-omega";

    const cbParam = searchParams.get("cbStrategy");
    const cbStrategy: WflStrikeCbStrategy =
      cbParam === "markov-cb" || cbParam === "adaptive-cb" || cbParam === "most-won" || cbParam === "stratified-3"
        ? cbParam
        : "markov-cb";

    const slipsParam = Number(searchParams.get("slips") || 10);
    const slipCount: WflStrikeSlipTier =
      slipsParam === 15 || slipsParam === 20 || slipsParam === 30 || slipsParam === 40
        ? slipsParam
        : 10;

    const includeAudit = searchParams.get("audit") !== "false";

    const draws = await loadWinForLifeDraws();
    const data = runWinForLife6of6StrikeEngine(draws, {
      mode,
      slipCount,
      cbStrategy,
      includeAudit
    });

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: any) {
    console.error("[API /api/winforlife/strike-6of6 GET] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to execute Win For Life 6/6 Strike Engine."
      },
      { status: 500 }
    );
  }
}
