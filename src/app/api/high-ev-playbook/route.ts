import { NextResponse } from "next/server";
import { buildHighEvPlaybook } from "@/lib/high_ev_playbook";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  try {
    const data = await buildHighEvPlaybook();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" }
    });
  } catch (err: any) {
    console.error("[API /api/high-ev-playbook GET] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to generate High-EV Playbook."
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
