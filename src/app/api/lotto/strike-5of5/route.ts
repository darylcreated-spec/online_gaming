import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  LottoStrikeDrawInput,
  LottoStrikeMode,
  LottoStrikePbStrategy,
  LottoStrikeSlipTier,
  runLottoPlus5of5StrikeEngine
} from "@/lib/lotto_5of5_strike_engine";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function loadLottoPlusDraws(): Promise<LottoStrikeDrawInput[]> {
  let rows: any[] = [];
  try {
    rows = await query<any>(
      "SELECT draw_number, draw_date, num1, num2, num3, num4, num5, powerball FROM draws ORDER BY CAST(draw_number AS INTEGER) ASC"
    );
  } catch {
    rows = await query<any>(
      "SELECT draw_number, draw_date, num1, num2, num3, num4, num5, powerball FROM lotto_draws ORDER BY CAST(draw_number AS INTEGER) ASC"
    );
  }

  return (rows || [])
    .map((r) => {
      const pb = Number(r.powerball);
      return {
        drawNumber: Number(r.draw_number),
        drawDate: String(r.draw_date || "").slice(0, 10),
        numbers: [
          Number(r.num1),
          Number(r.num2),
          Number(r.num3),
          Number(r.num4),
          Number(r.num5)
        ].sort((a, b) => a - b),
        powerball: pb >= 1 && pb <= 10 ? pb : 1
      };
    })
    .filter((d) => d.numbers.length === 5 && d.numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 36));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const modeParam = searchParams.get("mode");
    const mode: LottoStrikeMode =
      modeParam === "3lens-wide" ||
      modeParam === "dual-stage" ||
      modeParam === "split-poisson" ||
      modeParam === "master-rrf" ||
      modeParam === "genetic-mw"
        ? modeParam
        : "3lens-wide";

    const pbParam = searchParams.get("pbStrategy");
    const pbStrategy: LottoStrikePbStrategy =
      pbParam === "most-won" ? "most-won" : "stratified-10";

    const slipsParam = Number(searchParams.get("slips") || 10);
    const slipCount: LottoStrikeSlipTier =
      slipsParam === 15 || slipsParam === 20 || slipsParam === 30 || slipsParam === 40
        ? slipsParam
        : 10;

    const includeAudit = searchParams.get("audit") !== "false";

    const draws = await loadLottoPlusDraws();
    const data = runLottoPlus5of5StrikeEngine(draws, {
      mode,
      slipCount,
      pbStrategy,
      includeAudit
    });

    return NextResponse.json(
      { success: true, data },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err: any) {
    console.error("[API /api/lotto/strike-5of5 GET] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to execute Lotto Plus 5/5 Strike Engine."
      },
      { status: 500 }
    );
  }
}
